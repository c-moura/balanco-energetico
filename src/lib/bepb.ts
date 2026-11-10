import bundledData from "@/data/bepb.json";

export type Year = string;
export type Matrix = { cols: string[]; rows: [string, number[]][] };
export type BepbData = {
  matriz: Record<Year, Matrix>;
  eletrica: { years: number[]; rows: [string, number[]][] };
  activeYears?: Year[];
};

let activeData = bundledData as unknown as BepbData;
export function setBepbData(data: BepbData) { activeData = data; }
export function getBepbData() { return activeData; }
export function getAvailableYears(): Year[] { return Object.keys(activeData.matriz).sort((a, b) => Number(a) - Number(b)); }
export function getYears(): Year[] {
  const available = getAvailableYears();
  const active = new Set(activeData.activeYears ?? available.slice(-5));
  return available.filter((year) => active.has(year));
}
export function getComparisonYears(): [Year, Year] {
  const years = getYears();
  return [years.at(-2) ?? years[0] ?? "2024", years.at(-1) ?? years[0] ?? "2025"];
}
export function getLatestYear(): Year { return getYears().at(-1) ?? "2025"; }
export function matrixCols(year: Year) { return activeData.matriz[year]?.cols ?? []; }

export const PRIMARY = [
  "Energia Hidráulica",
  "Energia Solar",
  "Energia Eólica",
  "Lenha",
  "Caldo",
  "Melaço",
  "Bagaço",
  "Gás Natural",
  "Biogás",
];
export const SECONDARY = [
  "Etanol Anidro",
  "Etanol Hidratado",
  "Energia Elétrica",
  "Diesel",
  "Gasolina",
  "GLP",
  "Óleo Combustível",
  "Querosene de Aviação",
  "Carvão Vegetal",
];
export const ALL_SOURCES = [...PRIMARY, ...SECONDARY];
export const PETRO = ["Diesel", "Gasolina", "GLP", "Óleo Combustível", "Querosene de Aviação"];
export const BIOMASS = ["Lenha", "Bagaço", "Carvão Vegetal", "Biogás"];
export const RENEWABLE = new Set([
  "Energia Hidráulica",
  "Energia Solar",
  "Energia Eólica",
  "Lenha",
  "Caldo",
  "Melaço",
  "Bagaço",
  "Biogás",
]);

export const SECTORS = [
  "SETOR ENERGÉTICO",
  "RESIDENCIAL",
  "COMERCIAL",
  "PÚBLICO",
  "AGROPECUÁRIO",
  "TRANSPORTES - TOTAL",
  "INDUSTRIAL TOTAL",
];
export const SECTOR_DETAIL = [
  ...SECTORS.slice(0, 6),
  "RODOVIÁRIO",
  "AÉREO",
  "INDUSTRIAL TOTAL",
  "MINERAÇÃO E PELOTIZAÇÃO",
  "QUÍMICA",
  "NÃO FERROSOS E OUT. METALURG.",
  "TÊXTIL",
  "ALIMENTOS E BEBIDAS",
  "PAPEL E CELULOSE",
  "CERÂMICA",
  "OUTRAS INDÚSTRIAS",
];

export const TRANSFORM_ROWS = [
  "REFINARIAS DE PETRÓLEO",
  "PLANTAS DE GÁS NATURAL",
  "USINAS DE GASEIFICAÇÃO",
  "COQUERIAS",
  "CICLO DO COMBUSTÍVEL NUCLEAR",
  "CENTRAIS. ELET. SERV. PÚBLICO",
  "CENTRAIS ELET. AUTOPRODUTORAS",
  "CARVOARIAS",
  "DESTILARIAS",
  "OUTRAS TRANSFORMAÇÕES",
];

export function matrixRows(year: Year) {
  return activeData.matriz[year]?.rows ?? [];
}

/** Valor da Matriz Consolidada [linha × coluna] em 10³ tep */
export function v(year: Year, row: string, col: string): number {
  const matrix = activeData.matriz[year];
  const r = matrix?.rows.find(([l]) => l === row);
  const c = matrix?.cols.indexOf(col) ?? -1;
  if (!r || c < 0) return 0;
  return r[1][c] ?? 0;
}

export function electricYears() { return activeData.eletrica.years; }
/** Série histórica da aba elétrica expandida (GWh), primeira ocorrência do rótulo */
export function el(row: string, nth = 0): number[] {
  const found = activeData.eletrica.rows.filter(([l]) => l === row || l.startsWith(row));
  return found[nth]?.[1] ?? activeData.eletrica.years.map(() => 0);
}
export function elAt(row: string, year: number, nth = 0) {
  return el(row, nth)[activeData.eletrica.years.indexOf(year)] ?? 0;
}

export const pct = (a: number, b: number) => (b ? (a / b - 1) * 100 : 0);
export const share = (a: number, total: number) => (total ? (a / total) * 100 : 0);

const nf1 = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const fmt = (n: number) => nf1.format(n);
export const fmt0 = (n: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(n);

export const label = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s\-(/.])(\p{L})/gu, (_m, p, c) => p + c.toUpperCase())
    .replace(" - Total", " (total)")
    .replace("Centrais. Elet.", "Centrais Elét.")
    .replace(/ E /g, " e ");

/** Paleta por fonte (tokens CSS) */
const PALETTE = Array.from({ length: 12 }, (_, i) => `var(--chart-${i + 1})`);
export function colorOf(name: string) {
  const i = ALL_SOURCES.indexOf(name);
  const idx = i >= 0 ? i : [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return PALETTE[idx % PALETTE.length];
}
export const paletteAt = (i: number) => PALETTE[i % PALETTE.length];

/** Compara os dois anos mais recentes para uma lista de categorias */
export function compare(cats: string[], fn: (y: Year, c: string) => number, labeler = (c: string) => c, keepZero = false) {
  const [previous, current] = getComparisonYears();
  return cats
    .map((c) => ({ name: labeler(c), [previous]: fn(previous, c), [current]: fn(current, c) }))
    .filter((d) => keepZero || Math.abs(Number(d[previous] ?? 0)) > 0.0005 || Math.abs(Number(d[current] ?? 0)) > 0.0005);
}

/** Monta dados para série temporal a partir de linhas da aba elétrica */
export function elSeries(rows: [string, string, number?][]) {
  return electricYears().map((ano, i) => {
    const r: Record<string, number> = { ano };
    for (const [row, name, nth] of rows) r[name] = el(row, nth ?? 0)[i] ?? 0;
    return r;
  });
}
