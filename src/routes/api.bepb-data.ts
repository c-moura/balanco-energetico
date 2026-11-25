import { createFileRoute } from "@tanstack/react-router";
import bundledData from "@/data/bepb.json";
import { isAdmin, readStored, sameOrigin, writeStored } from "@/lib/server/bepb-storage";

const DATA_KEY = "bepb:dataset:v1";

function validDataset(value: unknown): value is { matriz: Record<string, { cols: string[]; rows: [string, number[]][] }>; eletrica: { years: number[]; rows: [string, number[]][] }; activeYears?: string[] } {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, any>;
  if (!data["matriz"] || typeof data["matriz"] !== "object" || !data["eletrica"] || typeof data["eletrica"] !== "object") return false;
  const years = Object.keys(data["matriz"]);
  if (!years.length || years.some((year) => !/^20\d{2}$/.test(year))) return false;
  if (data["activeYears"] !== undefined && (!Array.isArray(data["activeYears"]) || data["activeYears"].length < 2 || data["activeYears"].length > 5 || new Set(data["activeYears"]).size !== data["activeYears"].length || data["activeYears"].some((year: unknown) => typeof year !== "string" || !years.includes(year)))) return false;
  const reference = data["matriz"][years[0]!];
  if (years.some((year) => {
    const matrix = data["matriz"][year];
    return !Array.isArray(matrix?.cols) || matrix.cols.length !== 21 || matrix.cols.some((col: unknown) => typeof col !== "string" || !col.trim()) || new Set(matrix.cols).size !== 21 || !Array.isArray(matrix?.rows) || matrix.rows.length !== 47 || matrix.rows.some((row: unknown) => !Array.isArray(row) || typeof row[0] !== "string" || !String(row[0]).trim() || !Array.isArray(row[1]) || row[1].length !== 21 || row[1].some((x: unknown) => typeof x !== "number" || !Number.isFinite(x))) || new Set(matrix.rows.map((row: [string, number[]]) => row[0])).size !== matrix.rows.length || matrix.cols.some((col: string, index: number) => col !== reference?.cols?.[index]) || matrix.rows.length !== reference?.rows?.length || matrix.rows.some((row: [string, number[]], index: number) => row[0] !== reference?.rows?.[index]?.[0]);
  })) return false;
  const electric = data["eletrica"];
  return Array.isArray(electric.years) && electric.years.length > 0 && electric.years.every(Number.isInteger) && new Set(electric.years).size === electric.years.length && electric.years.every((year: number, index: number) => index === 0 || year > electric.years[index - 1]) && Array.isArray(electric.rows) && electric.rows.length >= 30 && electric.rows.every((row: unknown) => Array.isArray(row) && typeof row[0] === "string" && Array.isArray(row[1]) && row[1].length === electric.years.length && row[1].every((x: unknown) => typeof x === "number" && Number.isFinite(x)));
}

