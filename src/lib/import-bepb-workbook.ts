import * as XLSX from "xlsx";
import type { BepbData, Matrix } from "@/lib/bepb";

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MATRIX_SHEET = /^Matriz Consolidada\s+(20\d{2})$/i;
const ELECTRICITY_SHEET = "mat_eletricidade_pb_expandida";

function asRows(workbook: XLSX.WorkBook, name: string) {
  const sheet = workbook.Sheets[name];
  if (!sheet) throw new Error(`A aba "${name}" não foi encontrada.`);
  const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
  range.s.r = 0;
  range.s.c = 0;
  return XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: null, range });
}

function parseMatrix(workbook: XLSX.WorkBook, name: string, year: string): Matrix {
  const rows = asRows(workbook, name);
  const cols = rows[3]?.slice(2, 23).map((cell) => String(cell ?? "").trim()) ?? [];
  if (cols.length !== 21 || cols.some((col) => !col) || new Set(cols).size !== 21) {
    throw new Error(`A aba "${name}" precisa ter 21 colunas de energéticos na linha 4.`);
  }
  if (String(rows[52]?.[1] ?? "").trim()) {
    throw new Error(`A aba "${name}" contém dados de matriz além das 47 linhas esperadas.`);
  }

  const matrixRows: [string, number[]][] = [];
  for (const row of rows.slice(5, 52)) {
    const label = String(row?.[1] ?? "").trim();
    if (!label) continue;
    const values = cols.map((_, index) => {
      const value = row[index + 2];
      if (value == null || value === "") return 0;
      const number = Number(value);
      if (!Number.isFinite(number)) throw new Error(`Valor inválido na aba "${name}", linha ${matrixRows.length + 6}.`);
      return number;
    });
    matrixRows.push([label, values]);
  }
  if (matrixRows.length !== 47) throw new Error(`A aba "${name}" precisa conter exatamente 47 linhas da matriz consolidada.`);
  if (new Set(matrixRows.map(([label]) => label)).size !== matrixRows.length) throw new Error(`A aba "${name}" contém rótulos de linha duplicados.`);
  return { cols, rows: matrixRows };
}

function parseElectricity(workbook: XLSX.WorkBook) {
  const rows = asRows(workbook, ELECTRICITY_SHEET);
  const header = rows[1] ?? [];
  const yearColumns = header.flatMap((value, column) => {
    const year = Number(value);
    return column > 0 && Number.isInteger(year) && year >= 1900 && year <= 2200 ? [{ year, column }] : [];
  });
  if (yearColumns.length < 10) throw new Error(`A aba "${ELECTRICITY_SHEET}" precisa ter uma série histórica de anos na linha 2.`);
  const years = yearColumns.map(({ year }) => year).sort((a, b) => a - b);
  if (new Set(years).size !== years.length) throw new Error("A aba elétrica contém anos repetidos.");

  const rowsData: [string, number[]][] = [];
  for (const [index, row] of rows.slice(2).entries()) {
    const label = String(row?.[0] ?? "").trim();
    if (!label) continue;
    const rawValues = yearColumns.map(({ column }) => row[column]);
    const hasNumericValue = rawValues.some((value) => value != null && value !== "" && Number.isFinite(Number(value)));
    if (!hasNumericValue) continue;
    const values = years.map((year) => {
      const sourceColumn = yearColumns.find((item) => item.year === year)?.column ?? 1;
      const value = row[sourceColumn];
      if (value == null || value === "") return 0;
      const number = Number(value);
      if (!Number.isFinite(number)) throw new Error(`Valor inválido na aba "${ELECTRICITY_SHEET}", linha ${index + 3}.`);
      return number;
    });
    rowsData.push([label, values]);
  }
  if (rowsData.length < 30) throw new Error("A aba elétrica não contém linhas numéricas suficientes.");
  return { years, rows: rowsData };
}

export async function importBepbWorkbook(file: File, current: BepbData): Promise<{ data: BepbData; addedYears: string[] }> {
  if (!file.name.toLowerCase().endsWith(".xlsx")) throw new Error("Selecione um arquivo .xlsx.");
  if (file.size === 0 || file.size > MAX_FILE_SIZE) throw new Error("O arquivo precisa ter até 20 MB.");

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellFormula: false });
  } catch {
    throw new Error("Não foi possível ler o arquivo. Confira se ele é uma planilha XLSX válida.");
  }

  const matrixSheets = workbook.SheetNames.flatMap((name) => {
    const match = MATRIX_SHEET.exec(name.trim());
    return match ? [{ name, year: match[1]! }] : [];
  });
  if (matrixSheets.length !== 2) throw new Error("O arquivo precisa conter exatamente duas abas Matriz Consolidada de anos consecutivos.");

  const latestCurrent = Math.max(...Object.keys(current.matriz).map(Number));
  const incomingYears = matrixSheets.map(({ year }) => Number(year));
  const latestIncoming = Math.max(...incomingYears);
  if (new Set(incomingYears).size !== 2 || !incomingYears.includes(latestCurrent) || !incomingYears.includes(latestCurrent + 1) || latestIncoming !== latestCurrent + 1) {
    throw new Error(`Envie a edição que contenha ${latestCurrent} e ${latestCurrent + 1}.`);
  }

  const matriz = { ...current.matriz };
  const reference = current.matriz[String(latestCurrent)];
  if (!reference) throw new Error(`A base atual não contém a matriz ${latestCurrent}.`);
  for (const { name, year } of matrixSheets) {
    const matrix = parseMatrix(workbook, name, year);
    if (matrix.cols.some((col, index) => col !== reference.cols[index]) || matrix.rows.length !== reference.rows.length || matrix.rows.some(([label], index) => label !== reference.rows[index]?.[0])) {
      throw new Error(`A aba "${name}" não corresponde à estrutura da matriz já publicada.`);
    }
    matriz[year] = matrix;
  }
  const eletrica = parseElectricity(workbook);
  if (!eletrica.years.includes(latestIncoming)) {
    throw new Error(`A série elétrica não inclui o ano ${latestIncoming}.`);
  }
  if (!current.eletrica.years.includes(latestCurrent)) {
    throw new Error(`A série elétrica da base atual não contém o ano ${latestCurrent}.`);
  }
  const expectedElectricYears = [...current.eletrica.years, latestIncoming].sort((a, b) => a - b);
  if (eletrica.years.length !== expectedElectricYears.length || eletrica.years.some((year, index) => year !== expectedElectricYears[index])) {
    throw new Error("A série elétrica deve manter todos os anos já publicados e acrescentar somente o novo ano.");
  }

  const nextActiveYears = [...new Set([...(current.activeYears ?? Object.keys(current.matriz).sort((a, b) => Number(a) - Number(b)).slice(-5)), String(latestIncoming)])]
    .sort((a, b) => Number(a) - Number(b))
    .slice(-5);

  return {
    data: { matriz, eletrica, activeYears: nextActiveYears },
    addedYears: [String(latestIncoming)],
  };
}
