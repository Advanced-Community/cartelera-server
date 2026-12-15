const { morrocelPool } = require('../config/db_morrocel');

class MorrocelTotalesParadasRepository {
  async upsertMany(maquinaId, mes, paradas, connection) {
    if (!paradas) return;
    const db = connection || morrocelPool;

    await db.execute(
      'DELETE FROM totales_paradas WHERE maquina_id = ? AND mes = ?',
      [maquinaId, mes]
    );

    const entries = Object.entries(paradas)
      .filter(([, v]) => v != null)
      .map(([motivo, totalHoras]) => [maquinaId, mes, motivo, Number(totalHoras) || 0]);

    if (entries.length === 0) return;

    const placeholders = entries.map(() => '(?, ?, ?, ?)').join(', ');
    const flat = entries.flat();

    await db.execute(
      `INSERT INTO totales_paradas (maquina_id, mes, motivo, total_horas)
       VALUES ${placeholders}
       ON DUPLICATE KEY UPDATE total_horas = VALUES(total_horas)`,
      flat
    );
  }

  async aggregateFromParadas(maquinaId, mes, connection) {
    const db = connection || morrocelPool;
    const [rows] = await db.execute(
      `SELECT p.motivo, COALESCE(SUM(p.horas), 0) AS total_horas
       FROM paradas p
       JOIN trabajos t ON p.trabajo_id = t.id
       WHERE t.maquina_id = ? AND DATE_FORMAT(t.fecha, '%Y-%m') = ?
       GROUP BY p.motivo`,
      [maquinaId, mes]
    );

    const paradas = {};
    for (const r of rows) paradas[r.motivo] = Number(r.total_horas);
    return paradas;
  }

  async findByMaquinaYMes(maquinaId, mes) {
    const [rows] = await morrocelPool.execute(
      'SELECT * FROM totales_paradas WHERE maquina_id = ? AND mes = ? ORDER BY total_horas DESC',
      [maquinaId, mes]
    );
    return rows;
  }

  async findByMes(mes) {
    const [rows] = await morrocelPool.execute(
      'SELECT * FROM totales_paradas WHERE mes = ? ORDER BY maquina_id ASC, total_horas DESC',
      [mes]
    );
    return rows;
  }

  async findByMaquinasYMes(maquinaIds, mes) {
    if (!maquinaIds || maquinaIds.length === 0) return [];
    const placeholders = maquinaIds.map(() => '?').join(',');
    const [rows] = await morrocelPool.execute(
      `SELECT * FROM totales_paradas WHERE maquina_id IN (${placeholders}) AND mes = ?
       ORDER BY maquina_id ASC, total_horas DESC`,
      [...maquinaIds, mes]
    );
    return rows;
  }

  async deleteByMaquinaYMes(maquinaId, mes, connection) {
    const db = connection || morrocelPool;
    await db.execute(
      'DELETE FROM totales_paradas WHERE maquina_id = ? AND mes = ?',
      [maquinaId, mes]
    );
  }
}

module.exports = new MorrocelTotalesParadasRepository();
