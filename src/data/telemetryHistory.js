/**
 * Historial rodante de telemetría en memoria del cliente.
 *
 * La API solo persiste el último valor por variable (no hay serie histórica),
 * así que la TV acumula sus propias muestras para dibujar el sparkline de área
 * tipo Grafana. El store vive a nivel de módulo para sobrevivir al montaje y
 * desmontaje de los slides durante la rotación.
 */

const MAX_PUNTOS = 48;
const historial = new Map();

/** Registra una muestra por variable. Ignora valores nulos o no numéricos. */
export function registrarTelemetria(variables) {
  if (!variables) return;
  for (const [clave, lectura] of Object.entries(variables)) {
    const bruto = lectura?.valor;
    if (bruto === null || bruto === undefined) continue;
    const valor = Number(bruto);
    if (!Number.isFinite(valor)) continue;
    const serie = historial.get(clave) || [];
    serie.push(valor);
    if (serie.length > MAX_PUNTOS) serie.splice(0, serie.length - MAX_PUNTOS);
    historial.set(clave, serie);
  }
}

/** Copia de las últimas muestras de una variable (vacío si no hay datos). */
export function obtenerHistorial(clave) {
  return historial.get(clave) || [];
}
