// ============================================================
// services/morrocel_excel.parser.js
// Parser del Excel de MORROCEL (formato por máquina):
// una hoja por máquina (Laminex, Varicoater lf, Comexi, Kampf,
// Titan). Una fila = un trabajo. Extrae: trabajo, paradas por
// motivo, velocidad, desperdicio, tiempos y metas de parada
// en % (convertidas a horas con las HORAS del mes del Excel).
// ============================================================
const XLSX = require('xlsx');

const MAQUINA_NOMBRE = { 1: 'LAMINEX', 2: 'VARICOTER', 3: 'COMEXI', 4: 'KAMPF', 5: 'TITAN' };

// Hoja (normalizada) → id de máquina en BD morrocel
const HOJAS_MAQUINAS = [
  { hoja: 'LAMINEX', maquina_id: 1 },
  { hoja: 'VARICOATER LF', maquina_id: 2 },
  { hoja: 'COMEXI', maquina_id: 3 },
  { hoja: 'KAMPF', maquina_id: 4 },
  { hoja: 'TITAN', maquina_id: 5 },
];

function procesoDeMaquina(maquinaId) {
  return maquinaId === 1 || maquinaId === 2 ? 'LAMINACION' : 'CORTE';
}

// Columnas comunes a todas las hojas
const COLS = {
  PEDIDO: 0, FECHA: 3, OP: 5,
  COMPANIA: 6, CLIENTE: 7, PRODUCTO: 8,
  PARADAS_INI: 9,
};

// Columnas específicas de hojas de LAMINACIÓN (Laminex, Varicoater lf)
const LAM = {
  M_ENTRADA: 29, KG_ENTRADA: 33,
  M_PT: 55, KG_PT: 59,
  VEL_TEORICA: 60, VEL_REAL: 61,
  DESP_KG_TOTAL: 66, DESP_ML: 70,
  OBSERVACIONES: 69, ESTRUCTURA: 74, EFECTIVIDAD: 76,
};

// Columnas específicas de hojas de CORTE (Comexi, Kampf, Titan)
const COR = {
  M_SALIDA: 32, KG_SALIDA: 35,
  VEL_TEORICA: 36, VEL_REAL: 37,
  DESP_KG_TOTAL: 42, DESP_ML: 46,
  OBSERVACIONES: 45, ESTRUCTURA: 48,
};

// Nombres de motivo del nuevo formato → nombres canónicos en BD
// (deben coincidir con los ya almacenados para no partir agregaciones)
const MOTIVO_CANONICO = {
  'CAMBIOS DEL DESBOBINADOR PRINCIPAL (CAMBIOS MANUALES)': 'CAMBIOS MANUALES',
  'LIMPIEZA (RODILLOS)': 'LIMPIEZA',
  'FALTA DE INSUMO/PEDIDO': 'FALTA DE INSUMOS',
  'FALLA SISTEMA BANDA TRANSPORTADORA': 'FALLA DEL SISTEMA BANDA',
};

function normalizarHoja(name) {
  return String(name || '').trim().toUpperCase().replace(/\s+/g, ' ');
}

function excelSerialToDate(serial) {
  if (serial === null || serial === undefined || isNaN(Number(serial))) return null;
  const utcDays = Math.floor(Number(serial) - 25569);
  const date = new Date(utcDays * 86400 * 1000);
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function num(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(/[^0-9.\-]/g, ''));
  return isNaN(n) ? null : n;
}

function texto(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/\s+/g, ' ').trim();
  return s === '' ? null : s;
}

class MorrocelExcelParser {
  readWorkbook(buffer) {
    const wb = XLSX.read(buffer, {
      type: 'buffer',
      cellDates: false,
      cellNF: false,
      cellText: false,
    });

    const hojas = {};
    for (const { hoja, maquina_id } of HOJAS_MAQUINAS) {
      const sheetName = wb.SheetNames.find((n) => normalizarHoja(n) === hoja);
      if (!sheetName) continue;
      hojas[maquina_id] = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {
        header: 1, raw: true, defval: null,
      });
    }

    if (Object.keys(hojas).length === 0) {
      throw new Error(
        'El Excel debe contener al menos una hoja de máquina: ' +
        HOJAS_MAQUINAS.map((h) => h.hoja).join(', ')
      );
    }

