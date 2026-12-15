// ============================================================
// repositories/morrocel_produccion_informativa.repository.js
// Producción Informativa para la base dedicada de MORROCEL
// ============================================================
const { morrocelPool } = require('../config/db_morrocel');

class MorrocelProduccionInformativaRepository {
  async findAll() {
    const [rows] = await morrocelPool.execute(
      `SELECT pi.*, m.nombre as maquina_nombre 
       FROM produccion_informativa pi
       LEFT JOIN maquinas m ON pi.maquina_id = m.id
       ORDER BY
         CASE
           WHEN COALESCE(NULLIF(TRIM(LOWER(pi.estado)), ''), 'pendiente') = 'completado' THEN 1
           ELSE 0
         END ASC,
         pi.orden ASC,
         pi.fecha_asignada DESC,
         pi.id ASC`
    );
    return rows;
  }

  async findByMaquina(maquina_id) {
    const today = new Date().toISOString().split('T')[0];
    const [rows] = await morrocelPool.execute(
      `SELECT pi.*, m.nombre as maquina_nombre 
       FROM produccion_informativa pi
       LEFT JOIN maquinas m ON pi.maquina_id = m.id
       WHERE pi.maquina_id = ?
         AND (
           pi.fecha_asignada = ?
           OR COALESCE(NULLIF(TRIM(LOWER(pi.estado)), ''), 'pendiente') <> 'completado'
         )
       ORDER BY
         CASE
           WHEN COALESCE(NULLIF(TRIM(LOWER(pi.estado)), ''), 'pendiente') = 'completado' THEN 1
           ELSE 0
         END ASC,
         pi.orden ASC,
         pi.fecha_asignada ASC,
         pi.id ASC`,
      [maquina_id, today]
    );
    return rows;
  }

  async findById(id) {
    const [[row]] = await morrocelPool.execute('SELECT * FROM produccion_informativa WHERE id = ?', [id]);
    return row;
  }

  async getMaxOrden(maquina_id = null) {
    let query = 'SELECT MAX(orden) as max_orden FROM produccion_informativa';
    const params = [];
    if (maquina_id) {
      query += ' WHERE maquina_id = ?';
      params.push(maquina_id);
    }
    const [[row]] = await morrocelPool.execute(query, params);
    return row?.max_orden || 0;
  }

