import { describe, expect, it } from "vitest";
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