    return hojas;
  }

  // Localiza la fila cuyo col0 es "PEDIDO"
  _findPedidoRow(rows) {
    for (let r = 0; r < Math.min(rows.length, 25); r++) {
      const c0 = texto((rows[r] || [])[0]);
      if (c0 && c0.toUpperCase() === 'PEDIDO') return r;
    }
    return -1;
  }

  // Columna donde está el header "TOTAL ... PARADAS ..." (fin de la zona de motivos)
  _findTotalParadasCol(headerRow) {
    for (let c = COLS.PARADAS_INI + 1; c <= Math.min(headerRow.length, 35); c++) {
      const v = texto(headerRow[c]);
      if (v && /TOTAL/i.test(v) && /PARADAS/i.test(v)) return c;
    }
    return -1;
  }

  // Fila con los nombres de los motivos (texto no numérico en la col inicial de paradas)
  _findMotivosRow(rows, pedidoRow) {
    for (let r = pedidoRow + 1; r <= pedidoRow + 4; r++) {
      const v = texto((rows[r] || [])[COLS.PARADAS_INI]);
      if (v && isNaN(Number(v))) return r;
    }
    return -1;
  }

  // Fila "(%) Parada" con las metas porcentuales por motivo
  _findMetasRow(rows, pedidoRow) {
    for (let r = pedidoRow - 1; r >= pedidoRow - 4 && r >= 0; r--) {
      const v = texto((rows[r] || [])[8]);
      if (v && /\(\s*%\s*\)\s*PARADA/i.test(v.replace(/\./g, ''))) return r;
    }
    return -1;
  }

  // HORAS disponibles del mes (celda junto a "HORAS:")
  _findHorasMes(rows) {
    for (let r = 0; r < Math.min(rows.length, 15); r++) {
      const row = rows[r] || [];
      const c0 = texto(row[0]);
      if (c0 && /^HORAS/i.test(c0)) {
        for (let c = 1; c <= 8; c++) {
          const n = num(row[c]);
          if (n !== null && n > 0) return n;
        }
      }
    }
    return null;
  }

  // Fila "TOTAL GENERAL DEL MES" — columna C contiene el texto
  _findTotalGeneralRow(rows) {
    for (let r = 0; r < rows.length; r++) {
      const c2 = texto((rows[r] || [])[2]);
      if (c2 && /TOTAL/i.test(c2) && /GENERAL/i.test(c2)) return r;
    }
    return -1;
  }

  parse(buffer) {
    const hojas = this.readWorkbook(buffer);

    const trabajos = [];
    const errores = [];
    const conteo = { laminacion: 0, corte: 0 };
    const metas = { LAMINACION: null, CORTE: null };
    const metaMetros = {};
    let horasMesGlobal = null;
    let totalesByMaquina = null;

    for (const { hoja, maquina_id } of HOJAS_MAQUINAS) {
      const rows = hojas[maquina_id];
      if (!rows) continue;

      const maquina_nombre = MAQUINA_NOMBRE[maquina_id];
      const proceso = procesoDeMaquina(maquina_id);
      const colsLayout = proceso === 'LAMINACION' ? LAM : COR;

      const pRow = this._findPedidoRow(rows);
      if (pRow === -1) {
        errores.push({ hoja, fila: 0, razon: 'No se encontró la fila de encabezado PEDIDO' });
        continue;
      }
      const totalParadasCol = this._findTotalParadasCol(rows[pRow] || []);
      if (totalParadasCol === -1) {
        errores.push({ hoja, fila: pRow + 1, razon: 'No se encontró la columna TOTAL PARADAS' });
        continue;
      }
      const motivosRow = this._findMotivosRow(rows, pRow);
      if (motivosRow === -1) {
        errores.push({ hoja, fila: pRow + 2, razon: 'No se encontró la fila de motivos de parada' });
        continue;
      }
      const metasRow = this._findMetasRow(rows, pRow);
      const horasMes = this._findHorasMes(rows);
      if (horasMes && !horasMesGlobal) horasMesGlobal = horasMes;

      // Nombres de motivo canónicos alineados a sus columnas
      const motivoNames = [];
      for (let c = COLS.PARADAS_INI; c < totalParadasCol; c++) {
        const raw = texto((rows[motivosRow] || [])[c]);
        const upper = raw ? raw.toUpperCase() : '';
        motivoNames[c] = MOTIVO_CANONICO[upper] || upper || null;
      }

      // Extraer totales de la fila "TOTAL GENERAL DEL MES"
      const totalGeneralRow = this._findTotalGeneralRow(rows);
      if (totalGeneralRow !== -1) {
        const tRow = rows[totalGeneralRow] || [];
        const totalesParadas = {};
        let totalParadasH = 0;
        for (let c = COLS.PARADAS_INI; c < totalParadasCol; c++) {
          const motivo = motivoNames[c];
          const horas = num(tRow[c]);
          if (motivo && horas !== null && horas > 0) {
            totalesParadas[motivo] = horas;
            totalParadasH += horas;
          }
        }
        const tiempoEfectivo = num(tRow[totalParadasCol + 1]);
        const tiempoTotal = num(tRow[totalParadasCol + 2]);
        // Velocidad del TOTAL GENERAL (col VEL_TEORICA / VEL_REAL)
        const velTeorica = num(tRow[colsLayout.VEL_TEORICA]);
        const velReal = num(tRow[colsLayout.VEL_REAL]);
        // Desperdicio del TOTAL GENERAL (LAM: col66/70, COR: col42/46)
        const despKg = num(tRow[colsLayout.DESP_KG_TOTAL]);
        const despMl = num(tRow[colsLayout.DESP_ML]);
        // Totales de producción del TOTAL GENERAL (para calcular % desperdicio)
        const totalMetros = num(tRow[colsLayout.M_PT || colsLayout.M_SALIDA]);
        const totalKg = num(tRow[colsLayout.KG_PT || colsLayout.KG_SALIDA]);
        // Registrar totales para esta máquina
        if (!totalesByMaquina) totalesByMaquina = {};
        totalesByMaquina[maquina_id] = {
          paradas: totalesParadas,
          total_paradas_h: totalParadasH || num(tRow[totalParadasCol]) || 0,
          tiempo_efectivo_h: tiempoEfectivo || 0,
          total_tiempo_h: tiempoTotal || 0,
          vel_teorica: velTeorica || 0,
          vel_real: velReal || 0,
          desperdicio_kg: despKg || 0,
          desperdicio_ml: despMl || 0,
          total_metros: totalMetros || 0,
          total_kg: totalKg || 0,
        };
      }

      // Metas en % por columna de parada → horas mensuales
      if (metasRow !== -1 && horasMes) {
        const metaProceso = {};
        for (let c = COLS.PARADAS_INI; c < totalParadasCol; c++) {
          const motivo = motivoNames[c];
          const pct = num((rows[metasRow] || [])[c]);
          if (motivo && pct !== null) metaProceso[motivo] = (pct / 100) * horasMes;
        }
        if (metas[proceso] === null) metas[proceso] = metaProceso;
      }

      // Meta de metros mensual de la máquina (primer número grande en la fila de metas)
      if (metasRow !== -1) {
        const mRow = rows[metasRow] || [];
        for (let c = 0; c <= 8; c++) {
          const n = num(mRow[c]);
          if (n !== null && n >= 100000) { metaMetros[maquina_nombre] = n; break; }
        }
      }

      // Filas de datos
      for (let r = motivosRow + 1; r < rows.length; r++) {
        const row = rows[r];
        if (!row || !row.length) continue;

        const pedido = texto(row[COLS.PEDIDO]);
        const fecha = excelSerialToDate(row[COLS.FECHA]);

        if (!fecha && !pedido) continue;
        if (pedido && /TOTAL/i.test(pedido)) continue;

        // Filas de pie de página / leyenda: texto sin fecha ni tiempos
        let hayTiempos = false;
        for (let c = COLS.PARADAS_INI; c <= totalParadasCol + 2; c++) {
          const n = num(row[c]);
          if (n !== null && n !== 0) { hayTiempos = true; break; }
        }
        // Pedidos reales comienzan con dígito ('01-6251', '000F');
        // textos como LEYENDA/META/TRABAJOS MONTADOS se ignoran.
        const parecePedido = !!pedido && /^\d/.test(pedido);
        if (!fecha && (!parecePedido || !hayTiempos)) continue;

        if (!fecha) {
          errores.push({ hoja, fila: r + 1, razon: 'Fecha inválida', pedido });
          continue;
        }

        const paradas = [];
        for (let c = COLS.PARADAS_INI; c < totalParadasCol; c++) {
          const motivo = motivoNames[c];
          const horas = num(row[c]);
          if (motivo && horas && horas > 0) paradas.push({ motivo, horas });
        }

        trabajos.push({
          maquina_id,
          maquina_nombre,
          proceso,
          fecha,
          pedido,
          codigo_producto: texto(row[2]),
          op: texto(row[COLS.OP]),
          compania: texto(row[COLS.COMPANIA]),
          cliente: texto(row[COLS.CLIENTE]),
          producto: texto(row[COLS.PRODUCTO]),
          metros_producidos:
            proceso === 'LAMINACION'
              ? (num(row[colsLayout.M_PT]) || num(row[colsLayout.M_ENTRADA]) || null)
              : (num(row[colsLayout.M_SALIDA]) || null),
          kg_producidos:
            num(row[colsLayout.KG_ENTRADA ?? colsLayout.KG_SALIDA]) ||
            num(row[colsLayout.KG_PT]) ||
            null,
          total_paradas_h: num(row[totalParadasCol]),
          tiempo_efectivo_h: num(row[totalParadasCol + 1]),
          total_tiempo_h: num(row[totalParadasCol + 2]),
          velocidad_teorica: num(row[colsLayout.VEL_TEORICA]),
          velocidad_real: num(row[colsLayout.VEL_REAL]),
          desperdicio_kg: num(row[colsLayout.DESP_KG_TOTAL]),
          desperdicio_ml: num(row[colsLayout.DESP_ML]),
          efectividad_pct: colsLayout.EFECTIVIDAD !== undefined ? num(row[colsLayout.EFECTIVIDAD]) : null,
          estructura: texto(row[colsLayout.ESTRUCTURA]),
          observaciones: texto(row[colsLayout.OBSERVACIONES]),
          paradas,
        });

        conteo[proceso === 'LAMINACION' ? 'laminacion' : 'corte']++;
      }
    }

    return {
      trabajos,
      errores,
      conteo,
      metas: {
        LAMINACION: metas.LAMINACION || {},
        CORTE: metas.CORTE || {},
      },
      horas_mes: horasMesGlobal,
      meta_metros: metaMetros,
      totales_del_mes: totalesByMaquina || {},
    };
  }
}

module.exports = MorrocelExcelParser;
