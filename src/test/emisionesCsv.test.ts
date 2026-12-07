import { describe, expect, it } from "vitest";
import Papa from "papaparse";
import { buildEmisionesCsv, type EmisionCsvRow } from "@/lib/emisionesCsv";

const base: EmisionCsvRow = {
  id: "1",
  simbolo_cfb: "C5990A-2",
  valor_nominal_usd: 3669.36,
  precio: 0.96,
  fecha_emision: "2026-10-19",
  fecha_vencimiento: "2026-11-02",
  estado: "activa",
  rendimiento_anualizado: 0.1033,
  monto_efectivo_usd: 3559.28,
  tasa_cambio_bs_usd: 36.5,
  dias_colocados: 90,
  programas: {
    codigo_pcfb: "PCFB-001",
    cedentes: { razon_social: "CORPORACION FBK CA", rif: "J501934070", codigo_cliente: "CLI-01" },
  },
  financistas: { razon_social: "GRUPO CASHEA VE CA", rif: "J501934070" },
};

/** Devuelve la celda `name` de la primera fila de datos, sin comas de por medio. */
function column(dias: number, name: string, fmt: "es" | "us" = "us"): string {
  const csv = buildEmisionesCsv([{ ...base, dias_colocados: dias }], fmt);
  const [headerLine, dataLine] = csv.replace(/^\uFEFF/, "").trimEnd().split("\r\n");
  const strip = (s: string) => s.replace(/^"|"$/g, "");
  const sep = fmt === "es" ? '";"' : '","';
  const keys = headerLine.split(sep).map(strip);
  const vals = dataLine.split(sep).map(strip);
  return vals[keys.indexOf(name)];
}

describe("CSV de emisiones — tasa de derecho de registro", () => {
  it("exporta 0.1% como 0.001, no como 0.1", () => {
    expect(column(90, "Tasa Derecho Registro")).toBe("0.00100");
  });

  it("exporta el plazo de 14 días como 0.00078 sin redondear a 4 decimales", () => {
    expect(column(14, "Tasa Derecho Registro")).toBe("0.00078");
  });

  it("mantiene el precio en la misma notación decimal que la tasa", () => {
    expect(column(90, "Precio")).toBe("0.9600");
    expect(Number(column(90, "Tasa Derecho Registro"))).toBeCloseTo(0.001, 8);
  });

  it("usa coma decimal en el formato es-VE", () => {
    expect(column(14, "Tasa Derecho Registro", "es")).toBe("0,00078");
  });

  it("el derecho en USD sigue siendo monto efectivo por la tasa decimal", () => {
    expect(column(14, "Derecho de Registro USD")).toBe("2.7762");
  });
});

describe.each(["us", "es"] as const)("Exportación CSV — formato %s", (fmt) => {
  function exported(rows: EmisionCsvRow[]) {
    const csv = buildEmisionesCsv(rows, fmt);
    // Comprobar los bytes UTF-8 que se guardan, no solo la cadena original.
    const bytes = Buffer.from(csv, "utf8");
    const decoded = bytes.toString("utf8");
    const parsed = Papa.parse<Record<string, string>>(decoded, {
      header: true,
      delimiter: fmt === "es" ? ";" : ",",
      skipEmptyLines: true,
    });
    expect(parsed.errors).toEqual([]);
    return { csv: decoded, bytes, fields: parsed.meta.fields, rows: parsed.data };
  }

  const decimal = (value: string) => fmt === "es" ? value.replace(".", ",") : value;

  it("conserva las tasas como fracciones decimales con cinco decimales en cada fila", () => {
    const { fields, rows } = exported([
      { ...base, dias_colocados: 90 },
      { ...base, dias_colocados: 14 },
    ]);
    expect(fields).toContain("Tasa Derecho Registro");
    expect(fields).not.toContain("Tasa Derecho Registro %");
    expect(rows.map((row) => row["Tasa Derecho Registro"])).toEqual([
      decimal("0.00100"), decimal("0.00078"),
    ]);
    expect(rows.map((row) => Number(row["Tasa Derecho Registro"].replace(",", "."))))
      .toEqual([0.001, 0.00078]);
  });

  it("mantiene cuatro decimales en los importes y el precio, y cero en Monto SIBE", () => {
    const { rows } = exported([{ ...base, dias_colocados: 14 }]);
    expect(rows[0]).toMatchObject({
      "Valor Nominal USD": decimal("3669.3600"),
      "Monto SIBE": "3669",
      "Monto Efectivo USD": decimal("3559.2800"),
      "Precio": decimal("0.9600"),
      "Rendimiento Anualizado": decimal("0.1033"),
      "Tasa BCV Emisión": decimal("36.5000"),
      "Derecho de Registro USD": decimal("2.7762"),
      "Derecho de Registro Bs": decimal("101.3327"),
    });
  });

  it.each([true, false])("preserva los acentos y la ñ con cedente vía programa=%s", (withProgram) => {
    const cedente = {
      razon_social: 'Corporación Muñoz, C.A.; "Inversión"',
      rif: "J501934070",
      codigo_cliente: "CÓD-Ñ01",
    };
    const financista = { razon_social: "Inversiones Peña, C.A.", rif: "J501934071" };
    const programa = "CFB-Corporación Muñoz-CASHEA-2026-A";
    const { csv, bytes, fields, rows } = exported([{
      ...base,
      programas: withProgram ? { codigo_pcfb: programa, cedentes: cedente } : null,
      cedentes: withProgram ? null : cedente,
      financistas: financista,
    }]);
    expect(Array.from(bytes.subarray(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    expect(csv.startsWith('\uFEFF"Simbolo CFB"')).toBe(true);
    expect(csv).not.toContain("sep=");
    expect(fields).toEqual(expect.arrayContaining([
      "Código Cliente Cedente", "Fecha Emisión", "Tasa BCV Emisión",
    ]));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      "Programa": withProgram ? programa : "N/A",
      "Cedente": cedente.razon_social,
      "Código Cliente Cedente": "CÓD-Ñ01",
      "Financista": financista.razon_social,
    });
  });
});
