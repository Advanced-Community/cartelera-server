// ============================================================
// services/mantenimiento.service.js â€” LÃ³gica de negocio mantenimiento
// ============================================================
const { pool } = require('../config/db');
const mantenimientoRepository = require('../repositories/mantenimiento.repository');
const { getIO } = require('../socket');
const AppError = require('../utils/AppError');
const { HTTP_STATUS } = require('../utils/constants');
const {
  TIPOS_MANTENIMIENTO,
  PRIORIDADES_MANTENIMIENTO,
  ESTADOS_MANTENIMIENTO,
  TELEMETRIA_VARIABLES,
} = require('../utils/mantenimiento.constants');
const influxTelemetry = require('./influx-telemetry.service');

const ESTADOS_ABIERTOS = ['abierta', 'en_progreso', 'en_espera'];
const EMPRESA_MANTENIMIENTO = 3;
const TELEMETRIA_TTL_SEGUNDOS = 120;

// Acepta nÃºmeros y tambiÃ©n textos de estado (RUN, BAJO, conectado...).
// Los numÃ©ricos se normalizan para seguir aplicando umbrales; el resto se
// conserva como string para mostrarlo tal cual en la cartelera.
function parseValorTelemetria(raw) {
  if (raw === null || raw === undefined) return { valor: null, numerico: false };
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? { valor: raw, numerico: true } : { valor: null, numerico: false };
  }
  if (typeof raw === 'object') {
    return { valor: JSON.stringify(raw).slice(0, 255), numerico: false };
  }
  const texto = String(raw).trim();
  if (!texto) return { valor: null, numerico: false };
  const numero = Number(texto.replace(',', '.'));
  if (Number.isFinite(numero)) return { valor: numero, numerico: true };
  return { valor: texto.slice(0, 255), numerico: false };
}

// Ãndice topic/alias -> variable canÃ³nica, para que Node-RED pueda mandar
// "IGSA/rpm" sin que la API tenga que conocer nombres de topics.
function buildTelemetriaAlias(extras = []) {
  const acc = TELEMETRIA_VARIABLES.reduce((map, v) => {
    map[v.variable.toUpperCase()] = v;
    for (const a of v.aliases || []) map[String(a).toUpperCase()] = v;
    return map;
  }, {});
  for (const e of extras || []) {
    if (!e?.variable_key || !e?.topic) continue;
    const def = {
      variable: e.variable_key,
      label: e.label || e.variable_key,
      unidad: e.unidad || '',
      aliases: [e.topic],
      umbralDefecto: { minimo: null, maximo: null },
      dinamica: true,
      topic: e.topic,
      formato: e.formato || 'big-number',
      icono: e.icono || 'activity',
      maquina: e.maquina_nombre || null,
    };
    acc[e.variable_key.toUpperCase()] = def;
    acc[String(e.topic).toUpperCase()] = def;
  }
  return acc;
}

let TELEMETRIA_ALIAS = buildTelemetriaAlias([]);
let TELEMETRIA_ALIAS_TS = 0;
async function getTelemetriaAlias(empresa_id = EMPRESA_MANTENIMIENTO) {
  if (Date.now() - TELEMETRIA_ALIAS_TS < 30000) return TELEMETRIA_ALIAS;
  try {
    const extras = await mantenimientoRepository.getMqttVariablesActivas(empresa_id);
    TELEMETRIA_ALIAS = buildTelemetriaAlias(extras);
    TELEMETRIA_ALIAS_TS = Date.now();
  } catch (_) { /* conserva cache */ }
  return TELEMETRIA_ALIAS;
}

