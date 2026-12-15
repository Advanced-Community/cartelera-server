const { morrocelPool } = require('../config/db_morrocel');

class MorrocelResumenManualRepository {
  async upsert(data, connection) {
    const db = connection || morrocelPool;
    const { maquina_id, mes, ...fields } = data;
    const keys = Object.keys(fields);
    if (keys.length === 0) return;

    const updates = keys.map((k) => `\`${k}\` = VALUES(\`${k}\`)`).join(', ');
    const placeholders = keys.map(() => '?').join(', ');
    const values = keys.map((k) => Number(fields[k]) || 0);

    await db.execute(
      `INSERT INTO resumen_manual (maquina_id, mes, ${keys.map((k) => `\`${k}\``).join(', ')})
       VALUES (?, ?, ${placeholders})
       ON DUPLICATE KEY UPDATE ${updates}`,
      [maquina_id, mes, ...values]
    );
  }

  async findByMaquinaYMes(maquinaId, mes) {
    const [rows] = await morrocelPool.execute(
      'SELECT * FROM resumen_manual WHERE maquina_id = ? AND mes = ?',
      [maquinaId, mes]
    );
    return rows[0] || null;
  }

  async findByMes(mes) {
    const [rows] = await morrocelPool.execute(
      'SELECT * FROM resumen_manual WHERE mes = ? ORDER BY maquina_id ASC',
      [mes]
    );
    return rows;
  }

  async deleteByMaquinaYMes(maquinaId, mes) {
    await morrocelPool.execute(
      'DELETE FROM resumen_manual WHERE maquina_id = ? AND mes = ?',
      [maquinaId, mes]
    );
  }
}

module.exports = new MorrocelResumenManualRepository();
