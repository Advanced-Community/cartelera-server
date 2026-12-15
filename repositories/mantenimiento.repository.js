// ============================================================
// repositories/mantenimiento.repository.js — Datos de mantenimiento
// Empresa MANTENIMIENTO (id = 3) vive en la base principal admin_cartelera.
// ============================================================
const { pool } = require('../config/db');
const AppError = require('../utils/AppError');
const { HTTP_STATUS } = require('../utils/constants');

class MantenimientoRepository {
  /**
   * Lista de solicitudes/OTs con filtros opcionales
   */
  async findAll({ empresa_id, estado, tipo, equipo, desde, hasta } = {}) {
    let sql = `SELECT s.*, t.nombre AS tecnico_nombre
               FROM solicitudes_mantenimiento s
               LEFT JOIN tecnicos_mantenimiento t ON t.id = s.tecnico_id
               WHERE 1=1`;
    const params = [];
    if (empresa_id) { sql += ' AND s.empresa_id = ?'; params.push(empresa_id); }
    if (estado) { sql += ' AND s.estado = ?'; params.push(estado); }
    if (tipo) { sql += ' AND s.tipo = ?'; params.push(tipo); }
    if (equipo) { sql += ' AND s.equipo LIKE ?'; params.push(`%${equipo}%`); }
    if (desde) { sql += ' AND s.fecha_reporte >= ?'; params.push(desde); }
    if (hasta) {
      const finDia = /^\d{4}-\d{2}-\d{2}$/.test(hasta) ? `${hasta} 23:59:59` : hasta;
      sql += ' AND s.fecha_reporte <= ?'; params.push(finDia);
    }
    sql += ' ORDER BY CASE s.prioridad WHEN \'critica\' THEN 0 WHEN \'alta\' THEN 1 WHEN \'media\' THEN 2 ELSE 3 END, s.fecha_reporte DESC LIMIT 500';
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  async findById(id, empresa_id = null) {
    let sql = `SELECT s.*, t.nombre AS tecnico_nombre
               FROM solicitudes_mantenimiento s
               LEFT JOIN tecnicos_mantenimiento t ON t.id = s.tecnico_id
               WHERE s.id = ?`;
    const params = [id];
    if (empresa_id) { sql += ' AND s.empresa_id = ?'; params.push(empresa_id); }
    const [rows] = await pool.execute(sql, params);
    return rows[0] || null;
  }

  async create(data) {
    const [result] = await pool.execute(
      `INSERT INTO solicitudes_mantenimiento
        (empresa_id, codigo_ot, equipo, descripcion, tipo, prioridad, estado, reportada_por, tecnico_id, fecha_reporte)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.empresa_id || 3,
        data.codigo_ot || null,
        data.equipo,
        data.descripcion || null,
        data.tipo || 'correctivo',
        data.prioridad || 'media',
        data.estado || 'abierta',
        data.reportada_por || null,
        data.tecnico_id || null,
        data.fecha_reporte || new Date()
      ]
    );
    return this.findById(result.insertId);
  }

  async update(id, data) {
    const sql = `
      UPDATE solicitudes_mantenimiento SET
        codigo_ot = ?, equipo = ?, descripcion = ?, tipo = ?, prioridad = ?,
        estado = ?, reportada_por = ?, tecnico_id = ?, fecha_reporte = ?, fecha_inicio = ?,
        fecha_fin = ?, horas_detencion = ?
      WHERE id = ?
    `;
    await pool.execute(sql, [
      data.codigo_ot ?? null,
      data.equipo,
      data.descripcion ?? null,
      data.tipo ?? 'correctivo',
      data.prioridad ?? 'media',
      data.estado ?? 'abierta',
      data.reportada_por ?? null,
      data.tecnico_id ?? null,
      data.fecha_reporte ?? new Date(),
      data.fecha_inicio ?? null,
      data.fecha_fin ?? null,
      data.horas_detencion ?? 0,
      id
    ]);
    return this.findById(id);
  }

  async remove(id) {
    const [result] = await pool.execute('DELETE FROM solicitudes_mantenimiento WHERE id = ?', [id]);
    return { affectedRows: result.affectedRows };
  }

  /**
   * Verifica si ya existe una solicitud idéntica (equipo+descripcion+tipo) del día.
   * Se usa para deduplicar la ingesta del ERP.
   */
  async findDuplicadoHoy({ equipo, descripcion, tipo, fecha_reporte = null }, conn = pool) {
    const [rows] = await conn.execute(
      `SELECT id FROM solicitudes_mantenimiento
       WHERE equipo = ? AND descripcion = ? AND tipo = ?
         AND DATE(COALESCE(fecha_reporte, NOW())) = DATE(COALESCE(?, NOW()))
       LIMIT 1`,
      [equipo, descripcion || '', tipo, fecha_reporte]
    );
    return rows[0] || null;
  }

  // ── Exclusiones (black lists heredadas del tab SYSMAN) ──────────
  // Solo se listan las activas: es el mismo criterio que aplica la ingesta.
  async getEquiposExcluidos() {
    const [rows] = await pool.execute(
      'SELECT id, nombre, activo FROM equipos_excluidos WHERE activo = 1 ORDER BY nombre ASC'
    );
    return rows;
  }

  async getUsuariosExcluidos() {
    const [rows] = await pool.execute(
      'SELECT id, nombre, activo FROM usuarios_excluidos WHERE activo = 1 ORDER BY nombre ASC'
    );
    return rows;
  }

  async addEquipoExcluido(nombre) {
    const limpio = String(nombre || '').trim();
    if (!limpio) throw new AppError('El nombre del equipo es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    const [existe] = await pool.execute('SELECT id FROM equipos_excluidos WHERE nombre = ?', [limpio]);
    if (existe.length) {
      await pool.execute('UPDATE equipos_excluidos SET activo = 1 WHERE id = ?', [existe[0].id]);
      return { id: existe[0].id, nombre: limpio, reactivado: true };
    }
    const [result] = await pool.execute('INSERT INTO equipos_excluidos (nombre) VALUES (?)', [limpio]);
    return { id: result.insertId, nombre: limpio, reactivado: false };
  }

  async addUsuarioExcluido(nombre) {
    const limpio = String(nombre || '').trim();
    if (!limpio) throw new AppError('El nombre del usuario es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    const [existe] = await pool.execute('SELECT id FROM usuarios_excluidos WHERE nombre = ?', [limpio]);
    if (existe.length) {
      await pool.execute('UPDATE usuarios_excluidos SET activo = 1 WHERE id = ?', [existe[0].id]);
      return { id: existe[0].id, nombre: limpio, reactivado: true };
    }
    const [result] = await pool.execute('INSERT INTO usuarios_excluidos (nombre) VALUES (?)', [limpio]);
    return { id: result.insertId, nombre: limpio, reactivado: false };
  }

  async removeEquipoExcluido(id) {
    const [result] = await pool.execute('DELETE FROM equipos_excluidos WHERE id = ?', [id]);
    return { affectedRows: result.affectedRows };
  }

  async removeUsuarioExcluido(id) {
    const [result] = await pool.execute('DELETE FROM usuarios_excluidos WHERE id = ?', [id]);
    return { affectedRows: result.affectedRows };
  }

  // ── Técnicos encargados (lista editable para asignar OTs) ───────
  async getTecnicos(empresa_id, soloActivos = false) {
    let sql = 'SELECT id, empresa_id, nombre, activo, created_at FROM tecnicos_mantenimiento WHERE empresa_id = ?';
    const params = [empresa_id];
    if (soloActivos) sql += ' AND activo = 1';
    sql += ' ORDER BY activo DESC, nombre ASC';
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  async findTecnicoById(id) {
    const [rows] = await pool.execute('SELECT * FROM tecnicos_mantenimiento WHERE id = ?', [id]);
    return rows[0] || null;
  }

  async addTecnico(empresa_id, nombre) {
    const limpio = String(nombre || '').trim();
    if (!limpio) throw new AppError('El nombre del técnico es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    const [existe] = await pool.execute(
      'SELECT id FROM tecnicos_mantenimiento WHERE empresa_id = ? AND nombre = ?',
      [empresa_id, limpio]
    );
    if (existe.length) {
      await pool.execute('UPDATE tecnicos_mantenimiento SET activo = 1 WHERE id = ?', [existe[0].id]);
      return { id: existe[0].id, nombre: limpio, activo: 1, reactivado: true };
    }
    const [result] = await pool.execute(
      'INSERT INTO tecnicos_mantenimiento (empresa_id, nombre) VALUES (?, ?)',
      [empresa_id, limpio]
    );
    return { id: result.insertId, nombre: limpio, activo: 1, reactivado: false };
  }

  async updateTecnico(id, empresa_id, data) {
    const current = await this.findTecnicoById(id);
    if (!current || (empresa_id && Number(current.empresa_id) !== Number(empresa_id))) return null;
    const nombre = data.nombre !== undefined ? String(data.nombre).trim() : current.nombre;
    if (!nombre) throw new AppError('El nombre del técnico es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    const activo = data.activo !== undefined ? (data.activo ? 1 : 0) : current.activo;
    await pool.execute(
      'UPDATE tecnicos_mantenimiento SET nombre = ?, activo = ? WHERE id = ?',
      [nombre, activo, id]
    );
    return this.findTecnicoById(id);
  }

  async removeTecnico(id, empresa_id) {
    const current = await this.findTecnicoById(id);
    if (!current || (empresa_id && Number(current.empresa_id) !== Number(empresa_id))) {
      return { affectedRows: 0 };
    }
    // No se borran las OTs: se desliga el técnico para preservar el histórico.
    await pool.execute('UPDATE solicitudes_mantenimiento SET tecnico_id = NULL WHERE tecnico_id = ?', [id]);
    const [result] = await pool.execute('DELETE FROM tecnicos_mantenimiento WHERE id = ?', [id]);
    return { affectedRows: result.affectedRows };
  }

  // ── Agregados para el bundle de KPIs que consumen las TVs ────────
  async getConteoPorEstado(empresa_id, estados) {
    const placeholders = estados.map(() => '?').join(',');
    const [rows] = await pool.execute(
      `SELECT estado, COUNT(*) AS total FROM solicitudes_mantenimiento
       WHERE empresa_id = ? AND estado IN (${placeholders})
       GROUP BY estado`,
      [empresa_id, ...estados]
    );
    const map = {};
    rows.forEach(r => { map[r.estado] = Number(r.total); });
    return map;
  }

  async getConteoMes(empresa_id, mes, estados = null) {
    let sql = `SELECT COUNT(*) AS total FROM solicitudes_mantenimiento
               WHERE empresa_id = ? AND DATE_FORMAT(fecha_reporte, '%Y-%m') = ?`;
    const params = [empresa_id, mes];
    if (estados && estados.length) {
      sql += ` AND estado IN (${estados.map(() => '?').join(',')})`;
      params.push(...estados);
    }
    const [rows] = await pool.execute(sql, params);
    return Number(rows[0]?.total || 0);
  }

  async getConteoPorTipoMes(empresa_id, mes) {
    const [rows] = await pool.execute(
      `SELECT tipo, COUNT(*) AS total FROM solicitudes_mantenimiento
       WHERE empresa_id = ? AND DATE_FORMAT(fecha_reporte, '%Y-%m') = ?
       GROUP BY tipo`,
      [empresa_id, mes]
    );
    const map = {};
    rows.forEach(r => { map[r.tipo] = Number(r.total); });
    return map;
  }

  async getSumHorasMes(empresa_id, mes) {
    const [rows] = await pool.execute(
      `SELECT IFNULL(SUM(horas_detencion), 0) AS total FROM solicitudes_mantenimiento
       WHERE empresa_id = ? AND DATE_FORMAT(fecha_reporte, '%Y-%m') = ?`,
      [empresa_id, mes]
    );
    return Number(rows[0]?.total || 0);
  }

  async getPromedioAntiguedad(empresa_id, estados) {
    const [rows] = await pool.execute(
      `SELECT IFNULL(ROUND(AVG(DATEDIFF(NOW(), fecha_reporte)), 1), 0) AS dias
       FROM solicitudes_mantenimiento
       WHERE empresa_id = ? AND estado IN (${estados.map(() => '?').join(',')})`,
      [empresa_id, ...estados]
    );
    return Number(rows[0]?.dias || 0);
  }

  async getRankingPorCampo(empresa_id, mes, campo, limite = 8) {
    const [rows] = await pool.execute(
      `SELECT equipo, ${campo} AS total FROM solicitudes_mantenimiento
       WHERE empresa_id = ? AND DATE_FORMAT(fecha_reporte, '%Y-%m') = ?
       GROUP BY equipo ORDER BY total DESC LIMIT ?`,
      [empresa_id, mes, limite]
    );
    return rows.map(r => ({ equipo: r.equipo, total: Number(r.total) }));
  }

  async getOtsAbiertas(empresa_id, limite = 50) {
    const [rows] = await pool.execute(
      `SELECT s.id, s.codigo_ot, s.equipo, s.descripcion, s.tipo, s.prioridad, s.estado,
              s.reportada_por, s.fecha_reporte, s.tecnico_id, t.nombre AS tecnico_nombre
       FROM solicitudes_mantenimiento s
       LEFT JOIN tecnicos_mantenimiento t ON t.id = s.tecnico_id
       WHERE s.empresa_id = ? AND s.estado IN ('abierta','en_progreso','en_espera')
       ORDER BY CASE s.prioridad WHEN 'critica' THEN 0 WHEN 'alta' THEN 1 WHEN 'media' THEN 2 ELSE 3 END,
                s.fecha_reporte ASC
       LIMIT ?`,
      [empresa_id, limite]
    );
    return rows;
  }

  /**
   * OTs activas para el slide dedicado de las TVs de mantenimiento:
   * estados "abierta" y "en_progreso", ordenadas por prioridad y antigüedad.
   */
  async getOtsActivas(empresa_id, limite = 50) {
    const [rows] = await pool.execute(
      `SELECT s.id, s.codigo_ot, s.equipo, s.descripcion, s.tipo, s.prioridad, s.estado,
              s.reportada_por, s.fecha_reporte, s.tecnico_id, t.nombre AS tecnico_nombre
       FROM solicitudes_mantenimiento s
       LEFT JOIN tecnicos_mantenimiento t ON t.id = s.tecnico_id
       WHERE s.empresa_id = ? AND s.estado IN ('abierta','en_progreso')
       ORDER BY CASE s.estado WHEN 'en_progreso' THEN 0 ELSE 1 END,
                CASE s.prioridad WHEN 'critica' THEN 0 WHEN 'alta' THEN 1 WHEN 'media' THEN 2 ELSE 3 END,
                s.fecha_reporte ASC
       LIMIT ?`,
      [empresa_id, limite]
    );
    return rows;
  }

  async getSolicitudesSinOt(empresa_id, limite = 50) {
    const [rows] = await pool.execute(
      `SELECT id, equipo, descripcion, tipo, prioridad, estado, reportada_por, fecha_reporte
       FROM solicitudes_mantenimiento
       WHERE empresa_id = ? AND codigo_ot IS NULL AND estado IN ('abierta','en_progreso','en_espera')
       ORDER BY fecha_reporte DESC LIMIT ?`,
      [empresa_id, limite]
    );
    return rows;
  }

  async getSerieOts(empresa_id, dias = 30) {
    const [rows] = await pool.execute(
      `SELECT DATE(fecha_reporte) AS fecha, COUNT(*) AS total
       FROM solicitudes_mantenimiento
       WHERE empresa_id = ? AND fecha_reporte >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY DATE(fecha_reporte) ORDER BY fecha ASC`,
      [empresa_id, dias]
    );
    return rows.map(r => ({ fecha: r.fecha, total: Number(r.total) }));
  }

  // ── Plantilla de pantallas a nivel empresa (slides_template) ──
  async getEmpresaTemplate(empresa_id) {
    const [rows] = await pool.execute('SELECT slides_template FROM empresas WHERE id = ?', [empresa_id]);
    const raw = rows[0]?.slides_template;
    if (raw === null || raw === undefined) return null;
    // MariaDB define JSON como LONGTEXT: puede llegar como texto plano.
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw);
      } catch (_) {
        return null;
      }
    }
    return raw;
  }

  async setEmpresaTemplate(empresa_id, slides_template) {
    await pool.execute(
      'UPDATE empresas SET slides_template = ? WHERE id = ?',
      [slides_template ? JSON.stringify(slides_template) : null, empresa_id]
    );
    return { empresa_id, slides_template };
  }

  // ── Telemetría de máquinas (último valor + umbrales) ─────────
  // La clave real es (maquina_id, variable): una fila por sensor.
  async getMaquinas(empresa_id) {
    const [rows] = await pool.execute(
      'SELECT m.id, m.nombre, m.empresa_id FROM maquinas m WHERE m.empresa_id = ? ORDER BY m.nombre ASC',
      [empresa_id]
    );
    return rows;
  }

  async getMaquinaPorNombreOCodigo(empresa_id, ref) {
    const limpio = String(ref || '').trim();
    if (!limpio) return null;
    if (/^\d+$/.test(limpio)) {
      const [porId] = await pool.execute(
        'SELECT id, nombre, empresa_id FROM maquinas WHERE id = ? AND empresa_id = ?',
        [Number(limpio), empresa_id]
      );
      if (porId.length) return porId[0];
    }
    const [porNombre] = await pool.execute(
      'SELECT id, nombre, empresa_id FROM maquinas WHERE empresa_id = ? AND UPPER(nombre) = UPPER(?)',
      [empresa_id, limpio]
    );
    if (porNombre.length) return porNombre[0];
    // Último recurso: coincidencia parcial (la planta escribe "VAMP 255", "Vamp255"...).
    const [parcial] = await pool.execute(
      `SELECT id, nombre, empresa_id FROM maquinas
        WHERE empresa_id = ? AND REPLACE(UPPER(nombre), ' ', '') LIKE ?
        ORDER BY nombre LIMIT 1`,
      [empresa_id, `%${limpio.replace(/\s+/g, '').toUpperCase()}%`]
    );
    return parcial[0] || null;
  }

  async getTelemetria(empresa_id, maquina_id = null) {
    const cond = maquina_id && Number(maquina_id) > 0 ? 'AND t.maquina_id = ?' : '';
    const params = maquina_id && Number(maquina_id) > 0 ? [empresa_id, Number(maquina_id)] : [empresa_id];
    const [rows] = await pool.execute(
      `SELECT t.maquina_id, m.nombre AS maquina, t.variable, t.valor, t.unidad,
              t.lectura_at, t.fuera_de_rango, u.minimo, u.maximo, u.activa AS umbral_activo
         FROM telemetria_maquina t
         JOIN maquinas m ON m.id = t.maquina_id
         LEFT JOIN telemetria_umbrales u
           ON u.maquina_id = t.maquina_id AND u.variable = t.variable
        WHERE m.empresa_id = ? ${cond}
        ORDER BY m.nombre ASC, t.variable ASC`,
      params
    );
    return rows;
  }

  async getUmbrales(empresa_id, maquina_id = null) {
    const cond = maquina_id && Number(maquina_id) > 0 ? 'AND u.maquina_id = ?' : '';
    const params = maquina_id && Number(maquina_id) > 0 ? [empresa_id, Number(maquina_id)] : [empresa_id];
    const [rows] = await pool.execute(
      `SELECT u.id, u.maquina_id, m.nombre AS maquina, u.variable, u.minimo, u.maximo, u.activa
         FROM telemetria_umbrales u
         JOIN maquinas m ON m.id = u.maquina_id
        WHERE m.empresa_id = ? ${cond}
        ORDER BY m.nombre ASC, u.variable ASC`,
      params
    );
    return rows;
  }

  async upsertTelemetria(maquina_id, variable, valor, unidad, fuera_de_rango) {
    // UTC_TIMESTAMP: el pool declara timezone '+00:00', pero la sesión MySQL
    // corre en hora local (UTC-4); NOW() dejaría lectura_at 4 h desfasado.
    await pool.execute(
      `INSERT INTO telemetria_maquina (maquina_id, variable, valor, unidad, lectura_at, fuera_de_rango)
       VALUES (?,?,?,?, UTC_TIMESTAMP(), ?)
       ON DUPLICATE KEY UPDATE
         valor = VALUES(valor),
         unidad = COALESCE(VALUES(unidad), unidad),
         lectura_at = UTC_TIMESTAMP(),
         fuera_de_rango = VALUES(fuera_de_rango)`,
      [maquina_id, variable, valor, unidad || null, fuera_de_rango === null ? null : fuera_de_rango ? 1 : 0]
    );
    return { maquina_id, variable, valor, unidad: unidad || null, fuera_de_rango };
  }

  async setUmbral(maquina_id, variable, minimo, maximo, activa) {
    await pool.execute(
      `INSERT INTO telemetria_umbrales (maquina_id, variable, minimo, maximo, activa)
       VALUES (?,?,?,?,?)
       ON DUPLICATE KEY UPDATE
         minimo = VALUES(minimo),
         maximo = VALUES(maximo),
         activa = VALUES(activa)`,
      [maquina_id, variable, minimo, maximo, activa ? 1 : 0]
    );
    return { maquina_id, variable, minimo, maximo, activa: !!activa };
  }

  // -- MQTT topics descubiertos / variables dinamicas ----------------------
  async upsertMqttTopicDescubierto({ topic, empresa_id = 3, payload_muestra = null, ultimo_valor = null, maquina_sugerida = null }) {
    await pool.execute(
      `INSERT INTO mqtt_topics_descubiertos
        (topic, empresa_id, payload_muestra, ultimo_valor, ultima_vez, hits, estado)
       VALUES (?, ?, ?, ?, UTC_TIMESTAMP(), 1, 'nuevo')
       ON DUPLICATE KEY UPDATE
         payload_muestra = COALESCE(VALUES(payload_muestra), payload_muestra),
         ultimo_valor = COALESCE(VALUES(ultimo_valor), ultimo_valor),
         ultima_vez = UTC_TIMESTAMP(),
         hits = hits + 1,
         maquina_sugerida = COALESCE(VALUES(maquina_sugerida), maquina_sugerida),
         updated_at = CURRENT_TIMESTAMP`,
      [topic, empresa_id, payload_muestra, ultimo_valor, maquina_sugerida]
    ).catch(async (e) => {
      // Compatibilidad si la columna maquina_sugerida no existe aun.
      if (e?.code !== 'ER_BAD_FIELD_ERROR') throw e;
      await pool.execute(
        `INSERT INTO mqtt_topics_descubiertos
          (topic, empresa_id, payload_muestra, ultimo_valor, ultima_vez, hits, estado)
         VALUES (?, ?, ?, ?, UTC_TIMESTAMP(), 1, 'nuevo')
         ON DUPLICATE KEY UPDATE
           payload_muestra = COALESCE(VALUES(payload_muestra), payload_muestra),
           ultimo_valor = COALESCE(VALUES(ultimo_valor), ultimo_valor),
           ultima_vez = UTC_TIMESTAMP(),
           hits = hits + 1,
           updated_at = CURRENT_TIMESTAMP`,
        [topic, empresa_id, payload_muestra, ultimo_valor]
      );
    });
  }

  async getMqttTopicsDescubiertos(empresa_id = 3, estado = null) {
    const params = [empresa_id];
    let where = 'WHERE empresa_id = ?';
    if (estado) { where += ' AND estado = ?'; params.push(estado); }
    const [rows] = await pool.execute(
      `SELECT id, topic, empresa_id, payload_muestra, ultimo_valor, ultima_vez, hits, estado,
              variable_key, label, unidad, maquina_nombre, formato, icono, created_at, updated_at
         FROM mqtt_topics_descubiertos
         ${where}
         ORDER BY FIELD(estado,'nuevo','activo','ignorado'), ultima_vez DESC, hits DESC
         LIMIT 500`,
      params
    );
    return rows;
  }

  async getMqttVariablesActivas(empresa_id = 3) {
    const [rows] = await pool.execute(
      `SELECT id, topic, variable_key, label, unidad, maquina_nombre, formato, icono
         FROM mqtt_topics_descubiertos
        WHERE empresa_id = ? AND estado = 'activo' AND variable_key IS NOT NULL`,
      [empresa_id]
    );
    return rows;
  }

  async setMqttTopicEstado(id, empresa_id, estado) {
    const [result] = await pool.execute(
      'UPDATE mqtt_topics_descubiertos SET estado = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND empresa_id = ?',
      [estado, id, empresa_id]
    );
    return result.affectedRows > 0;
  }

  async activarMqttTopic(id, empresa_id, data) {
    const [result] = await pool.execute(
      `UPDATE mqtt_topics_descubiertos
          SET estado = 'activo',
              variable_key = ?,
              label = ?,
              unidad = ?,
              maquina_nombre = ?,
              formato = ?,
              icono = ?,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND empresa_id = ?`,
      [
        data.variable_key,
        data.label,
        data.unidad || null,
        data.maquina_nombre || null,
        data.formato || 'big-number',
        data.icono || 'activity',
        id,
        empresa_id,
      ]
    );
    return result.affectedRows > 0;
  }
}

module.exports = new MantenimientoRepository();