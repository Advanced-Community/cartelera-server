const { pool } = require('../config/db');

class ProduccionInformativaRepository {
  async findAll(empresa_id) {
    const [rows] = await pool.execute(
      `SELECT pi.*, m.nombre as maquina_nombre 
       FROM produccion_informativa pi
       LEFT JOIN maquinas m ON pi.maquina_id = m.id
       WHERE pi.empresa_id = ?
       ORDER BY
         CASE
           WHEN COALESCE(NULLIF(TRIM(LOWER(pi.estado)), ''), 'pendiente') = 'completado' THEN 1
           ELSE 0
         END ASC,
         pi.orden ASC,
         pi.fecha_asignada DESC,
         pi.id ASC`,
      [empresa_id]
    );
    return rows;
  }

  async findByMaquina(maquina_id, empresa_id) {
    const today = new Date().toISOString().split('T')[0];
    const [rows] = await pool.execute(
      `SELECT pi.*, m.nombre as maquina_nombre 
       FROM produccion_informativa pi
       LEFT JOIN maquinas m ON pi.maquina_id = m.id
       WHERE pi.maquina_id = ?
         AND pi.empresa_id = ?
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
      [maquina_id, empresa_id, today]
    );
    return rows;
  }

  async findById(id) {
    const [[row]] = await pool.execute('SELECT * FROM produccion_informativa WHERE id = ?', [id]);
    return row;
  }

  async getMaxOrden(empresa_id, maquina_id = null) {
    let query = 'SELECT MAX(orden) as max_orden FROM produccion_informativa WHERE empresa_id = ?';
    const params = [empresa_id];
    if (maquina_id) {
      query += ' AND maquina_id = ?';
      params.push(maquina_id);
    }
    const [[row]] = await pool.execute(query, params);
    return row?.max_orden || 0;
  }

  async create(data, empresa_id) {
    const orden = data.orden !== undefined ? Number(data.orden) : 0;

    if (orden < 1) throw new Error('El orden debe ser un número positivo mayor o igual a 1');

    // Correr tareas existentes hacia abajo para hacer espacio (solo misma máquina)
    await pool.execute(
      `UPDATE produccion_informativa 
       SET orden = orden + 1 
       WHERE empresa_id = ? AND maquina_id = ? AND orden >= ? 
       AND COALESCE(NULLIF(TRIM(LOWER(estado)), ''), 'pendiente') <> 'completado'`,
      [empresa_id, data.maquina_id, orden]
    );

    const [result] = await pool.execute(
      `INSERT INTO produccion_informativa 
       (empresa_id, maquina_id, tarea, meta_valor, descripcion_secundaria, prioridad, estado, fecha_asignada, orden) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        empresa_id,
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

  async resequenceActiveTasks(empresa_id, maquina_id = null) {
    let query = `SELECT id FROM produccion_informativa 
       WHERE empresa_id = ? 
       AND COALESCE(NULLIF(TRIM(LOWER(estado)), ''), 'pendiente') <> 'completado'`;
    const params = [empresa_id];
    if (maquina_id) {
      query += ' AND maquina_id = ?';
      params.push(maquina_id);
    }
    query += ' ORDER BY orden ASC, id ASC';
    const [activeTasks] = await pool.execute(query, params);
    for (let i = 0; i < activeTasks.length; i++) {
      await pool.execute('UPDATE produccion_informativa SET orden = ? WHERE id = ?', [i + 1, activeTasks[i].id]);
    }
  }

  async update(id, data, empresa_id) {
    const current = await this.findById(id);
    if (!current) throw new Error('Registro no encontrado');
    if (empresa_id && Number(current.empresa_id) !== Number(empresa_id)) {
      throw new Error('No tienes permiso para modificar este registro');
    }

    empresa_id = current.empresa_id;
    const maquinaIdChanged = data.maquina_id !== undefined && Number(data.maquina_id) !== current.maquina_id;
    const wasCompleted = current.estado === 'completado';
    const becomingCompleted = data.estado === 'completado';
    const uncompleting = wasCompleted && data.estado !== undefined && !becomingCompleted;

    const targetMaquinaId = maquinaIdChanged ? Number(data.maquina_id) : current.maquina_id;

    let finalOrden;
    if (uncompleting) {
      const maxOrden = await this.getMaxOrden(empresa_id, targetMaquinaId);
      finalOrden = maxOrden + 1;
    } else {
      finalOrden = data.orden !== undefined ? Number(data.orden) : current.orden;
    }

    if (finalOrden < 1) throw new Error('El orden debe ser un número positivo mayor o igual a 1');

    if (maquinaIdChanged) {
      // Cambió de máquina: cerrar hueco en máquina vieja
      await this.resequenceActiveTasks(empresa_id, current.maquina_id);

      // Hacer espacio en máquina nueva
      if (!becomingCompleted && !uncompleting) {
        await pool.execute(
          `UPDATE produccion_informativa 
           SET orden = orden + 1 
           WHERE empresa_id = ? AND maquina_id = ? AND orden >= ? 
           AND COALESCE(NULLIF(TRIM(LOWER(estado)), ''), 'pendiente') <> 'completado'`,
          [empresa_id, targetMaquinaId, finalOrden]
        );
      }
    } else {
      // Reordenamiento dentro de la misma máquina
      if (data.orden !== undefined && !wasCompleted && !becomingCompleted && !uncompleting) {
        const oldOrden = current.orden;
        const maquina_id = current.maquina_id;
        if (finalOrden < oldOrden) {
          // Subió de posición: correr hacia abajo las que están entre nueva y vieja
          await pool.execute(
            `UPDATE produccion_informativa 
             SET orden = orden + 1 
             WHERE empresa_id = ? AND maquina_id = ? AND id != ? AND orden >= ? AND orden < ? 
             AND COALESCE(NULLIF(TRIM(LOWER(estado)), ''), 'pendiente') <> 'completado'`,
            [empresa_id, maquina_id, id, finalOrden, oldOrden]
          );
        } else if (finalOrden > oldOrden) {
          // Bajó de posición: correr hacia arriba las que están entre vieja y nueva
          await pool.execute(
            `UPDATE produccion_informativa 
             SET orden = orden - 1 
             WHERE empresa_id = ? AND maquina_id = ? AND id != ? AND orden > ? AND orden <= ? 
             AND COALESCE(NULLIF(TRIM(LOWER(estado)), ''), 'pendiente') <> 'completado'`,
            [empresa_id, maquina_id, id, oldOrden, finalOrden]
          );
        }
      }
    }

    await pool.execute(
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
      await this.resequenceActiveTasks(empresa_id, targetMaquinaId);
    }

    return { id, ...data };
  }

  async delete(id, empresa_id) {
    const current = await this.findById(id);
    if (!current) throw new Error('Registro no encontrado');
    if (empresa_id && Number(current.empresa_id) !== Number(empresa_id)) {
      throw new Error('No tienes permiso para eliminar este registro');
    }

    const [result] = await pool.execute('DELETE FROM produccion_informativa WHERE id = ?', [id]);

    // Resequenciar tareas activas restantes de esa máquina
    await this.resequenceActiveTasks(current.empresa_id, current.maquina_id);

    return result;
  }
}

module.exports = new ProduccionInformativaRepository();