export const Route = createFileRoute("/api/bepb-data")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const saved = await readStored(DATA_KEY, request);
        const data = saved ? JSON.parse(saved) : bundledData;
        const availableYears = Object.keys(data.matriz).sort((a, b) => Number(a) - Number(b));
        const savedActiveYears = Array.isArray(data.activeYears)
          ? data.activeYears.filter((year: unknown): year is string => typeof year === "string" && availableYears.includes(year)).sort((a: string, b: string) => Number(a) - Number(b))
          : [];
        const activeYears = (savedActiveYears.length >= 2 ? savedActiveYears : availableYears).slice(-5);
        return Response.json({ ...data, activeYears }, { headers: { "cache-control": "no-store" } });
      },
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return Response.json({ error: "Origem da requisição inválida." }, { status: 403 });
        if (!(await isAdmin(request))) return Response.json({ error: "Acesso administrativo necessário." }, { status: 401 });
        const length = Number(request.headers.get("content-length") ?? 0);
        if (length > 5 * 1024 * 1024) return Response.json({ error: "A base excede o limite de 5 MB." }, { status: 413 });
        let data: unknown;
        try { data = await request.json(); } catch { return Response.json({ error: "O conteúdo enviado não é um JSON válido." }, { status: 400 }); }
        if (new TextEncoder().encode(JSON.stringify(data)).length > 5 * 1024 * 1024) return Response.json({ error: "A base excede o limite de 5 MB." }, { status: 413 });
        if (!validDataset(data)) return Response.json({ error: "A estrutura da matriz não passou na validação." }, { status: 400 });
        const stored = await readStored(DATA_KEY, request);
        const previousData = stored ? JSON.parse(stored) : bundledData;
        const latestCurrent = Math.max(...Object.keys(previousData.matriz).map(Number));
        const incomingYears = Object.keys(data.matriz).map(Number);
        const latestIncoming = Math.max(...incomingYears);
        if (!incomingYears.includes(latestCurrent) || latestIncoming !== latestCurrent + 1) {
          return Response.json({ error: `A nova base precisa avançar de ${latestCurrent} para ${latestCurrent + 1}.` }, { status: 400 });
        }
        const missingMatrixYears = Object.keys(previousData.matriz).filter((year) => !Object.hasOwn(data.matriz, year));
        if (missingMatrixYears.length) {
          return Response.json({ error: `A nova base não pode remover anos já publicados (${missingMatrixYears.join(", ")}).` }, { status: 400 });
        }
        if (!data.eletrica.years.includes(latestIncoming)) {
          return Response.json({ error: `A série elétrica não contém o ano ${latestIncoming}.` }, { status: 400 });
        }
        if (!previousData.eletrica.years.includes(latestCurrent)) {
          return Response.json({ error: `A série elétrica da base atual não contém o ano ${latestCurrent}.` }, { status: 400 });
        }
        const expectedElectricYears = [...previousData.eletrica.years, latestIncoming].sort((a: number, b: number) => a - b);
        if (data.eletrica.years.length !== expectedElectricYears.length || data.eletrica.years.some((year: number, index: number) => year !== expectedElectricYears[index])) {
          return Response.json({ error: "A série elétrica deve manter todos os anos já publicados e acrescentar somente o novo ano." }, { status: 400 });
        }
        try {
          const defaultActiveYears = Object.keys(data.matriz).sort((a, b) => Number(a) - Number(b)).slice(-5);
          await writeStored(DATA_KEY, JSON.stringify({ ...data, activeYears: data.activeYears ?? defaultActiveYears }), request);
        } catch {
          return Response.json({ error: "O armazenamento compartilhado não está configurado no servidor." }, { status: 503 });
        }
        return Response.json({ ok: true, years: Object.keys(data.matriz).sort() }, { headers: { "cache-control": "no-store" } });
      },
      PATCH: async ({ request }) => {
        if (!sameOrigin(request)) return Response.json({ error: "Origem da requisição inválida." }, { status: 403 });
        if (!(await isAdmin(request))) return Response.json({ error: "Acesso administrativo necessário." }, { status: 401 });
        let body: { activeYears?: unknown };
        try { body = await request.json(); } catch { return Response.json({ error: "A lista de anos é inválida." }, { status: 400 }); }
        const saved = await readStored(DATA_KEY, request);
        const data = (saved ? JSON.parse(saved) : bundledData) as {
          matriz: Record<string, { cols: string[]; rows: [string, number[]][] }>;
          eletrica: { years: number[]; rows: [string, number[]][] };
          activeYears?: string[];
        };
        const available = Object.keys(data.matriz);
        const activeYears = body.activeYears;
        if (!Array.isArray(activeYears) || activeYears.length < 2 || activeYears.length > 5 || new Set(activeYears).size !== activeYears.length || activeYears.some((year) => typeof year !== "string" || !available.includes(year))) {
          return Response.json({ error: "Ative entre dois e cinco anos disponíveis." }, { status: 400 });
        }
        try {
          await writeStored(DATA_KEY, JSON.stringify({ ...data, activeYears }), request);
        } catch {
          return Response.json({ error: "O armazenamento compartilhado não está configurado no servidor." }, { status: 503 });
        }
        return Response.json({ ok: true, activeYears }, { headers: { "cache-control": "no-store" } });
      },
      DELETE: async ({ request }) => {
        if (!sameOrigin(request)) return Response.json({ error: "Origem da requisição inválida." }, { status: 403 });
        if (!(await isAdmin(request))) return Response.json({ error: "Acesso administrativo necessário." }, { status: 401 });
        let body: { year?: unknown };
        try { body = await request.json(); } catch { return Response.json({ error: "O ano informado é inválido." }, { status: 400 }); }
        const year = body.year;
        if (typeof year !== "string" || !/^20\d{2}$/.test(year)) {
          return Response.json({ error: "Selecione um ano válido para excluir." }, { status: 400 });
        }
        if (Object.hasOwn(bundledData.matriz, year)) {
          return Response.json({ error: "Os anos originais da aplicação não podem ser excluídos." }, { status: 400 });
        }
        const saved = await readStored(DATA_KEY, request);
        const data = (saved ? JSON.parse(saved) : bundledData) as {
          matriz: Record<string, { cols: string[]; rows: [string, number[]][] }>;
          eletrica: { years: number[]; rows: [string, number[]][] };
          activeYears?: string[];
        };
        const available = Object.keys(data.matriz);
        if (!available.includes(year)) return Response.json({ error: `O ano ${year} não está cadastrado.` }, { status: 404 });
        if (available.length <= 2) return Response.json({ error: "Mantenha pelo menos dois anos cadastrados para os comparativos." }, { status: 400 });

        const matriz = { ...data.matriz };
        delete matriz[year];
        const electricIndex = data.eletrica.years.indexOf(Number(year));
        const eletrica = electricIndex < 0
          ? data.eletrica
          : {
              years: data.eletrica.years.filter((_, index) => index !== electricIndex),
              rows: data.eletrica.rows.map(([label, values]) => [label, values.filter((_, index) => index !== electricIndex)] as [string, number[]]),
            };
        const remainingYears = Object.keys(matriz).sort((a, b) => Number(a) - Number(b));
        const savedActiveYears = (data.activeYears ?? remainingYears.slice(-5)).filter((activeYear) => activeYear !== year && remainingYears.includes(activeYear));
        const activeYears = savedActiveYears.length >= 2 ? savedActiveYears : remainingYears.slice(-Math.min(5, Math.max(2, savedActiveYears.length)));
        const updatedData = { matriz, eletrica, activeYears };
        try {
          await writeStored(DATA_KEY, JSON.stringify(updatedData), request);
        } catch {
          return Response.json({ error: "O armazenamento compartilhado não está configurado no servidor." }, { status: 503 });
        }
        return Response.json({ ok: true, data: updatedData }, { headers: { "cache-control": "no-store" } });
      },
    },
  },
});
