// ============================================================
// repositories/morrocel_trabajos.repository.js
// Trabajos de producción MORROCEL (base dedicada)
// ============================================================
const { morrocelPool } = require('../config/db_morrocel');

class MorrocelTrabajosRepository {
  // ── Helpers ──────────────────────────────────────────────
  async _getConnection() {
    return morrocelPool.getConnection();
  }

  // ── Upsert de trabajos ───────────────────────────────────
  async existsByUnique(maquina_id, fecha, pedido, op, connection) {
    const db = connection || morrocelPool;
    const [rows] = await db.execute(
      `SELECT id FROM trabajos
       WHERE maquina_id = ? AND fecha = ? AND COALESCE(pedido,'') = ? AND COALESCE(op,'') = ?
       LIMIT 1`,
      [maquina_id, fecha, pedido || '', op || '']
    );
    return rows[0]?.id || null;
  }

  async createTrabajo(trabajo, connection) {
    const {
      maquina_id, proceso, fecha, pedido, codigo_producto, op, compania, cliente, producto,
      metros_producidos, kg_producidos, total_paradas_h, tiempo_efectivo_h, total_tiempo_h,
      velocidad_teorica, velocidad_real, desperdicio_kg, desperdicio_ml, efectividad_pct,
      estructura, observaciones,
    } = trabajo;
    const db = connection || morrocelPool;
    const [result] = await db.execute(
      `INSERT INTO trabajos
       (maquina_id, proceso, fecha, pedido, codigo_producto, op, compania, cliente, producto,
        metros_producidos, kg_producidos, total_paradas_h, tiempo_efectivo_h, total_tiempo_h,
        velocidad_teorica, velocidad_real, desperdicio_kg, desperdicio_ml, efectividad_pct,
        estructura, observaciones)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [maquina_id, proceso, fecha, pedido, codigo_producto, op, compania, cliente, producto,
        metros_producidos, kg_producidos, total_paradas_h, tiempo_efectivo_h, total_tiempo_h,
        velocidad_teorica, velocidad_real, desperdicio_kg, desperdicio_ml, efectividad_pct,
        estructura, observaciones]
    );
    return result.insertId;
  }

  async updateTrabajo(id, trabajo, connection) {
    const {
      proceso, fecha, pedido, codigo_producto, op, compania, cliente, producto,
      metros_producidos, kg_producidos, total_paradas_h, tiempo_efectivo_h, total_tiempo_h,
      velocidad_teorica, velocidad_real, desperdicio_kg, desperdicio_ml, efectividad_pct,
      estructura, observaciones,
    } = trabajo;
    const db = connection || morrocelPool;
    await db.execute(
      `UPDATE trabajos SET
        proceso=?, fecha=?, pedido=?, codigo_producto=?, op=?, compania=?, cliente=?, producto=?,
        metros_producidos=?, kg_producidos=?, total_paradas_h=?, tiempo_efectivo_h=?, total_tiempo_h=?,
        velocidad_teorica=?, velocidad_real=?, desperdicio_kg=?, desperdicio_ml=?, efectividad_pct=?,
        estructura=?, observaciones=?
       WHERE id=?`,
      [proceso, fecha, pedido, codigo_producto, op, compania, cliente, producto,
        metros_producidos, kg_producidos, total_paradas_h, tiempo_efectivo_h, total_tiempo_h,
        velocidad_teorica, velocidad_real, desperdicio_kg, desperdicio_ml, efectividad_pct,
        estructura, observaciones, id]
    );
  }

  async replaceParadas(trabajo_id, paradas, connection) {
    const db = connection || morrocelPool;
    await db.execute('DELETE FROM paradas WHERE trabajo_id = ?', [trabajo_id]);
    for (const p of paradas || []) {
      if (!p.motivo || !p.horas) continue;
      await db.execute(
        'INSERT INTO paradas (trabajo_id, motivo, horas) VALUES (?,?,?)',
        [trabajo_id, p.motivo, p.horas]
      );
    }
  }

  // ── Metas de parada ──────────────────────────────────────
  async upsertMetas(proceso, metas, connection) {
    const db = connection || morrocelPool;
    for (const [motivo, meta_horas] of Object.entries(metas || {})) {
      await db.execute(
        `INSERT INTO metas_parada (proceso, motivo, meta_horas) VALUES (?,?,?)
         ON DUPLICATE KEY UPDATE meta_horas = VALUES(meta_horas)`,
        [proceso, motivo, meta_horas]
      );
    }
  }

  async getMetas(proceso) {
    const [rows] = await morrocelPool.execute(
      'SELECT motivo, meta_horas FROM metas_parada WHERE proceso = ?',
      [proceso]
    );
    return rows;
  }

  // ── Resumen mensual (recalculado al importar) ────────────
  async recomputeResumen(maquina_id, mes, connection) {
    const db = connection || morrocelPool;
    const [rows] = await db.execute(
      `SELECT
         COUNT(*) AS trabajos_count,
         COALESCE(SUM(metros_producidos),0) AS total_metros,
         COALESCE(SUM(kg_producidos),0) AS total_kg,
         COALESCE(SUM(total_paradas_h),0) AS total_paradas_h,
         COALESCE(SUM(tiempo_efectivo_h),0) AS tiempo_efectivo_h,
         COALESCE(SUM(total_tiempo_h),0) AS total_tiempo_h,
         COALESCE(AVG(velocidad_teorica),0) AS vel_teorica_avg,
         COALESCE(AVG(velocidad_real),0) AS vel_real_avg,
         COALESCE(SUM(desperdicio_kg),0) AS desperdicio_kg,
         COALESCE(SUM(desperdicio_ml),0) AS desperdicio_ml,
         COALESCE(AVG(efectividad_pct),0) AS efectividad_avg
       FROM trabajos
       WHERE maquina_id = ? AND DATE_FORMAT(fecha, '%Y-%m') = ?`,
      [maquina_id, mes]
    );
    const s = rows[0];
    await db.execute(
      `INSERT INTO resumen_mensual
       (maquina_id, mes, trabajos_count, total_metros, total_kg, total_paradas_h,
        tiempo_efectivo_h, total_tiempo_h, vel_teorica_avg, vel_real_avg,
        desperdicio_kg, desperdicio_ml, efectividad_avg)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE
        trabajos_count=VALUES(trabajos_count), total_metros=VALUES(total_metros),
        total_kg=VALUES(total_kg), total_paradas_h=VALUES(total_paradas_h),
        tiempo_efectivo_h=VALUES(tiempo_efectivo_h), total_tiempo_h=VALUES(total_tiempo_h),
        vel_teorica_avg=VALUES(vel_teorica_avg), vel_real_avg=VALUES(vel_real_avg),
        desperdicio_kg=VALUES(desperdicio_kg), desperdicio_ml=VALUES(desperdicio_ml),
        efectividad_avg=VALUES(efectividad_avg)`,
      [maquina_id, mes, s.trabajos_count, s.total_metros, s.total_kg, s.total_paradas_h,
        s.tiempo_efectivo_h, s.total_tiempo_h, s.vel_teorica_avg, s.vel_real_avg,
        s.desperdicio_kg, s.desperdicio_ml, s.efectividad_avg]
    );
    return { maquina_id, mes, ...s };
  }

  // ── Agregados para la cartelera (públicos) ───────────────
  async getResumenByDate(fecha, maquina_id = null) {
    const params = [fecha];
    let filtro = 't.fecha = ?';
    if (maquina_id) { filtro += ' AND t.maquina_id = ?'; params.push(maquina_id); }
    const [rows] = await morrocelPool.execute(
      `SELECT t.maquina_id, m.nombre AS maquina_nombre, t.proceso,
         COUNT(*) AS trabajos_count,
         COALESCE(SUM(t.metros_producidos),0) AS total_metros,
         COALESCE(SUM(t.kg_producidos),0) AS total_kg,
         COALESCE(SUM(t.total_paradas_h),0) AS total_paradas_h,
         COALESCE(SUM(t.tiempo_efectivo_h),0) AS tiempo_efectivo_h,
         COALESCE(SUM(t.total_tiempo_h),0) AS total_tiempo_h,
         COALESCE(AVG(t.velocidad_teorica),0) AS vel_teorica_avg,
         COALESCE(AVG(t.velocidad_real),0) AS vel_real_avg,
         COALESCE(SUM(t.desperdicio_kg),0) AS desperdicio_kg,
         COALESCE(SUM(t.desperdicio_ml),0) AS desperdicio_ml,
         COALESCE(AVG(t.efectividad_pct),0) AS efectividad_avg
       FROM trabajos t
       JOIN maquinas m ON t.maquina_id = m.id
       WHERE ${filtro}
       GROUP BY t.maquina_id, m.nombre, t.proceso
       ORDER BY t.maquina_id ASC`,
      params
    );
    return rows;
  }

  async getResumenByMonth(mes, maquina_id = null) {
    const params = [mes];
    let filtro = "DATE_FORMAT(t.fecha, '%Y-%m') = ?";
    if (maquina_id) { filtro += ' AND t.maquina_id = ?'; params.push(maquina_id); }
    const [rows] = await morrocelPool.execute(
      `SELECT t.maquina_id, m.nombre AS maquina_nombre, t.proceso,
         COUNT(*) AS trabajos_count,
         COALESCE(rm.total_metros, SUM(t.metros_producidos), 0) AS total_metros,
         COALESCE(SUM(t.kg_producidos),0) AS total_kg,
         COALESCE(SUM(t.total_paradas_h),0) AS total_paradas_h,
         COALESCE(SUM(t.tiempo_efectivo_h),0) AS tiempo_efectivo_h,
         COALESCE(SUM(t.total_tiempo_h),0) AS total_tiempo_h,
         COALESCE(rm.vel_teorica_avg, AVG(t.velocidad_teorica), 0) AS vel_teorica_avg,
         COALESCE(rm.vel_real_avg, AVG(t.velocidad_real), 0) AS vel_real_avg,
         COALESCE(rm.desperdicio_kg, SUM(t.desperdicio_kg), 0) AS desperdicio_kg,
         COALESCE(rm.desperdicio_ml, SUM(t.desperdicio_ml), 0) AS desperdicio_ml,
         CASE WHEN COALESCE(rm.total_metros, SUM(t.metros_producidos), 0) > 0
           THEN ROUND(COALESCE(rm.desperdicio_ml, SUM(t.desperdicio_ml), 0) / COALESCE(rm.total_metros, SUM(t.metros_producidos), 0) * 100, 2)
           ELSE 0 END AS pct_ml,
         COALESCE(AVG(t.efectividad_pct),0) AS efectividad_avg
       FROM trabajos t
       JOIN maquinas m ON t.maquina_id = m.id
       LEFT JOIN resumen_mensual rm ON rm.maquina_id = t.maquina_id AND rm.mes = DATE_FORMAT(t.fecha, '%Y-%m')
       WHERE ${filtro}
       GROUP BY t.maquina_id, m.nombre, t.proceso,
                rm.total_metros, rm.vel_teorica_avg, rm.vel_real_avg, rm.desperdicio_kg, rm.desperdicio_ml
       ORDER BY t.maquina_id ASC`,
      params
    );
    return rows;
  }

  async getParadasByDate(fecha, maquina_id = null) {
    const params = [fecha];
    let filtro = 't.fecha = ?';
    if (maquina_id) { filtro += ' AND t.maquina_id = ?'; params.push(maquina_id); }
    const [rows] = await morrocelPool.execute(
      `SELECT p.motivo, COALESCE(SUM(p.horas),0) AS total_horas
       FROM paradas p
       JOIN trabajos t ON p.trabajo_id = t.id
       WHERE ${filtro}
       GROUP BY p.motivo
       ORDER BY total_horas DESC`,
      params
    );
    return rows;
  }

  async getParadasByMonth(mes, maquina_id = null) {
    const params = [mes];
    let filtro = "DATE_FORMAT(t.fecha, '%Y-%m') = ?";
    if (maquina_id) { filtro += ' AND t.maquina_id = ?'; params.push(maquina_id); }
    const [rows] = await morrocelPool.execute(
      `SELECT p.motivo, COALESCE(SUM(p.horas),0) AS total_horas
       FROM paradas p
       JOIN trabajos t ON p.trabajo_id = t.id
       WHERE ${filtro}
       GROUP BY p.motivo
       ORDER BY total_horas DESC`,
      params
    );
    return rows;
  }

  async getTrabajosHoy(maquina_id = null) {
    const fecha = new Date().toISOString().split('T')[0];
    const params = [fecha];
    let filtro = 'fecha = ?';
    if (maquina_id) { filtro += ' AND maquina_id = ?'; params.push(maquina_id); }
    const [rows] = await morrocelPool.execute(
      `SELECT t.*, m.nombre AS maquina_nombre
       FROM trabajos t
       JOIN maquinas m ON t.maquina_id = m.id
       WHERE ${filtro}
       ORDER BY t.maquina_id ASC, t.fecha DESC, t.pedido ASC`,
      params
    );
    return rows;
  }

  // ── Listado para admin ───────────────────────────────────
  async findAll({ mes, maquina_id, fecha_inicio, fecha_fin, limit = 200, offset = 0 } = {}) {
    const params = [];
    const cond = [];
    if (mes) { cond.push("DATE_FORMAT(fecha, '%Y-%m') = ?"); params.push(mes); }
    if (maquina_id) { cond.push('maquina_id = ?'); params.push(maquina_id); }
    if (fecha_inicio) { cond.push('fecha >= ?'); params.push(fecha_inicio); }
    if (fecha_fin) { cond.push('fecha <= ?'); params.push(fecha_fin); }
    const where = cond.length ? `WHERE ${cond.join(' AND ')}` : '';
    const [rows] = await morrocelPool.execute(
      `SELECT t.*, m.nombre AS maquina_nombre
       FROM trabajos t
       JOIN maquinas m ON t.maquina_id = m.id
       ${where}
       ORDER BY t.fecha DESC, t.maquina_id ASC
       LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
      params
    );
    return rows;
  }

