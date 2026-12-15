const { pool } = require('../config/db');

class ResumenExcelRepository {
  async upsert(maquina_id, mes, data) {
    await pool.execute(
      `INSERT INTO resumen_excel
        (maquina_id, mes, meta_kg, metros_ml, produccion_kg,
         tiempo_prod_min, tiempo_parada_min, tiempo_total_min,
         desperdicio_ml, desperdicio_kg, desperdicio_pct_kg, desperdicio_pct_ml,
         total_trabajos, tinta_blanco_kg, tinta_varias_kg, tinta_total_kg,
         vel_real_avg, vel_teorica_avg)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        meta_kg=VALUES(meta_kg), metros_ml=VALUES(metros_ml),
        produccion_kg=VALUES(produccion_kg),
        tiempo_prod_min=VALUES(tiempo_prod_min),
        tiempo_parada_min=VALUES(tiempo_parada_min),
        tiempo_total_min=VALUES(tiempo_total_min),
        desperdicio_ml=VALUES(desperdicio_ml),
        desperdicio_kg=VALUES(desperdicio_kg),
        desperdicio_pct_kg=VALUES(desperdicio_pct_kg),
        desperdicio_pct_ml=VALUES(desperdicio_pct_ml),
        total_trabajos=VALUES(total_trabajos),
        tinta_blanco_kg=VALUES(tinta_blanco_kg),
        tinta_varias_kg=VALUES(tinta_varias_kg),
        tinta_total_kg=VALUES(tinta_total_kg),
        vel_real_avg=VALUES(vel_real_avg),
        vel_teorica_avg=VALUES(vel_teorica_avg)`,
      [
        maquina_id, mes,
        data.meta_kg, data.metros_ml, data.produccion_kg,
        data.tiempo_prod_min, data.tiempo_parada_min, data.tiempo_total_min,
        data.desperdicio_ml, data.desperdicio_kg, data.desperdicio_pct_kg,
        data.desperdicio_pct_ml,
        data.total_trabajos,
        data.tinta_blanco_kg, data.tinta_varias_kg, data.tinta_total_kg,
        data.vel_real_avg || 0, data.vel_teorica_avg || 0,
      ]
    );
  }

  async findByMaquinaYMes(maquina_id, mes) {
    const [rows] = await pool.execute(
      `SELECT * FROM resumen_excel WHERE maquina_id = ? AND mes = ? LIMIT 1`,
      [maquina_id, mes]
    );
    return rows[0] || null;
  }

  async findByMes(mes, empresa_id = null) {
    let sql = `SELECT r.*, m.nombre AS maquina_nombre
               FROM resumen_excel r
               JOIN maquinas m ON r.maquina_id = m.id
               WHERE r.mes = ?`;
    const params = [mes];
    if (empresa_id) {
      sql += ' AND m.empresa_id = ?';
      params.push(empresa_id);
    }
    sql += ' ORDER BY m.nombre ASC';
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  async findByMonths(maquina_id, months) {
    if (!months || months.length === 0) return [];
    const placeholders = months.map(() => '?').join(',');
    let sql = `SELECT r.*, m.nombre AS maquina_nombre
               FROM resumen_excel r
               JOIN maquinas m ON r.maquina_id = m.id
               WHERE r.mes IN (${placeholders})`;
    const params = [...months];
    if (maquina_id) {
      sql += ' AND r.maquina_id = ?';
      params.push(maquina_id);
    }
    sql += ' ORDER BY r.mes ASC, m.nombre ASC';
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  async findUltimos(meses = 2, empresa_id = null) {
    let sql = `SELECT r.*, m.nombre AS maquina_nombre
               FROM resumen_excel r
               JOIN maquinas m ON r.maquina_id = m.id`;
    const params = [];
    if (empresa_id) {
      sql += ' WHERE m.empresa_id = ?';
      params.push(empresa_id);
    }
    sql += ' ORDER BY r.mes DESC, m.nombre ASC LIMIT ?';
    params.push(meses * 5);
    const [rows] = await pool.execute(sql, params);
    return rows;
  }
}

module.exports = new ResumenExcelRepository();
