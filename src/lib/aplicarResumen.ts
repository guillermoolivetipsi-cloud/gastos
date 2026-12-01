import { db, guardarAjuste, leerAjuste, nuevoId } from "../db";
import type { Datos } from "../datos";
import type { Categoria, Cuenta, Movimiento, Recurrente } from "../tipos";
import { aprender, type Fila } from "./conciliar";
import { aUsd, cotizar } from "./cotizaciones";
import { periodoDe } from "./fecha";
import { redondear } from "./formato";
import { recurrenteDe } from "./recurrentes";
import type { Cargo } from "./resumen-tarjeta";

/* Guardar un resumen de tarjeta ya revisado: agrega lo que faltaba, corrige cuenta o
   moneda de lo que estaba mal cargado, vincula cobros con sus recurrentes, aprende
   los comercios y registra el cierre real. Primero lo que necesita la red, después
   todo en una sola transacción: o entra el resumen entero, o nada. */

export interface ParaAplicar {
  filas: Fila[];
  aplicar: Record<number, boolean>;
  /** Categoría elegida para cada fila que faltaba. */
  cats: Record<number, string>;
  tarjeta: Cuenta;
  cierre: string;
  vence: string;
  /** El cierre del resumen que viene, si el PDF lo trae: así lo que compres hasta ese día
   *  cae en el resumen que corresponde, sin estimar. */
  proximoCierre?: string | null;
  proximoVencimiento?: string | null;
  /** Los impuestos y cargos del resumen, si van: entran como un solo gasto en pesos de la
   *  tarjeta, con la fecha del cierre y en «Impuestos» (se crea si no existe). */
  cargos?: Cargo[];
  datos: Pick<Datos, "movimientos" | "recurrentes" | "categorias" | "tasaRec">;
}

/** Una compra en otra moneda (euros) que ya estaba cargada: toma los dólares que
 *  cobró el banco, que son los que salen de verdad. No cambia monto ni moneda (lo que
 *  viaja a Finanzas), así que no la marca como modificada. */
function cambioDelBanco(f: Fila): Partial<Movimiento> {
  const c = f.consumo, m = f.mov;
  if (!m || c.columna !== "USD" || !c.usd || m.moneda === "USD" || m.moneda !== c.moneda) return {};
  if (m.usd === c.usd && m.cotizacion?.fuente === "resumen") return {};
  return { usd: c.usd, cotizacion: { tasa: redondear(c.importe / c.usd, 6), fuente: "resumen", fecha: c.fecha } };
}

