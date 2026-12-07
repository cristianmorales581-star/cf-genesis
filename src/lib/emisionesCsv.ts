/**
 * Construcción del CSV descargable del cuadro de emisiones.
 * Separada de la página para poder probar las reglas de formato sin renderizar React.
 */

export type CsvFormat = "es" | "us";

export interface EmisionCsvRow {
  id: string; simbolo_cfb: string; valor_nominal_usd: number; precio: number;
  fecha_emision: string; fecha_vencimiento: string; estado: string;
  rendimiento_anualizado: number; monto_efectivo_usd: number;
  tasa_cambio_bs_usd: number; dias_colocados: number;
  programa_id?: string | null; cedente_id?: string | null; financista_id?: string | null;
  cantidad_ordenes_compra?: number | null;
  programas?: { codigo_pcfb: string; cedentes?: { razon_social: string; rif: string; codigo_cliente?: string | null } } | null;
  cedentes?: { razon_social: string; rif: string; codigo_cliente?: string | null } | null;
  financistas?: { razon_social: string; rif: string } | null;
}

export const DERECHO_REGISTRO_RATE_DEFAULT = 0.001; // 0.1%
export const DERECHO_REGISTRO_RATE_14D = 0.00078;   // 0.078%

/** Tasa en fracción decimal: 0.1% -> 0.001, 0.078% -> 0.00078 (misma convención que el precio). */
export function getDerechoRegistroRate(dias: number) {
  return dias === 14 ? DERECHO_REGISTRO_RATE_14D : DERECHO_REGISTRO_RATE_DEFAULT;
}

export const calcDerechoRegistroUsd = (montoEfectivoUsd: number, dias: number) =>
  Number(montoEfectivoUsd) * getDerechoRegistroRate(dias);

export const calcDerechoRegistroBs = (montoEfectivoUsd: number, dias: number, tasa: number) =>
  calcDerechoRegistroUsd(montoEfectivoUsd, dias) * Number(tasa);

const cedenteDe = (r: EmisionCsvRow) => r.programas?.cedentes ?? r.cedentes ?? null;
const programaDe = (r: EmisionCsvRow) => r.programas?.codigo_pcfb ?? "N/A";

/** Escapa SIEMPRE entre comillas: evita que Excel rompa filas por comas/;/saltos de línea. */
export function csvEscape(v: unknown): string {
  if (v === null || v === undefined) return '""';
  return `"${String(v).replace(/"/g, '""')}"`;
}

/** Número plano, sin separador de miles, con el decimal que espera Excel según el formato. */
export function csvNum(n: number | null | undefined, fmt: CsvFormat, decimals = 4): string {
  const v = Number(n);
  if (!isFinite(v)) return "";
  const s = v.toFixed(decimals);
  return fmt === "es" ? s.replace(".", ",") : s;
}

export function buildEmisionesCsv(rows: EmisionCsvRow[], fmt: CsvFormat): string {
  const sep = fmt === "es" ? ";" : ",";
  const header = [
    "Simbolo CFB", "Programa", "Cedente", "RIF Cedente", "Código Cliente Cedente", "Financista", "RIF Financista",
    "Valor Nominal USD", "Monto SIBE", "Monto Efectivo USD", "Precio",
    "Rendimiento Anualizado", "Fecha Emisión", "Fecha Vencimiento", "Estado",
    "Tasa BCV Emisión", "Tasa Derecho Registro", "Derecho de Registro USD", "Derecho de Registro Bs",
  ];
  const lines = [header.map(csvEscape).join(sep)];
  for (const r of rows) {
    const drUsd = calcDerechoRegistroUsd(Number(r.monto_efectivo_usd), r.dias_colocados);
    const drBs = calcDerechoRegistroBs(Number(r.monto_efectivo_usd), r.dias_colocados, Number(r.tasa_cambio_bs_usd));
    const drRate = getDerechoRegistroRate(r.dias_colocados);
    const montoSibe = Math.round(Number(r.valor_nominal_usd));
    lines.push([
      r.simbolo_cfb,
      programaDe(r),
      cedenteDe(r)?.razon_social ?? "",
      cedenteDe(r)?.rif ?? "",
      cedenteDe(r)?.codigo_cliente ?? "",
      r.financistas?.razon_social ?? "SIN FINANCISTA",
      r.financistas?.rif ?? "",
      csvNum(r.valor_nominal_usd, fmt),
      csvNum(montoSibe, fmt, 0),
      csvNum(r.monto_efectivo_usd, fmt),
      csvNum(r.precio, fmt),
      csvNum(r.rendimiento_anualizado, fmt),
      r.fecha_emision,
      r.fecha_vencimiento,
      r.estado,
      csvNum(r.tasa_cambio_bs_usd, fmt),
      csvNum(drRate, fmt, 5),
      csvNum(drUsd, fmt),
      csvNum(drBs, fmt),
    ].map(csvEscape).join(sep));
  }
  // Nota: NO se emite la directiva "sep=" porque hace que Excel ignore el BOM UTF-8
  // y decodifique el archivo como ANSI (ej: "CorporaciÃ³n" en vez de "Corporación").
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}
