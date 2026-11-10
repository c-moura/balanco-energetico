import type { Flow } from "@/components/bepb/Sankey";
import { PRIMARY, ALL_SOURCES, RENEWABLE, SECTORS, TRANSFORM_ROWS, el, electricYears, label, v, type Year } from "./bepb";

const T = "Energia Total";

/** C1_13c — Fluxo energético geral (10³ tep) */
export function generalFlows(y: Year): Flow[] {
  const f: Flow[] = [];
  for (const s of PRIMARY) {
    const p = v(y, "PRODUÇÃO", s);
    if (p > 0) f.push({ from: `Produção: ${s}`, to: RENEWABLE.has(s) ? "Renováveis" : "Não renováveis", value: p });
  }
  for (const s of ALL_SOURCES) {
    const imp = v(y, "IMPORTAÇÃO", s);
    if (imp > 0) f.push({ from: `Importação: ${s}`, to: "Importações", value: imp });
  }
  for (const n of ["Renováveis", "Não renováveis", "Importações"]) {
    const tot = f.filter((x) => x.to === n).reduce((a, x) => a + x.value, 0);
    f.push({ from: n, to: "Oferta de Energia", value: tot });
  }
  const est = v(y, "VARIAÇÃO DE ESTOQUES", T);
  if (est > 0) f.push({ from: "Retirada de estoques", to: "Oferta de Energia", value: est });
  const oferta = f.filter((x) => x.to === "Oferta de Energia").reduce((a, x) => a + x.value, 0);
  const exp = Math.abs(v(y, "EXPORTAÇÃO", T));
  const na = Math.abs(v(y, "NÃO APROVEITADA", T));
  const re = Math.abs(v(y, "REINJEÇÃO", T));
  const cf = v(y, "CONSUMO FINAL", T);
  f.push({ from: "Oferta de Energia", to: "Exportações", value: exp });
  f.push({ from: "Oferta de Energia", to: "Não aproveitada", value: na });
  f.push({ from: "Oferta de Energia", to: "Reinjeção", value: re });
  f.push({ from: "Oferta de Energia", to: "Consumo Final", value: cf });
  f.push({ from: "Oferta de Energia", to: "Perdas, transformação e ajustes", value: oferta - exp - na - re - cf });
  f.push({ from: "Consumo Final", to: "Consumo Energético", value: v(y, "CONSUMO FINAL ENERGÉTICO", T) });
  f.push({ from: "Consumo Final", to: "Consumo Não Energético", value: v(y, "CONSUMO FINAL NÃO ENERGÉTICO", T) });
  for (const s of SECTORS) f.push({ from: "Consumo Energético", to: label(s), value: v(y, s, T) });
  return f;
}

/** C2_xx — Sankey por energético a partir da coluna da Matriz Consolidada (10³ tep) */
export function sourceFlows(y: Year, col: string): Flow[] {
  const f: Flow[] = [];
  const OB = "Oferta Bruta";
  const add = (from: string, to: string, value: number) => value > 0 && f.push({ from, to, value });
  add("Produção", OB, v(y, "PRODUÇÃO", col));
  add("Importação", OB, v(y, "IMPORTAÇÃO", col));
  const est = v(y, "VARIAÇÃO DE ESTOQUES", col);
  est > 0 ? add("Retirada de estoques", OB, est) : add(OB, "Acréscimo de estoques", -est);
  for (const r of TRANSFORM_ROWS) {
    const x = v(y, r, col);
    x > 0 ? add(`Produzido em ${label(r)}`, OB, x) : add(OB, `Transformação: ${label(r)}`, -x);
  }
  const aj = v(y, "AJUSTES ESTATÍSTICOS", col);
  aj > 0 ? add("Ajuste estatístico (+)", OB, aj) : add(OB, "Ajuste estatístico (−)", -aj);
  add(OB, "Exportação", -v(y, "EXPORTAÇÃO", col));
  add(OB, "Não aproveitada", -v(y, "NÃO APROVEITADA", col));
  add(OB, "Reinjeção", -v(y, "REINJEÇÃO", col));
  add(OB, "Perdas", -v(y, "PERDAS DISTRIB. ARMAZENAGEM", col));
  add(OB, "Consumo Final", v(y, "CONSUMO FINAL", col));
  add("Consumo Final", "Não Energético", v(y, "CONSUMO FINAL NÃO ENERGÉTICO", col));
  add("Consumo Final", "Energético", v(y, "CONSUMO FINAL ENERGÉTICO", col));
  for (const s of SECTORS) add("Energético", label(s), v(y, s, col));
  return f;
}

/** C5_B03..C5_10 — Centros de transformação */
export function centerFlows(y: Year, rows: string[], name: string): Flow[] {
  const f: Flow[] = [];
  let inp = 0;
  let out = 0;
  for (const c of ALL_SOURCES) {
    const x = rows.reduce((a, r) => a + v(y, r, c), 0);
    if (x < -0.0005) {
      f.push({ from: c, to: name, value: -x });
      inp += -x;
    } else if (x > 0.0005) {
      f.push({ from: name, to: `${c} (produto)`, value: x });
      out += x;
    }
  }
  if (inp - out > 0.0005) f.push({ from: name, to: "Perdas de transformação", value: inp - out });
  return f;
}

/** C1_13d — Fluxo de eletricidade (GWh) */
export const EL_GEN = [
  ["HÍDRICA", "Hídrica", true],
  ["EÓLICA", "Eólica", true],
  ["SOLAR", "Solar", true],
  ["Bagaço de cana", "Bagaço de cana", true],
  ["Lenha", "Lenha", true],
  ["Licor preto", "Licor preto", true],
  ["Outras fontes renováveis", "Outras renováveis", true],
  ["Carvão vapor", "Carvão vapor", false],
  ["Gás natural", "Gás natural", false],
  ["Gás de coqueria", "Gás de coqueria", false],
  ["Óleo combustível", "Óleo combustível", false],
  ["Óleo diesel", "Óleo diesel", false],
  ["Outras fontes não renováveis", "Outras não renováveis", false],
] as const;
export const EL_SECTORS = ["SETOR ENERGÉTICO", "RESIDENCIAL", "COMERCIAL", "PÚBLICO", "AGROPECUÁRIO", "TRANSPORTES TOTAL", "INDUSTRIAL TOTAL"];

export function electricityFlows(year: number): Flow[] {
  const i = electricYears().indexOf(year);
  const at = (r: string) => el(r)[i] ?? 0;
  const f: Flow[] = [];
  for (const [row, name, ren] of EL_GEN) {
    const g = at(row);
    if (g > 0) f.push({ from: name, to: ren ? "Geração renovável" : "Geração não renovável", value: g });
  }
  for (const n of ["Geração renovável", "Geração não renovável"]) {
    f.push({ from: n, to: "Oferta de eletricidade", value: f.filter((x) => x.to === n).reduce((a, x) => a + x.value, 0) });
  }
  f.push({ from: "Importação", to: "Oferta de eletricidade", value: at("IMPORTAÇÃO") });
  f.push({ from: "Oferta de eletricidade", to: "Exportação", value: Math.abs(at("EXPORTAÇÃO")) });
  f.push({ from: "Oferta de eletricidade", to: "Perdas", value: Math.abs(at("PERDAS DISTRIB. ARMAZENAGEM")) });
  for (const s of EL_SECTORS) f.push({ from: "Oferta de eletricidade", to: label(s), value: at(s) });
  return f;
}