  async countAll({ mes, maquina_id, fecha_inicio, fecha_fin } = {}) {
    const params = [];
    const cond = [];
    if (mes) { cond.push("DATE_FORMAT(fecha, '%Y-%m') = ?"); params.push(mes); }
    if (maquina_id) { cond.push('maquina_id = ?'); params.push(maquina_id); }
    if (fecha_inicio) { cond.push('fecha >= ?'); params.push(fecha_inicio); }
    if (fecha_fin) { cond.push('fecha <= ?'); params.push(fecha_fin); }
    const where = cond.length ? `WHERE ${cond.join(' AND ')}` : '';
    const [rows] = await morrocelPool.execute(
      `SELECT COUNT(*) AS total FROM trabajos ${where}`,
      params
    );
    return rows[0].total;
  }

  async getTrabajoById(id) {
    const [rows] = await morrocelPool.execute(
      `SELECT t.*, m.nombre AS maquina_nombre
       FROM trabajos t JOIN maquinas m ON t.maquina_id = m.id
       WHERE t.id = ?`,
      [id]
    );
    if (!rows[0]) return null;
    const [paradas] = await morrocelPool.execute(
      'SELECT motivo, horas FROM paradas WHERE trabajo_id = ? ORDER BY horas DESC',
      [id]
    );
    return { ...rows[0], paradas };
  }

  async getDistinctMeses() {
    const [rows] = await morrocelPool.execute(
      "SELECT DISTINCT DATE_FORMAT(fecha, '%Y-%m') AS mes FROM trabajos ORDER BY mes DESC"
    );
    return rows.map((r) => r.mes);
  }

  async getMaquinas() {
    const [rows] = await morrocelPool.execute('SELECT id, nombre FROM maquinas ORDER BY id ASC');
    return rows;
  }
}

module.exports = new MorrocelTrabajosRepository();
