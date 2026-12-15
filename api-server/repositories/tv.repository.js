// ============================================================
// repositories/tv.repository.js — Acceso a tabla normalizada 'tvs'
// ============================================================
const { pool } = require('../config/db');
const { morrocelPool } = require('../config/db_morrocel');

class TvRepository {
  async _resolveMaquinaNombre(empresa_id, maquina_id) {
    // CUREX / MORROCEL: maquina_id sentinela -1 = todas las máquinas de ambas empresas
    if (Number(maquina_id) === -1) return 'CUREX / MORROCEL';
    if (!maquina_id) return null;
    // MORROCEL: el catálogo de máquinas vive en la base 'morrocel' (FK no aplicable)
    if (empresa_id === 1) {
      const [rows] = await morrocelPool.execute(
        'SELECT nombre FROM maquinas WHERE id = ?',
        [maquina_id]
      );
      return rows[0]?.nombre || null;
    }
    const [rows] = await pool.execute(
      'SELECT nombre FROM maquinas WHERE id = ?',
      [maquina_id]
    );
    return rows[0]?.nombre || null;
  }

  async _resolveEmpresaNombre(empresa_id) {
    if (!empresa_id) return null;
    const [rows] = await pool.execute(
      'SELECT nombre FROM empresas WHERE id = ?',
      [empresa_id]
    );
    return rows[0]?.nombre || null;
  }

