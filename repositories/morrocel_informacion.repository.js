// ============================================================
// repositories/morrocel_informacion.repository.js
// Información Diaria para la base dedicada de MORROCEL
// ============================================================
const { morrocelPool } = require('../config/db_morrocel');

class MorrocelInformacionRepository {
  async findAll() {
    const [rows] = await morrocelPool.execute(
      'SELECT * FROM informacion_diaria ORDER BY activo DESC, prioridad DESC, fecha_publicacion DESC'
    );
    return rows;
  }

  async findAllActive() {
    const today = new Date().toISOString().split('T')[0];
    const [rows] = await morrocelPool.execute(
      `SELECT * FROM informacion_diaria 
       WHERE activo = 1 
       AND fecha_publicacion <= ? 
       AND (fecha_expiracion IS NULL OR fecha_expiracion >= ?) 
       ORDER BY prioridad DESC, fecha_publicacion DESC`,
      [today, today]
    );
    return rows;
  }

  async findById(id) {
    const [[row]] = await morrocelPool.execute('SELECT * FROM informacion_diaria WHERE id = ?', [id]);
    return row;
  }

  async create(data) {
    const [result] = await morrocelPool.execute(
      `INSERT INTO informacion_diaria 
       (empresa_id, titulo, contenido, prioridad, fecha_publicacion, fecha_expiracion, activo) 
       VALUES (1, ?, ?, ?, ?, ?, ?)`,
      [
        data.titulo || '',
        data.contenido || '',
        data.prioridad || 'baja',
        data.fecha_publicacion || new Date().toISOString().split('T')[0],
        data.fecha_expiracion || null,
        data.activo !== undefined ? (data.activo ? 1 : 0) : 1
      ]
    );
    return { id: result.insertId, ...data };
  }

  async update(id, data) {
    const current = await this.findById(id);
    if (!current) throw new Error('Información no encontrada');

    await morrocelPool.execute(
      `UPDATE informacion_diaria 
       SET titulo = ?, contenido = ?, prioridad = ?, fecha_publicacion = ?, fecha_expiracion = ?, activo = ? 
       WHERE id = ?`,
      [
        data.titulo !== undefined ? data.titulo : current.titulo,
        data.contenido !== undefined ? data.contenido : current.contenido,
        data.prioridad !== undefined ? data.prioridad : current.prioridad,
        data.fecha_publicacion !== undefined ? data.fecha_publicacion : current.fecha_publicacion,
        data.fecha_expiracion !== undefined ? data.fecha_expiracion : current.fecha_expiracion,
        data.activo !== undefined ? (data.activo ? 1 : 0) : current.activo,
        id
      ]
    );
    return { id, ...data };
  }

  async delete(id) {
    const [result] = await morrocelPool.execute('DELETE FROM informacion_diaria WHERE id = ?', [id]);
    return result;
  }
}

module.exports = new MorrocelInformacionRepository();