  async create(data) {
    const orden = data.orden !== undefined ? Number(data.orden) : 0;

    if (orden < 1) throw new Error('El orden debe ser un número positivo mayor o igual a 1');

    await morrocelPool.execute(
      `UPDATE produccion_informativa 
       SET orden = orden + 1 
       WHERE maquina_id = ? AND orden >= ? 
       AND COALESCE(NULLIF(TRIM(LOWER(estado)), ''), 'pendiente') <> 'completado'`,
      [data.maquina_id, orden]
    );

    const [result] = await morrocelPool.execute(
      `INSERT INTO produccion_informativa 
       (empresa_id, maquina_id, tarea, meta_valor, descripcion_secundaria, prioridad, estado, fecha_asignada, orden) 
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.maquina_id,
        data.tarea || '',
        data.meta_valor !== undefined ? data.meta_valor : null,
        data.descripcion_secundaria || null,
        data.prioridad || 'media',
        data.estado || 'pendiente',
        data.fecha_asignada || new Date().toISOString().split('T')[0],
        orden
      ]
    );
    return { id: result.insertId, ...data };
  }

  async resequenceActiveTasks(maquina_id = null) {
    let query = `SELECT id FROM produccion_informativa 
       WHERE COALESCE(NULLIF(TRIM(LOWER(estado)), ''), 'pendiente') <> 'completado'`;
    const params = [];
    if (maquina_id) {
      query += ' AND maquina_id = ?';
      params.push(maquina_id);
    }
    query += ' ORDER BY orden ASC, id ASC';
    const [activeTasks] = await morrocelPool.execute(query, params);
    for (let i = 0; i < activeTasks.length; i++) {
      await morrocelPool.execute('UPDATE produccion_informativa SET orden = ? WHERE id = ?', [i + 1, activeTasks[i].id]);
    }
  }

  async update(id, data) {
    const current = await this.findById(id);
    if (!current) throw new Error('Registro no encontrado');

    const maquinaIdChanged = data.maquina_id !== undefined && Number(data.maquina_id) !== current.maquina_id;
    const wasCompleted = current.estado === 'completado';
    const becomingCompleted = data.estado === 'completado';
    const uncompleting = wasCompleted && data.estado !== undefined && !becomingCompleted;

    const targetMaquinaId = maquinaIdChanged ? Number(data.maquina_id) : current.maquina_id;

    let finalOrden;
    if (uncompleting) {
      const maxOrden = await this.getMaxOrden(targetMaquinaId);
      finalOrden = maxOrden + 1;
    } else {
      finalOrden = data.orden !== undefined ? Number(data.orden) : current.orden;
    }

    if (finalOrden < 1) throw new Error('El orden debe ser un número positivo mayor o igual a 1');

    if (maquinaIdChanged) {
      await this.resequenceActiveTasks(current.maquina_id);

      if (!becomingCompleted && !uncompleting) {
        await morrocelPool.execute(
          `UPDATE produccion_informativa 
           SET orden = orden + 1 
           WHERE maquina_id = ? AND orden >= ? 
           AND COALESCE(NULLIF(TRIM(LOWER(estado)), ''), 'pendiente') <> 'completado'`,
          [targetMaquinaId, finalOrden]
        );
      }
    } else {
      if (data.orden !== undefined && !wasCompleted && !becomingCompleted && !uncompleting) {
        const oldOrden = current.orden;
        const maquina_id = current.maquina_id;
        if (finalOrden < oldOrden) {
          await morrocelPool.execute(
            `UPDATE produccion_informativa 
             SET orden = orden + 1 
             WHERE maquina_id = ? AND id != ? AND orden >= ? AND orden < ? 
             AND COALESCE(NULLIF(TRIM(LOWER(estado)), ''), 'pendiente') <> 'completado'`,
            [maquina_id, id, finalOrden, oldOrden]
          );
        } else if (finalOrden > oldOrden) {
          await morrocelPool.execute(
            `UPDATE produccion_informativa 
             SET orden = orden - 1 
             WHERE maquina_id = ? AND id != ? AND orden > ? AND orden <= ? 
             AND COALESCE(NULLIF(TRIM(LOWER(estado)), ''), 'pendiente') <> 'completado'`,
            [maquina_id, id, oldOrden, finalOrden]
          );
        }
      }
    }

    await morrocelPool.execute(
      `UPDATE produccion_informativa 
       SET maquina_id = ?, tarea = ?, meta_valor = ?, descripcion_secundaria = ?, prioridad = ?, estado = ?, fecha_asignada = ?, orden = ? 
       WHERE id = ?`,
      [
        data.maquina_id !== undefined ? data.maquina_id : current.maquina_id,
        data.tarea !== undefined ? data.tarea : current.tarea,
        data.meta_valor !== undefined ? data.meta_valor : current.meta_valor,
        data.descripcion_secundaria !== undefined ? data.descripcion_secundaria : current.descripcion_secundaria,
        data.prioridad !== undefined ? data.prioridad : current.prioridad,
        data.estado !== undefined ? data.estado : current.estado,
        data.fecha_asignada !== undefined ? data.fecha_asignada : current.fecha_asignada,
        finalOrden,
        id
      ]
    );

    if (!wasCompleted && becomingCompleted) {
      await this.resequenceActiveTasks(targetMaquinaId);
    }

    return { id, ...data };
  }

  async delete(id) {
    const current = await this.findById(id);
    if (!current) throw new Error('Registro no encontrado');

    const [result] = await morrocelPool.execute('DELETE FROM produccion_informativa WHERE id = ?', [id]);

    await this.resequenceActiveTasks(current.maquina_id);

    return result;
  }
}

module.exports = new MorrocelProduccionInformativaRepository();