  /**
   * MariaDB (XAMPP) define JSON como alias de LONGTEXT, por lo que el driver
   * devuelve la columna como texto plano. Normalizamos siempre a objeto.
   */
  _parseJson(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch (_) {
        return null;
      }
    }
    return value;
  }

  async _getEmpresaTemplate(empresa_id) {
    const [emp] = await pool.execute('SELECT slides_template FROM empresas WHERE id = ?', [empresa_id]);
    return this._parseJson(emp[0]?.slides_template);
  }

  /**
   * Resuelve la composición de pantallas de una TV.
   *
   *   - `screens`     → REEMPLAZA la rotación por defecto.
   *                     Precedencia: slides_config de la TV > plantilla de la empresa.
   *   - `complemento` → se ANEXA al final de la rotación por defecto (aditivo).
   *                     Precedencia: propio de la TV > plantilla de la empresa, y
   *                     se aplica aunque la TV tenga `screens` propios.
   */
  async _resolveSlidesConfig(empresa_id, tvSlidesConfig) {
    const propia = this._parseJson(tvSlidesConfig);
    const template = empresa_id ? await this._getEmpresaTemplate(empresa_id) : null;

    const screens =
      propia && Array.isArray(propia.screens) && propia.screens.length
        ? propia.screens
        : Array.isArray(template?.screens)
        ? template.screens
        : [];

    const complemento =
      propia && Array.isArray(propia.complemento) && propia.complemento.length
        ? propia.complemento
        : Array.isArray(template?.complemento)
        ? template.complemento
        : [];

    if (!screens.length && !complemento.length) return null;
    const resolved = {};
    const ownVariables = propia?.variables && Object.keys(propia.variables).length
      ? propia.variables
      : null;
    const variables = ownVariables ?? template?.variables;
    const configVersion = propia?.config_version ?? template?.config_version;
    const topbar = propia?.topbar && typeof propia.topbar === 'object'
      ? propia.topbar
      : (template?.topbar && typeof template.topbar === 'object' ? template.topbar : null);
    if (variables) resolved.variables = variables;
    if (configVersion !== undefined && configVersion !== null) resolved.config_version = configVersion;
    if (topbar) resolved.topbar = topbar;
    if (screens.length) resolved.screens = screens;
    if (complemento.length) resolved.complemento = complemento;
    return resolved;
  }

  async findAll(empresa_id) {
    const [rows] = await pool.execute(
      `SELECT t.*, d.nombre as departamento, e.nombre as empresa 
       FROM tvs t
       JOIN departamentos d ON t.departamento_id = d.id
       LEFT JOIN empresas e ON t.empresa_id = e.id
       WHERE t.empresa_id = ? 
       ORDER BY t.id DESC`,
      [empresa_id]
    );
    return Promise.all(rows.map(async (r) => ({
      ...r,
      slides_config: this._parseJson(r.slides_config),
      maquina_nombre: await this._resolveMaquinaNombre(r.empresa_id, r.maquina_id)
    })));
  }

  async findById(id, empresa_id = null) {
    let query = `SELECT t.*, d.nombre as departamento, e.nombre as empresa 
       FROM tvs t
       JOIN departamentos d ON t.departamento_id = d.id
       LEFT JOIN empresas e ON t.empresa_id = e.id
       WHERE t.id = ?`;
    const params = [id];
    if (empresa_id) {
      query += ' AND t.empresa_id = ?';
      params.push(empresa_id);
    }
    const [rows] = await pool.execute(query, params);
    const row = rows[0] || null;
    if (!row) return null;
    return {
      ...row,
      slides_config: this._parseJson(row.slides_config),
      maquina_nombre: await this._resolveMaquinaNombre(row.empresa_id, row.maquina_id)
    };
  }

  async findByIp(ipAddress, empresa_id) {
    const [rows] = await pool.execute(
      `SELECT t.*, d.nombre as departamento 
       FROM tvs t
       JOIN departamentos d ON t.departamento_id = d.id
       WHERE t.ip_address = ? AND t.empresa_id = ?`,
      [ipAddress, empresa_id]
    );
    return rows[0] || null;
  }

  async create(data) {
    const { empresa_id, departamento_id, informacion, ip_address, estado_conexion, maquina_id, slides_config, slide_duration_ms } = data;
    const uid = data.uid || `TV-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    const [result] = await pool.execute(
      `INSERT INTO tvs (uid, empresa_id, departamento_id, informacion, ip_address, estado_conexion, maquina_id, slides_config, slide_duration_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
       [uid, empresa_id, departamento_id, informacion, ip_address, estado_conexion, maquina_id || null, slides_config ? JSON.stringify(slides_config) : null, slide_duration_ms ?? 16000]
    );
    return { id: result.insertId, ...data, uid };
  }

  // Arma el SET solo con los campos presentes en `data` (undefined = no tocar).
  // Evita que una actualización parcial borre informacion / slides_config / etc.
  _buildSlideUpdate(data, extraColumns = []) {
    const columns = {
      departamento_id: data.departamento_id,
      informacion: data.informacion,
      ip_address: data.ip_address,
      estado_conexion: data.estado_conexion,
      maquina_id: data.maquina_id,
      empresa_id: data.empresa_id,
      slides_config:
        data.slides_config === undefined || data.slides_config === null
          ? data.slides_config === null
            ? null
            : undefined
          : typeof data.slides_config === 'string'
          ? data.slides_config
          : JSON.stringify(data.slides_config),
      slide_duration_ms:
        data.slide_duration_ms === undefined || data.slide_duration_ms === null
          ? data.slide_duration_ms === null
            ? null
            : undefined
          : Number(data.slide_duration_ms) || 16000
    };
    const sets = [];
    const values = [];
    for (const [column, value] of Object.entries(columns)) {
      if (value === undefined) continue;
      sets.push(`${column} = ?`);
      values.push(value);
    }
    for (const column of extraColumns) {
      sets.push(`${column} = ?`);
      values.push(data[column] === undefined ? null : data[column]);
    }
    return { sets, values };
  }

  async update(id, data) {
    const { sets, values } = this._buildSlideUpdate(data);
    if (sets.length === 0) return { affectedRows: 0 };
    const [result] = await pool.execute(
      `UPDATE tvs SET ${sets.join(', ')} WHERE id = ? AND empresa_id = ?`,
      [...values, id, data.empresa_id]
    );
    return { affectedRows: result.affectedRows };
  }

  // Admin-only: permite reasignar también la empresa de la TV (máquina de MORROCEL o CUREX)
  async updateAdmin(id, data) {
    const { sets, values } = this._buildSlideUpdate(data);
    if (sets.length === 0) return { affectedRows: 0 };
    const [result] = await pool.execute(
      `UPDATE tvs SET ${sets.join(', ')} WHERE id = ?`,
      [...values, id]
    );
    return { affectedRows: result.affectedRows };
  }

  async delete(id, empresa_id = null) {
    let query = 'DELETE FROM tvs WHERE id = ?';
    const params = [id];
    if (empresa_id) {
      query += ' AND empresa_id = ?';
      params.push(empresa_id);
    }
    const [result] = await pool.execute(query, params);
    return { affectedRows: result.affectedRows };
  }
  async registerConnection(uid, data) {
    const { ip_address, estado_conexion, departamento_id, informacion, empresa_id = null } = data;
    
    // 1. Intentar buscar por UID
    let [rows] = await pool.execute(`
      SELECT t.id, t.maquina_id, t.empresa_id, t.slides_config, t.slide_duration_ms, e.nombre as empresa_nombre 
      FROM tvs t
      LEFT JOIN empresas e ON t.empresa_id = e.id
      WHERE t.uid = ?
    `, [uid]);
    
    // 2. Si no hay por UID, intentar por IP (para vincular registros creados manualmente en Admin)
    if (rows.length === 0 && ip_address) {
      const [ipRows] = await pool.execute(`
        SELECT t.id, t.maquina_id, t.empresa_id, t.slides_config, t.slide_duration_ms, e.nombre as empresa_nombre 
        FROM tvs t
        LEFT JOIN empresas e ON t.empresa_id = e.id
        WHERE t.ip_address = ? AND (t.uid IS NULL OR t.uid = '' OR t.uid = 'null')
        LIMIT 1
      `, [ip_address]);
      
      if (ipRows.length > 0) {
        console.log(`[TV] Vinculando nuevo UID ${uid} a TV existente por IP: ${ip_address}`);
        await pool.execute('UPDATE tvs SET uid = ? WHERE id = ?', [uid, ipRows[0].id]);
        rows = ipRows;
      }
    }

    if (rows.length > 0) {
      // 3. Si existe, actualizar estado e IP
      await pool.execute(
        'UPDATE tvs SET ip_address = ?, estado_conexion = ? WHERE uid = ?',
        [ip_address || null, estado_conexion || 'offline', uid]
      );
      return { 
        id: rows[0].id, 
        uid, 
        status: 'updated', 
        config: { 
          empresa_id: rows[0].empresa_id, 
          empresa_nombre: rows[0].empresa_nombre,
          maquina_id: rows[0].maquina_id, 
          maquina_nombre: await this._resolveMaquinaNombre(rows[0].empresa_id, rows[0].maquina_id),
          slides_config: await this._resolveSlidesConfig(rows[0].empresa_id, rows[0].slides_config),
          slide_duration_ms: rows[0].slide_duration_ms || 16000
        } 
      };
    } else {
      // 4. Si no existe nada, crear registro nuevo
      const targetEmpresaId = empresa_id || 2; // default CUREX para TVs sin empresa
      const [result] = await pool.execute(
        `INSERT INTO tvs (uid, empresa_id, departamento_id, informacion, ip_address, estado_conexion)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [uid, targetEmpresaId, departamento_id || 1, informacion || 'TV AUTO-REGISTRADA', ip_address || null, estado_conexion || 'offline']
      );
      const empresaNombre = await this._resolveEmpresaNombre(targetEmpresaId);
      return { id: result.insertId, uid, status: 'created', config: { empresa_id: targetEmpresaId, empresa_nombre: empresaNombre, maquina_id: null, maquina_nombre: null, slides_config: null, slide_duration_ms: 16000 } };
    }
  }

  async updateStatusByUid(uid, status) {
    await pool.execute(
      'UPDATE tvs SET estado_conexion = ? WHERE uid = ?',
      [status, uid]
    );
  }

  /**
   * Configuración completa de una TV (para notifyTvUpdate).
   * Resuelve slides_config con fallback a la plantilla de la empresa.
   */
  async getConfigByUid(uid) {
    const [rows] = await pool.execute(
      `SELECT t.id, t.maquina_id, t.empresa_id, t.slides_config, t.slide_duration_ms, e.nombre as empresa_nombre
       FROM tvs t LEFT JOIN empresas e ON t.empresa_id = e.id
       WHERE t.uid = ?`,
      [uid]
    );
    if (!rows.length) return null;
    const r = rows[0];
    return {
      id: r.id,
      uid,
      empresa_id: r.empresa_id,
      empresa_nombre: r.empresa_nombre,
      maquina_id: r.maquina_id,
      maquina_nombre: await this._resolveMaquinaNombre(r.empresa_id, r.maquina_id),
      slides_config: await this._resolveSlidesConfig(r.empresa_id, r.slides_config),
      slide_duration_ms: r.slide_duration_ms || 16000
    };
  }
}

module.exports = new TvRepository();