export async function aplicarResumen({ filas, aplicar, cats, tarjeta, cierre, vence, proximoCierre, proximoVencimiento, cargos = [], datos: d }: ParaAplicar) {
  const ahora = new Date().toISOString();
  // Lo anterior al primer movimiento de la app ya lo tiene Finanzas (venía de la
  // app anterior): se agrega marcado como exportado para no duplicarlo allá.
  let primera = "9999";
  for (const m of d.movimientos) if (m.fecha < primera) primera = m.fecha;
  const tasaRec: (r: Recurrente) => number | null = d.tasaRec;
  // 1) Primero lo que necesita la red (cotizaciones de los consumos en pesos)…
  const cots = new Map<number, Awaited<ReturnType<typeof cotizar>>>();
  for (const [i, f] of filas.entries())
    if (aplicar[i] && (f.tipo === "falta" || f.tipo === "credito") && f.consumo.columna === "ARS") cots.set(i, await cotizar("ARS", f.consumo.fecha, tarjeta.dolar));
  // Las devoluciones entran como ingreso de la tarjeta, en "Otros ingresos".
  const catsIngreso = d.categorias.filter(c => c.tipo === "ingreso" && !c.archivada);
  const catDevolucion = catsIngreso.find(c => c.nombre === "Otros ingresos") ?? catsIngreso[0];

  // 2) …después se arma todo en memoria…
  const agregados: Movimiento[] = [];
  const cambios: { id: string; changes: Partial<Movimiento> }[] = [];
  for (const [i, f] of filas.entries()) {
    // Un cobro que ya estaba en esta tarjeta y coincide con un recurrente (una suscripción, el gimnasio…) queda como su pago.
    if (f.tipo === "coincide" && f.mov) {
      const ch: Partial<Movimiento> = { ...(f.mov.recurrenteId || f.mov.tipo !== "gasto" ? {} : recurrenteDe(f.mov, d.recurrentes, [...d.movimientos, ...agregados], tasaRec) ?? {}), ...cambioDelBanco(f) };
      if (Object.keys(ch).length) cambios.push({ id: f.mov.id, changes: ch });
    }
    if (!aplicar[i]) continue;
    if (f.tipo === "credito") {
      const c = f.consumo, esArs = c.columna === "ARS";
      const cot = cots.get(i) ?? null;
      const mov: Movimiento = {
        id: nuevoId(), tipo: "ingreso", fecha: c.fecha, monto: Math.abs(c.importe), moneda: esArs ? "ARS" : (c.moneda as Movimiento["moneda"]),
        usd: esArs ? (cot ? aUsd(Math.abs(c.importe), cot.tasa) : null) : c.usd != null ? Math.abs(c.usd) : null,
        cotizacion: esArs ? cot ?? undefined : { tasa: c.usd ? redondear(c.importe / c.usd, 6) : 1, fuente: "resumen", fecha: c.fecha },
        cuentaId: tarjeta.id, categoriaId: catDevolucion?.id ?? "", etiquetas: [], comentario: c.comercio, creado: ahora, modificado: ahora,
        exportado: c.fecha < primera ? ahora : undefined,
      };
      if (!["USD", "EUR", "ARS"].includes(mov.moneda)) { mov.moneda = "USD"; mov.monto = Math.abs(c.usd ?? c.importe); }
      agregados.push(mov);
      continue;
    }
    if (f.tipo === "falta") {
      const c = f.consumo;
      const esArs = c.columna === "ARS";
      const cot = cots.get(i) ?? null;
      const mov: Movimiento = {
        id: nuevoId(), tipo: "gasto", fecha: c.fecha, monto: c.importe, moneda: esArs ? "ARS" : (c.moneda as Movimiento["moneda"]),
        usd: esArs ? (cot ? aUsd(c.importe, cot.tasa) : null) : c.usd,
        cotizacion: esArs ? cot ?? undefined : { tasa: c.usd ? redondear(c.importe / c.usd, 6) : 1, fuente: "resumen", fecha: c.fecha },
        cuentaId: tarjeta.id, categoriaId: cats[i], etiquetas: [], comentario: c.comercio, creado: ahora, modificado: ahora,
        exportado: c.fecha < primera ? ahora : undefined,
      };
      if (!["USD", "EUR", "ARS"].includes(mov.moneda)) { mov.moneda = "USD"; mov.monto = c.usd ?? c.importe; }
      Object.assign(mov, recurrenteDe(mov, d.recurrentes, [...d.movimientos, ...agregados], tasaRec) ?? {});
      agregados.push(mov);
    } else if (f.mov && (f.tipo === "otra-cuenta" || f.tipo === "moneda")) {
      const ch: Partial<Movimiento> = { cuentaId: tarjeta.id, modificado: ahora, ...(f.tipo === "otra-cuenta" ? cambioDelBanco(f) : {}) };
      if (f.tipo === "moneda") Object.assign(ch, { moneda: f.consumo.moneda, usd: f.consumo.usd, cotizacion: { tasa: redondear(f.consumo.importe / (f.consumo.usd ?? f.consumo.importe), 6), fuente: "resumen", fecha: f.consumo.fecha } });
      if (!f.mov.recurrenteId) Object.assign(ch, recurrenteDe({ ...f.mov, cuentaId: tarjeta.id }, d.recurrentes, [...d.movimientos, ...agregados], tasaRec) ?? {});
      cambios.push({ id: f.mov.id, changes: ch });
    }
  }

  // Los impuestos y cargos: un solo gasto por resumen.
  const totalCargos = redondear(cargos.reduce((t, c) => t + c.importe, 0), 2);
  let catNueva: Categoria | null = null;
  if (totalCargos > 0 && cierre && !yaTieneCargos(d.movimientos, tarjeta.id, cierre)) {
    let cat = d.categorias.find(c => c.tipo === "gasto" && c.nombre.trim().toLowerCase() === CAT_IMPUESTOS.toLowerCase());
    if (!cat) cat = catNueva = { id: nuevoId(), nombre: CAT_IMPUESTOS, tipo: "gasto", icono: "percentage", color: "#C2410C", orden: d.categorias.length };
    const cot = await cotizar("ARS", cierre, tarjeta.dolar);
    agregados.push({
      id: nuevoId(), tipo: "gasto", fecha: cierre, monto: totalCargos, moneda: "ARS", usd: cot ? aUsd(totalCargos, cot.tasa) : null, cotizacion: cot ?? undefined,
      cuentaId: tarjeta.id, categoriaId: cat.id, etiquetas: [], comentario: `${COMENTARIO_CARGOS} · ${cargos.map(c => `${c.nombre} ${Math.round(c.importe).toLocaleString("es-AR")}`).join(" · ")}`,
      creado: ahora, modificado: ahora,
    });
  }

  // 3) …y se guarda todo junto.
  const p = cierre ? periodoDe(cierre) : null;
  const venceDias = cierre && vence ? Math.max(1, Math.round((new Date(vence).getTime() - new Date(cierre).getTime()) / 864e5)) : tarjeta.venceDias;
  await db.transaction("rw", [db.movimientos, db.cuentas, db.ajustes, db.categorias], async () => {
    if (catNueva) await db.categorias.add(catNueva);
    await db.movimientos.bulkAdd(agregados);
    await db.movimientos.bulkUpdate(cambios.map(x => ({ key: x.id, changes: x.changes })));
    // Aprende los comercios: los que coincidieron y los que categorizaste.
    const reglas = await leerAjuste<Record<string, string>>("reglasComercio", {});
    await guardarAjuste("reglasComercio", aprender(reglas, filas.map((f, i) => ({ consumo: f.consumo, categoriaId: f.mov?.categoriaId ?? cats[i] })), d.categorias as Categoria[]));
    // El cierre real ordena en qué resumen cae cada compra, y el vencimiento, cuándo se paga.
    if (p) {
      await db.cuentas.where("id").equals(tarjeta.id).modify(c => { Object.assign(c, conCierres(c, cierre, proximoCierre ?? null, vence, proximoVencimiento ?? null)); c.venceDias = venceDias; });
      const hechos = await leerAjuste<Record<string, string>>("resumenesCargados", {});
      await guardarAjuste("resumenesCargados", { ...hechos, [`${tarjeta.id}|${p}`]: ahora });
    }
  });
  return { nuevos: agregados.length, corregidos: cambios.filter(x => "cuentaId" in x.changes).length };
}