class MantenimientoService {
  // â”€â”€ Utilidades de auditorÃ­a â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  async _log(usuarioId, accion, descripcion, tipo = 'info') {
    try {
      await pool.execute(
        'INSERT INTO logs_actividad (usuario_id, accion, descripcion, tipo) VALUES (?, ?, ?, ?)',
        [usuarioId || null, accion, descripcion, tipo]
      );
    } catch (_) { /* la auditorÃ­a no debe bloquear la operaciÃ³n */ }
  }

  _validarDatos(data, parcial = false) {
    if (!parcial || data.equipo !== undefined) {
      if (!data.equipo || !String(data.equipo).trim()) {
        throw new AppError('El campo Equipo es obligatorio.', HTTP_STATUS.BAD_REQUEST);
      }
    }
    if (data.tipo !== undefined && !TIPOS_MANTENIMIENTO.includes(data.tipo)) {
      throw new AppError(`Tipo invÃ¡lido. VÃ¡lidos: ${TIPOS_MANTENIMIENTO.join(', ')}.`, HTTP_STATUS.BAD_REQUEST);
    }
    if (data.prioridad !== undefined && !PRIORIDADES_MANTENIMIENTO.includes(data.prioridad)) {
      throw new AppError(`Prioridad invÃ¡lida. VÃ¡lidas: ${PRIORIDADES_MANTENIMIENTO.join(', ')}.`, HTTP_STATUS.BAD_REQUEST);
    }
    if (data.estado !== undefined && !ESTADOS_MANTENIMIENTO.includes(data.estado)) {
      throw new AppError(`Estado invÃ¡lido. VÃ¡lidos: ${ESTADOS_MANTENIMIENTO.join(', ')}.`, HTTP_STATUS.BAD_REQUEST);
    }
  }

  // â”€â”€ CRUD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  async getAll({ empresa_id, estado, tipo, equipo, desde, hasta, usuario }) {
    return mantenimientoRepository.findAll({ empresa_id, estado, tipo, equipo, desde, hasta });
  }

  async getById(id, empresa_id, usuario) {
    const reg = await mantenimientoRepository.findById(id, empresa_id);
    if (!reg) throw new AppError('Solicitud de mantenimiento no encontrada.', HTTP_STATUS.NOT_FOUND);
    return reg;
  }

  async _generarCodigoOt(empresa_id) {
    const emp = empresa_id || 3;
    const year = new Date().getFullYear().toString().slice(-2);
    const prefijoLike = `OT-${emp}-${year}-%`;
    const [rows] = await pool.execute(
      `SELECT MAX(CAST(SUBSTRING_INDEX(codigo_ot,'-',-1) AS UNSIGNED)) AS maxc
         FROM solicitudes_mantenimiento
        WHERE empresa_id = ? AND codigo_ot LIKE ?`,
      [emp, prefijoLike]
    );
    const next = (Number(rows[0]?.maxc) || 0) + 1;
    return `OT-${emp}-${year}-${String(next).padStart(5, '0')}`;
  }

  async _existeCodigoOt(empresa_id, codigo, excludeId = null) {
    let sql = 'SELECT id FROM solicitudes_mantenimiento WHERE empresa_id = ? AND codigo_ot = ?';
    const params = [empresa_id, codigo];
    if (excludeId) { sql += ' AND id <> ?'; params.push(excludeId); }
    const [rows] = await pool.execute(sql, params);
    return rows.length > 0;
  }

  /**
   * CÃ³digo de OT manual si se envÃ­a uno; si llega vacÃ­o usa `fallback`
   * (ediciÃ³n) o lo genera automÃ¡ticamente (alta).
   */
  async _resolverCodigoOt(empresa_id, codigoSolicitado, { excludeId = null, fallback = null } = {}) {
    const manual = typeof codigoSolicitado === 'string' ? codigoSolicitado.trim() : '';
    if (!manual) {
      return fallback !== null ? fallback : this._generarCodigoOt(empresa_id);
    }
    if (manual.length > 50) {
      throw new AppError('El cÃ³digo de OT no puede superar 50 caracteres.', HTTP_STATUS.BAD_REQUEST);
    }
    if (await this._existeCodigoOt(empresa_id, manual, excludeId)) {
      throw new AppError(`El cÃ³digo de OT "${manual}" ya existe en esta empresa.`, HTTP_STATUS.CONFLICT);
    }
    return manual;
  }

  async create(data, empresa_id, usuario) {
    this._validarDatos(data);
    const emp = data.empresa_id || empresa_id || 3;
    const codigoOt = await this._resolverCodigoOt(emp, data.codigo_ot);
    const created = await mantenimientoRepository.create({
      ...data,
      codigo_ot: codigoOt,
      empresa_id: emp,
      reportada_por: usuario?.nombre || null,
      fecha_reporte: data.fecha_reporte || new Date().toISOString().slice(0, 10),
    });
    await this._log(usuario?.id, 'mantenimiento.crear', `Nueva solicitud: ${created.equipo} (${created.tipo})`);
    return created;
  }

  async update(id, data, empresa_id, usuario) {
    const actual = await this.getById(id, empresa_id, usuario);
    this._validarDatos({ ...actual, ...data }, true);

    const next = { ...actual, ...data };
    // Control de fechas segÃºn estado
    if (next.estado === 'en_progreso' && !next.fecha_inicio) next.fecha_inicio = new Date();
    if (next.estado === 'cerrada' && !next.fecha_fin) next.fecha_fin = new Date();
    if (next.estado !== 'cerrada') next.fecha_fin = null;

    // CÃ¡lculo de horas de detenciÃ³n (solo si hay inicio y fin)
    if (next.fecha_inicio && next.fecha_fin) {
      const ms = new Date(next.fecha_fin).getTime() - new Date(next.fecha_inicio).getTime();
      next.horas_detencion = Math.max(0, Math.round((ms / 3600000) * 100) / 100);
    }

    const codigoOt = await this._resolverCodigoOt(actual.empresa_id, data.codigo_ot, {
      excludeId: id,
      fallback: actual.codigo_ot,
    });

    const updated = await mantenimientoRepository.update(id, {
      codigo_ot: codigoOt,
      equipo: next.equipo,
      descripcion: next.descripcion,
      tipo: next.tipo,
      prioridad: next.prioridad,
      estado: next.estado,
      reportada_por: actual.reportada_por,
      tecnico_id: next.tecnico_id,
      fecha_reporte: next.fecha_reporte,
      fecha_inicio: next.fecha_inicio,
      fecha_fin: next.fecha_fin,
      horas_detencion: next.horas_detencion
    });
    await this._log(usuario?.id, 'mantenimiento.actualizar', `OT #${id} â†’ estado=${updated.estado}, prioridad=${updated.prioridad}`, 'success');
    return updated;
  }

  async remove(id, empresa_id, usuario) {
    await this.getById(id, empresa_id, usuario);
    const res = await mantenimientoRepository.remove(id);
    await this._log(usuario?.id, 'mantenimiento.eliminar', `Registro #${id} eliminado`, 'warning');
    return res;
  }

  // â”€â”€ TÃ©cnicos encargados (lista editable para asignar OTs) â”€â”€â”€â”€â”€â”€
  async getTecnicos(empresa_id, soloActivos = false) {
    return mantenimientoRepository.getTecnicos(empresa_id, soloActivos);
  }

  async addTecnico(empresa_id, nombre, usuario) {
    const result = await mantenimientoRepository.addTecnico(empresa_id, nombre);
    if (result.reactivado) {
      await this._log(usuario?.id, 'mantenimiento.tecnico_reactivar', `TÃ©cnico reactivado: ${result.nombre}`, 'warning');
    } else {
      await this._log(usuario?.id, 'mantenimiento.tecnico_crear', `TÃ©cnico creado: ${result.nombre}`);
    }
    return result;
  }

  async updateTecnico(id, empresa_id, data, usuario) {
    const updated = await mantenimientoRepository.updateTecnico(id, empresa_id, data);
    if (!updated) throw new AppError('TÃ©cnico no encontrado.', HTTP_STATUS.NOT_FOUND);
    await this._log(usuario?.id, 'mantenimiento.tecnico_actualizar', `TÃ©cnico #${id} â†’ ${updated.nombre} (activo=${updated.activo})`);
    return updated;
  }

  async removeTecnico(id, empresa_id, usuario) {
    const res = await mantenimientoRepository.removeTecnico(id, empresa_id);
    if (!res.affectedRows) throw new AppError('El tÃ©cnico no existe o ya fue eliminado.', HTTP_STATUS.NOT_FOUND);
    await this._log(usuario?.id, 'mantenimiento.tecnico_eliminar', `TÃ©cnico #${id} eliminado`, 'warning');
    return res;
  }

  // â”€â”€ Ingesta desde el ERP / Node-RED (contrato SYSMAN) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Mapeo tolerante: acepta tanto las claves del ERP (SYSMAN) como las normalizadas.
  _equipoDe(item) {
    const raw = item['CORRECTIVOS.EQU'] || item.EQU || item.equipo || 'SIN_EQUIPO';
    return String(raw).trim();
  }

  _descripcionDe(item) {
    const raw =
      item.DESCRIPCION ||
      item.descripcion ||
      item['PREVENTIVOS.DESCRIPCION'] ||
      item['CORRECTIVOS.DESCRIPCION'] ||
      '';
    return String(raw).trim();
  }

  _codigoOt(item) {
    const raw =
      item.OT ||
      item.CODIGO_OT ||
      item.codigo_ot ||
      item['CORRECTIVOS.OT'] ||
      item['PREVENTIVOS.OT'] ||
      null;
    return raw ? String(raw).trim() : null;
  }

  _reportadoPor(item) {
    const raw = item.Reportada_Por || item.reportada_por || null;
    return raw ? String(raw).trim() : null;
  }

  // La ingesta no fija prioridad ni estado: el ERP no los envÃ­a y el dato
  // se completa luego desde el admin (o en la gestiÃ³n de la OT).
  async _insertarSolicitud(conn, item, tipo, empresa_id) {
    const equipo = this._equipoDe(item);
    const descripcion = this._descripcionDe(item).slice(0, 2000);
    const fechaReporte = item.fecha_reporte || item['CORRECTIVOS.FECHA'] || null;
    const existe = await mantenimientoRepository.findDuplicadoHoy(
      { equipo, descripcion, tipo, fecha_reporte: fechaReporte },
      conn
    );
    if (existe) return false;
    let codigoOt = this._codigoOt(item);
    if (!codigoOt) {
      codigoOt = await this._generarCodigoOt(empresa_id || 3);
    }
    await conn.execute(
      `INSERT INTO solicitudes_mantenimiento
        (empresa_id, codigo_ot, equipo, descripcion, tipo, estado, reportada_por, fecha_reporte)
       VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))`,
      [
        empresa_id || 3,
        codigoOt,
        equipo,
        descripcion,
        tipo,
        'abierta',
        this._reportadoPor(item),
        fechaReporte
      ]
    );
    return true;
  }

  async ingest(payload, empresa_id = 3) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      let insertados = 0;

      const procesarLista = async (lista, tipo) => {
        for (const item of lista || []) {
          const ok = await this._insertarSolicitud(conn, item, tipo, empresa_id);
          if (ok) insertados += 1;
        }
      };

      await procesarLista(payload.lista_solicitudes, 'correctivo');
      await procesarLista(payload.lista_ots, 'correctivo');
      await procesarLista(payload.lista_preventivos, 'preventivo');

      await conn.commit();
      return { insertados, omitidos: 0, total: insertados };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  // â”€â”€ Bundle de KPIs (una sola request alimenta todos los widgets) â”€â”€
  async getBundleKPIs(empresa_id = EMPRESA_MANTENIMIENTO, mes, maquina_id = null) {
    const targetMes = mes || new Date().toISOString().slice(0, 7);
    const conteos = await mantenimientoRepository.getConteoPorEstado(empresa_id, ESTADOS_ABIERTOS.concat(['cerrada']));
    const porTipo = await mantenimientoRepository.getConteoPorTipoMes(empresa_id, targetMes);

    const kpis = {
      ot_abiertas: conteos['abierta'] || 0,
      ot_progreso: conteos['en_progreso'] || 0,
      ot_espera: conteos['en_espera'] || 0,
      ot_cerradas_hoy: await mantenimientoRepository.getConteoMes(empresa_id, targetMes, ['cerrada']),
      ot_antiguedad: await mantenimientoRepository.getPromedioAntiguedad(empresa_id, ESTADOS_ABIERTOS),
      horas_detencion_mes: await mantenimientoRepository.getSumHorasMes(empresa_id, targetMes),
    };
    kpis.total_abiertas = (kpis.ot_abiertas + kpis.ot_progreso + kpis.ot_espera);

    const ratio_preventivo_correctivo = {
      preventivos: porTipo['preventivo'] || 0,
      correctivos: porTipo['correctivo'] || 0,
      pct_preventivo: 0,
    };
    const base = ratio_preventivo_correctivo.preventivos + ratio_preventivo_correctivo.correctivos;
    if (base > 0) {
      ratio_preventivo_correctivo.pct_preventivo = Math.round((ratio_preventivo_correctivo.preventivos / base) * 100);
    }

    const [ranking_equipos_ot, ranking_equipos_horas, ots_abiertas, ots_activas, solicitudes_sin_ot, serie] = await Promise.all([
      mantenimientoRepository.getRankingPorCampo(empresa_id, targetMes, 'COUNT(*)', 8),
      mantenimientoRepository.getRankingPorCampo(empresa_id, targetMes, 'SUM(horas_detencion)', 8),
      mantenimientoRepository.getOtsAbiertas(empresa_id, 50),
      mantenimientoRepository.getOtsActivas(empresa_id, 50),
      mantenimientoRepository.getSolicitudesSinOt(empresa_id, 50),
      mantenimientoRepository.getSerieOts(empresa_id, 30)
    ]);

    const telemetria = await this.getTelemetria(empresa_id, maquina_id);

    return {
      mes: targetMes,
      kpis,
      ratio_preventivo_correctivo,
      rankings: { equipos_ot: ranking_equipos_ot, equipos_horas: ranking_equipos_horas },
      listas: { ots_abiertas, ots_activas, solicitudes_sin_ot },
      serie,
      telemetria,
    };
  }

  // â”€â”€ TelemetrÃ­a de mÃ¡quinas â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  /**
   * Bloque `telemetria` del bundle.
   * @param maquina_id Si la TV estÃ¡ atada a una mÃ¡quina se filtran sus valores;
   *   si no (o si es -1, el valor centinela del admin), se incluyen todas las
   *   mÃ¡quinas de la empresa agrupadas por variable.
   */
  async getTelemetria(empresa_id = EMPRESA_MANTENIMIENTO, maquina_id = null) {
    const filas = await mantenimientoRepository.getTelemetria(empresa_id, maquina_id);
    const variables = {};
    let actualizado = null;

    for (const f of filas) {
      const leido = parseValorTelemetria(f.valor);
      const valor = leido.valor;
      const umbralActivo = !!f.umbral_activo;
      const fuera = umbralActivo && leido.numerico && valor !== null
        ? ((f.minimo !== null && valor < Number(f.minimo)) || (f.maximo !== null && valor > Number(f.maximo)))
        : null;

      if (maquina_id && Number(maquina_id) > 0) {
        variables[f.variable] = {
          maquina: f.maquina,
          valor,
          unidad: f.unidad,
          lectura_at: f.lectura_at,
          fuera_de_rango: fuera,
          umbral: umbralActivo ? { minimo: f.minimo === null ? null : Number(f.minimo), maximo: f.maximo === null ? null : Number(f.maximo) } : null,
        };
      } else {
        // Sin máquina definida: una entrada por variable con la lectura más reciente.
        const previo = variables[f.variable];
        const nuevo = { ...f, valor };
        if (!previo || new Date(nuevo.lectura_at) > new Date(previo.lectura_at)) {
          variables[f.variable] = {
            maquina: f.maquina,
            maquina_id: f.maquina_id,
            valor,
            unidad: f.unidad,
            lectura_at: f.lectura_at,
            fuera_de_rango: fuera,
            umbral: umbralActivo ? { minimo: f.minimo === null ? null : Number(f.minimo), maximo: f.maximo === null ? null : Number(f.maximo) } : null,
          };
        }
      }
      if (!actualizado || new Date(f.lectura_at) > new Date(actualizado)) actualizado = f.lectura_at;
    }

    return {
      maquina_id: maquina_id && Number(maquina_id) > 0 ? Number(maquina_id) : null,
      variables,
      actualizado: actualizado ? new Date(actualizado).toISOString() : null,
    };
  }

  async getTelemetriaHistory(empresa_id = EMPRESA_MANTENIMIENTO, opts = {}) {
    try {
      const resultado = await influxTelemetry.queryTelemetriaHistory({ empresa_id, ...opts });
      if (resultado?.enabled !== false && resultado?.available !== false) return resultado;
    } catch (error) {
      console.warn('[telemetria] influx history no disponible:', error.message);
    }

    let actual;
    try {
      actual = await this.getTelemetria(empresa_id, opts.maquina_id ?? null);
    } catch (error) {
      console.warn('[telemetria] fallback MySQL no disponible:', error.message);
      actual = { variables: {}, actualizado: null };
    }
    const points = Object.entries(actual.variables || {})
      .filter(([variable]) => !opts.variable_key || variable === opts.variable_key)
      .map(([variable, v]) => ({
        ts: v.lectura_at || actual.actualizado,
        variable_key: variable,
        empresa_id,
        maquina: v.maquina ?? null,
        topic: null,
        unidad: v.unidad ?? null,
        value_num: typeof v.valor === 'number' ? v.valor : null,
        value_text: typeof v.valor === 'string' ? v.valor : null,
        value: v.valor,
        fuera_de_rango: v.fuera_de_rango ?? null,
      }))
      .filter((p) => !opts.maquina || p.maquina === opts.maquina);
    return { enabled: false, available: false, source: 'mysql', points, error: 'influx_unavailable' };
  }

  /**
   * POST pÃºblico de telemetrÃ­a. Acepta un lote de lecturas y hace upsert
   * (una fila por mÃ¡quina+variable). El IGSA publica cada 5 s, por eso el
   * flujo de Node-RED debe aplicar throttle antes de llamar aquÃ­.
   */
  async ingestTelemetria(body, empresa_id = EMPRESA_MANTENIMIENTO) {
    const lecturas = Array.isArray(body) ? body : body?.lecturas;
    if (!Array.isArray(lecturas) || lecturas.length === 0) {
      throw new AppError('Se espera un arreglo "lecturas" con al menos un elemento.', HTTP_STATUS.BAD_REQUEST);
    }
    if (lecturas.length > 200) {
      throw new AppError('MÃ¡ximo 200 lecturas por lote.', HTTP_STATUS.BAD_REQUEST);
    }

    // CachÃ© de resoluciÃ³n de mÃ¡quinas y umbrales dentro del lote.
    const maquinasCache = new Map();
    const umbralesCache = new Map();
    const resolverMaquina = async (ref) => {
      const key = String(ref ?? '').toUpperCase();
      if (!maquinasCache.has(key)) maquinasCache.set(key, await mantenimientoRepository.getMaquinaPorNombreOCodigo(empresa_id, ref));
      return maquinasCache.get(key);
    };
    const resolverUmbral = async (maquina_id, variable) => {
      const key = `${maquina_id}:${variable}`;
      if (!umbralesCache.has(key)) {
        const lista = await mantenimientoRepository.getUmbrales(empresa_id, maquina_id);
        umbralesCache.set(key, lista.find((u) => u.variable === variable) || null);
      }
      return umbralesCache.get(key);
    };

    let aceptadas = 0;
    let descartadas = 0;
    let ultimaLectura = null;
    const errores = [];
    // Detalle crudo de lo aceptado en el lote (topic MQTT original incluido):
    // alimenta la vista "MQTT EN VIVO" de la cartelera vÃ­a socket.
    const detalleLote = [];
    // Ãšltimo valor aceptado por variable del lote â€” se emite por socket al
    // final de la ingesta para que la cartelera se refresque al instante
    // (los parÃ¡metros elÃ©ctricos cambian cada segundo; el polling de 15 s
    // queda como respaldo).
    const ultimasPorVariable = {};

    const aliasMap = await getTelemetriaAlias(empresa_id);
    for (const l of lecturas) {
      const def = aliasMap[String(l?.variable ?? '').toUpperCase()] || aliasMap[String(l?.topic ?? '').toUpperCase()];
      if (!def) {
        descartadas++;
        errores.push({ variable: l?.variable ?? null, motivo: 'variable no reconocida' });
        continue;
      }
      // La mÃ¡quina puede venir en la lectura o a nivel de lote (nombre o id).
      const refMaquina = l?.maquina ?? l?.maquina_id ?? body?.maquina ?? body?.maquina_id;
      const maquina = await resolverMaquina(refMaquina);
      if (!maquina) {
        descartadas++;
        errores.push({ maquina: refMaquina ?? null, variable: def.variable, motivo: 'mÃ¡quina no encontrada' });
        continue;
      }
      const leido = parseValorTelemetria(l.valor);
      const valor = leido.valor;
      if (valor === null) {
        descartadas++;
        errores.push({ maquina: maquina.nombre, variable: def.variable, motivo: 'valor vacÃ­o' });
        continue;
      }

      const u = await resolverUmbral(maquina.id, def.variable);
      let fuera = null;
      if (leido.numerico && u && u.activa) {
        const min = u.minimo === null ? null : Number(u.minimo);
        const max = u.maximo === null ? null : Number(u.maximo);
        fuera = (min !== null && valor < min) || (max !== null && valor > max);
      }

      await mantenimientoRepository.upsertTelemetria(maquina.id, def.variable, valor, l.unidad || def.unidad, fuera);
      ultimasPorVariable[def.variable] = { valor, maquina: maquina.nombre, unidad: l.unidad || def.unidad, fuera_de_rango: fuera };
      detalleLote.push({ topic: l?.topic || null, variable: def.variable, maquina: maquina.nombre, valor, unidad: l.unidad || def.unidad });
      aceptadas++;
      const fecha = new Date();
      if (!ultimaLectura || fecha > ultimaLectura) ultimaLectura = fecha;
    }

    if (aceptadas > 0) {
      // Historial en InfluxDB (no bloqueante para la ingesta).
      try {
        influxTelemetry.writeTelemetriaPoints(
          detalleLote.map((d) => ({
            empresa_id,
            variable_key: d.variable,
            topic: d.topic,
            maquina: d.maquina,
            valor: d.valor,
            unidad: d.unidad,
            ts: ultimaLectura || new Date(),
          }))
        );
        void influxTelemetry.flushInflux().catch((e) => console.warn('[telemetria] influx flush error:', e.message));
      } catch (influxError) {
        console.warn('[telemetria] influx write error:', influxError.message);
      }

      try {
        const io = getIO();
        if (io) {
          io.emit('telemetria-update', {
            variables: ultimasPorVariable,
            aceptadas,
            ts: (ultimaLectura || new Date()).toISOString(),
          });
          io.emit('telemetria-live', {
            ts: (ultimaLectura || new Date()).toISOString(),
            lecturas: detalleLote,
            errores: errores.slice(0, 10),
          });
        }
      } catch (socketError) {
        console.warn('[telemetria] socket no disponible para push:', socketError.message);
      }
    }

    return {
      recibidos: lecturas.length,
      aceptadas,
      descartadas,
      ultima_lectura: ultimaLectura ? ultimaLectura.toISOString() : null,
      errores: errores.slice(0, 10),
    };
  }

  // â”€â”€ Umbrales por mÃ¡quina (configuraciÃ³n de alertas) â”€â”€â”€â”€â”€â”€â”€â”€â”€
  async getUmbrales(empresa_id, maquina_id = null) {
    return await mantenimientoRepository.getUmbrales(empresa_id, maquina_id);
  }

  async setUmbral(empresa_id, payload, usuario) {
    const def = TELEMETRIA_ALIAS[String(payload?.variable ?? '').toUpperCase()];
    if (!def) {
      throw new AppError('Variable de telemetrÃ­a no reconocida.', HTTP_STATUS.BAD_REQUEST);
    }
    const maquina = await mantenimientoRepository.getMaquinaPorNombreOCodigo(empresa_id, payload.maquina ?? payload.maquina_id);
    if (!maquina) {
      throw new AppError('MÃ¡quina no encontrada para la empresa indicada.', HTTP_STATUS.BAD_REQUEST);
    }
    const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
    const minimo = num(payload.minimo);
    const maximo = num(payload.maximo);
    if (minimo !== null && !Number.isFinite(minimo)) throw new AppError('El mÃ­nimo no es numÃ©rico.', HTTP_STATUS.BAD_REQUEST);
    if (maximo !== null && !Number.isFinite(maximo)) throw new AppError('El mÃ¡ximo no es numÃ©rico.', HTTP_STATUS.BAD_REQUEST);
    if (minimo !== null && maximo !== null && minimo > maximo) {
      throw new AppError('El mÃ­nimo no puede ser mayor que el mÃ¡ximo.', HTTP_STATUS.BAD_REQUEST);
    }
    const result = await mantenimientoRepository.setUmbral(maquina.id, def.variable, minimo, maximo, !!payload.activa);
    await this._log(usuario?.id, 'mantenimiento.umbral_telemetria', `Umbral ${def.variable} de ${maquina.nombre}: min=${minimo} max=${maximo} activa=${!!payload.activa}`);
    return result;
  }

  // â”€â”€ Plantilla de pantallas por empresa (editor de contenido de TV) â”€â”€
  async getEmpresaTemplate(empresa_id) {
    return await mantenimientoRepository.getEmpresaTemplate(empresa_id);
  }

  async setEmpresaTemplate(empresa_id, slides_template, usuario) {
    if (slides_template != null && !Array.isArray(slides_template?.screens)) {
      throw new AppError('La plantilla debe incluir un arreglo "screens".', HTTP_STATUS.BAD_REQUEST);
    }
    const result = await mantenimientoRepository.setEmpresaTemplate(empresa_id, slides_template);
    await this._log(usuario?.id, 'editar_plantilla_tv', `Plantilla de pantallas actualizada (empresa ${empresa_id}).`);
    return result;
  }

  async ingestMqttDiscovery(body, empresa_id = EMPRESA_MANTENIMIENTO) {
    const topics = Array.isArray(body?.topics) ? body.topics : [];
    let guardados = 0;
    for (const t of topics.slice(0, 500)) {
      const topic = String(t?.topic || '').trim();
      if (!topic) continue;
      const { valor } = parseValorTelemetria(t?.ultimo_valor);
      await mantenimientoRepository.upsertMqttTopicDescubierto({
        topic,
        empresa_id,
        payload_muestra: t?.payload_muestra ? String(t.payload_muestra).slice(0, 500) : null,
        ultimo_valor: valor,
      });
      guardados++;
    }
    return { recibidos: topics.length, guardados };
  }

  async getMqttTopicsDescubiertos(empresa_id = EMPRESA_MANTENIMIENTO, estado = null) {
    return mantenimientoRepository.getMqttTopicsDescubiertos(empresa_id, estado || null);
  }

  async getMqttTopicsActivos(empresa_id = EMPRESA_MANTENIMIENTO) {
    return mantenimientoRepository.getMqttVariablesActivas(empresa_id);
  }

  async activarMqttTopic(id, empresa_id, body, usuario) {
    const variable_key = String(body?.variable_key || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!variable_key) throw new AppError('variable_key es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    const ok = await mantenimientoRepository.activarMqttTopic(id, empresa_id, {
      variable_key,
      label: String(body?.label || variable_key),
      unidad: body?.unidad || '',
      maquina_nombre: body?.maquina_nombre || null,
      formato: body?.formato || 'big-number',
      icono: body?.icono || 'activity',
    });
    if (!ok) throw new AppError('Topic no encontrado.', HTTP_STATUS.NOT_FOUND);
    TELEMETRIA_ALIAS_TS = 0;
    await this._log(usuario?.id, 'mantenimiento.mqtt_activar', `Topic MQTT ${id} activado como ${variable_key}`);
    return { id, variable_key };
  }

  async ignorarMqttTopic(id, empresa_id, usuario) {
    const ok = await mantenimientoRepository.setMqttTopicEstado(id, empresa_id, 'ignorado');
    if (!ok) throw new AppError('Topic no encontrado.', HTTP_STATUS.NOT_FOUND);
    await this._log(usuario?.id, 'mantenimiento.mqtt_ignorar', `Topic MQTT ${id} ignorado`);
    return { id, estado: 'ignorado' };
  }
}

module.exports = new MantenimientoService();
