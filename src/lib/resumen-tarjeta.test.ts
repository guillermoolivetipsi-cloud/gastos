import { expect, it } from "vitest";
import { leerResumen } from "./resumen-tarjeta";

// Renglones de ejemplo del lector de Finanzas; los comercios son inventados.
const EXTERIOR_MC = "01-Ago-26 PADEL CLUB(ESP,EUR,  16,99) 00988  19,63";
const EXTERIOR_VISA = "02-08-26 F SUPER BCN    EUR   54,46 341111 63,52";
const PESOS = "25-08-26 TIENDA ONLINE 123456 68.000,00";

it("lee los tres formatos de renglón y deja afuera pagos e impuestos", () => {
  const r = leerResumen(["MASTERCARD", EXTERIOR_MC, EXTERIOR_VISA, PESOS, "05-08-26 SU PAGO EN PESOS 000123 50.000,00", "TOTAL CONSUMOS DEL MES 68.000,00 83,15"].join("\n"));
  expect(r.consumos.map(c => [c.fecha, c.comercio, c.importe, c.usd])).toEqual([
    ["2026-08-01", "PADEL CLUB", 16.99, 19.63], ["2026-08-02", "SUPER BCN", 54.46, 63.52], ["2026-08-25", "TIENDA ONLINE", 68000, null],
  ]);
  expect(r.cuadra).toBe(true);
});

it("lee las fechas de cierre y vencimiento en los formatos habituales", () => {
  expect(leerResumen("CIERRE ACTUAL 25-Sep-26  VENCIMIENTO ACTUAL 06-Oct-26").cierre).toBe("2026-09-25");
  expect(leerResumen("CIERRE ACTUAL 25-Sep-26  VENCIMIENTO ACTUAL 06-Oct-26").vencimiento).toBe("2026-10-06");
  expect(leerResumen("Cierre actual: 25/09/2026\nVencimiento actual: 06/10/2026").cierre).toBe("2026-09-25");
  expect(leerResumen(PESOS).cierre).toBeNull();
});

it("Galicia: las fechas vienen en una fila sin rótulos (cierre, vencimiento y el próximo cierre)", async () => {
  const { conCierres } = await import("./aplicarResumen");
  const r = leerResumen(`Resumen de tarjeta de credito VISA\n959.875,45\n835,94\n29-Oct-26 11-Nov-26 26-Nov-26 04-Dic-26 30-Dic-26 08-Ene-27\nDETALLE DEL CONSUMO\n`);
  expect([r.cierre, r.vencimiento, r.proximoCierre, r.proximoVencimiento]).toEqual(["2026-11-26", "2026-12-04", "2026-12-30", "2027-01-08"]);
  // La tarjeta estaba en «entre el 5 y el 10»: queda con los dos cierres reales y el rango corrido.
  const c = conCierres({ cierreDesde: 5, cierreHasta: 10 }, "2026-11-26", "2026-12-30", "2026-12-04", "2027-01-08");
  expect(c).toEqual({ cierres: { "2026-11": 26, "2026-12": 30 }, vencimientos: { "2026-11": "2026-12-04", "2026-12": "2027-01-08" }, cierreDesde: 26, cierreHasta: 30 });
  // El vencimiento del próximo resumen es el del banco (8 ene), no cierre + 8 días (7 ene).
  const { vencimiento } = await import("./tarjeta");
  expect(vencimiento({ ...c, venceDias: 8 } as never, "2026-12")).toBe("2027-01-08");
});

it("impuestos y cargos: los que se pagan, sin la percepción del 30%, su devolución, el saldo ni los pagos", async () => {
  const visa = leerResumen([
    "SALDO ANTERIOR 429.820,21 893,25",
    "04-11-26  SU PAGO EN PESOS -16.602,76  ",
    "11-11-26  DEV.IMP. RG 5617  30%( 1377391,50) -413.217,45  ",
    "26-11-26  IIBB PERCEP-CABA 2,00%(    4795,96) 95,91  ",
    "26-11-26  IIBB PERCEP-CABA 2,00%(    7907,72) 158,15  ",
    "26-11-26  IVA RG 4240 21%(    4795,96) 1.007,15  ",
    "26-11-26  IVA RG 4240 21%(    7907,72) 1.660,62  ",
    "26-11-26  DB.RG 5617  30% (  1340847,76 ) 402.254,32  ",
    "25-11-26 K MERPAGO*SMILESFIDELIDADEA 467335 68.000,00  ",
    "                      El monto de IVA discriminado no puede computarse como crédito fiscal.",
  ].join("\n"));
  expect(visa.cargos).toEqual([{ nombre: "Ingresos brutos", importe: 254.06 }, { nombre: "IVA servicios digitales", importe: 2667.77 }]);
  expect(visa.consumos.map(c => c.importe)).toEqual([68000]);
  const master = leerResumen([
    "MASTERCARD",
    "DEV PER RG 4815 30%              -78.771,53  ",
    "         SALDO PENDIENTE                  24.707,46 0,00",
    "INTERESES DE FINANCIACION        1.201,06  ",
    "I.V.A. 21,0%                     252,22  ",
    "PERCEPCION IVA DTO 354/18        32.649,90  ",
    "PERCEP.AFIP RG 4815 30%          822.582,53  ",
    "PERC IIBB SERV DIG CABA          3.109,51  ",
    "TOTAL A PAGAR 889.502,68 1.696,16",
  ].join("\n"));
  expect(master.cargos).toEqual([
    { nombre: "Intereses", importe: 1201.06 }, { nombre: "IVA de los intereses", importe: 252.22 },
    { nombre: "Percepción IVA", importe: 32649.9 }, { nombre: "Ingresos brutos", importe: 3109.51 },
  ]);
  // Al volver a subir el resumen, no se duplica.
  const { yaTieneCargos } = await import("./aplicarResumen");
  const mov = { cuentaId: "visa", fecha: "2026-11-26", tipo: "gasto", comentario: "Impuestos y cargos · IVA servicios digitales 2.668" } as never;
  expect(yaTieneCargos([mov], "visa", "2026-11-26")).toBe(true);
  expect(yaTieneCargos([mov], "master", "2026-11-26")).toBe(false);
});
