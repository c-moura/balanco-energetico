import * as XLSX from "xlsx";
import type { BepbData, Matrix } from "@/lib/bepb";

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MATRIX_SHEET = /^Matriz Consolidada\s+(20\d{2})$/i;
const ELECTRICITY_SHEET = "mat_eletricidade_pb_expandida";

function asRows(workbook: XLSX.WorkBook, name: string) {
  const sheet = workbook.Sheets[name];
  if (!sheet) throw new Error(`A aba "${name}" não foi encontrada.`);
  return XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: null });
}

function parseMatrix(workbook: XLSX.WorkBook, name: string, year: string): Matrix {
  const rows = asRows(workbook, name);
  const cols = rows[3]?.slice(2, 23).map((cell) => String(cell ?? "").trim()) ?? [];
  if (cols.length !== 21 || cols.some((col) => !col)) {
    throw new Error(`A aba "${name}" precisa ter 21 colunas de energéticos na linha 4.`);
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
  if (matrixRows.length < 40) throw new Error(`A aba "${name}" não contém linhas suficientes da matriz consolidada.`);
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
  for (const row of rows.slice(2)) {
    const label = String(row?.[0] ?? "").trim();
    if (!label) continue;
    const values = years.map((year) => {
      const sourceColumn = yearColumns.find((item) => item.year === year)?.column ?? 1;
      const value = row[sourceColumn];
      if (value == null || value === "") return 0;
      const number = Number(value);
      if (!Number.isFinite(number)) return null;
      return number;
    });
    if (values.some((value) => value === null)) continue;
    rowsData.push([label, values as number[]]);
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
  if (matrixSheets.length < 2) throw new Error("O arquivo precisa conter as abas Matriz Consolidada de dois anos consecutivos.");

  const latestCurrent = Math.max(...Object.keys(current.matriz).map(Number));
  const incomingYears = matrixSheets.map(({ year }) => Number(year));
  const latestIncoming = Math.max(...incomingYears);
  if (!incomingYears.includes(latestCurrent) || latestIncoming !== latestCurrent + 1) {
    throw new Error(`Envie a edição que contenha ${latestCurrent} e ${latestCurrent + 1}.`);
  }

  const matriz = { ...current.matriz };
  for (const { name, year } of matrixSheets) matriz[year] = parseMatrix(workbook, name, year);
  const eletrica = parseElectricity(workbook);
  if (!eletrica.years.includes(latestIncoming)) {
    throw new Error(`A série elétrica não inclui o ano ${latestIncoming}.`);
  }

  return {
    data: { matriz, eletrica },
    addedYears: [String(latestIncoming)],
  };
}