export const CAT_IMPUESTOS = "Impuestos";
export const COMENTARIO_CARGOS = "Impuestos y cargos";
/** Si los impuestos de ese resumen ya se cargaron (al volver a subirlo, no se duplican). */
export const yaTieneCargos = (movs: Movimiento[], tarjetaId: string, cierre: string) =>
  movs.some(m => m.cuentaId === tarjetaId && m.fecha === cierre && m.tipo === "gasto" && !!m.comentario?.startsWith(COMENTARIO_CARGOS));

/** Los cierres reales que trae el resumen (el de este y, si viene, el del que sigue), y el
 *  rango «cierra entre el … y el …» corrido para que los incluya: así los meses que
 *  todavía no tienen cierre confirmado se estiman cerca de los reales. */
export function conCierres(c: Pick<Cuenta, "cierres" | "cierreDesde" | "cierreHasta" | "vencimientos">, cierre: string, proximo: string | null, vence?: string | null, proximoVence?: string | null) {
  const cierres = { ...(c.cierres ?? {}), [cierre.slice(0, 7)]: Number(cierre.slice(8)) };
  if (proximo) cierres[proximo.slice(0, 7)] = Number(proximo.slice(8));
  // Los vencimientos exactos que dice el banco (no siempre son cierre + los mismos días).
  const vencimientos = { ...(c.vencimientos ?? {}) };
  if (vence) vencimientos[cierre.slice(0, 7)] = vence;
  if (proximo && proximoVence) vencimientos[proximo.slice(0, 7)] = proximoVence;
  const dias = [Number(cierre.slice(8)), ...(proximo ? [Number(proximo.slice(8))] : [])];
  const desde = c.cierreDesde ?? 5, hasta = c.cierreHasta ?? 10;
  const fuera = dias.some(x => x < desde || x > hasta);
  return { cierres, vencimientos, cierreDesde: fuera ? Math.min(...dias) : desde, cierreHasta: fuera ? Math.max(...dias) : hasta };
}
