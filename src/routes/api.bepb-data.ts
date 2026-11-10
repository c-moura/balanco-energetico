import { createFileRoute } from "@tanstack/react-router";
import bundledData from "@/data/bepb.json";
import { isAdmin, readStored, sameOrigin, writeStored } from "@/lib/server/bepb-storage";

const DATA_KEY = "bepb:dataset:v1";

function validDataset(value: unknown): value is { matriz: Record<string, { cols: string[]; rows: [string, number[]][] }>; eletrica: { years: number[]; rows: [string, number[]][] } } {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, any>;
  if (!data.matriz || typeof data.matriz !== "object" || !data.eletrica || typeof data.eletrica !== "object") return false;
  const years = Object.keys(data.matriz);
  if (!years.length || years.some((year) => !/^20\d{2}$/.test(year))) return false;
  if (years.some((year) => {
    const matrix = data.matriz[year];
    return !Array.isArray(matrix?.cols) || matrix.cols.length !== 21 || !Array.isArray(matrix?.rows) || matrix.rows.length < 40 || matrix.rows.some((row: unknown) => !Array.isArray(row) || typeof row[0] !== "string" || !Array.isArray(row[1]) || row[1].length !== 21 || row[1].some((x: unknown) => typeof x !== "number" || !Number.isFinite(x)));
  })) return false;
  const electric = data.eletrica;
  return Array.isArray(electric.years) && electric.years.length > 0 && electric.years.every(Number.isInteger) && Array.isArray(electric.rows) && electric.rows.length >= 30 && electric.rows.every((row: unknown) => Array.isArray(row) && typeof row[0] === "string" && Array.isArray(row[1]) && row[1].length === electric.years.length && row[1].every((x: unknown) => typeof x === "number" && Number.isFinite(x)));
}

export const Route = createFileRoute("/api/bepb-data")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const saved = await readStored(DATA_KEY, request);
        if (saved) return Response.json(JSON.parse(saved), { headers: { "cache-control": "no-store" } });
        return Response.json(bundledData, { headers: { "cache-control": "no-store" } });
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
        try {
          await writeStored(DATA_KEY, JSON.stringify(data), request);
        } catch {
          return Response.json({ error: "O armazenamento compartilhado BEPB_DATA não está configurado no servidor." }, { status: 503 });
        }
        return Response.json({ ok: true, years: Object.keys(data.matriz).sort() }, { headers: { "cache-control": "no-store" } });
      },
    },
  },
});
