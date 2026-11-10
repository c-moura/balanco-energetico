import { matrixCols, fmt, matrixRows, type Year } from "@/lib/bepb";

export function MatrixTable({ year }: { year: Year }) {
  const cols = matrixCols(year);
  const bold = new Set(["PRODUÇÃO", "OFERTA TOTAL", "OFERTA INTERNA BRUTA", "TOTAL TRANSFORMAÇÃO", "CONSUMO FINAL", "CONSUMO FINAL ENERGÉTICO", "TRANSPORTES - TOTAL", "INDUSTRIAL TOTAL"]);
  const totals = new Set(["Energia Primária Total", "Energia Secundária Total", "Energia Total"]);
  return (
    <div className="max-h-[640px] overflow-auto rounded border">
      <table className="w-full border-collapse text-[11px]">
        <thead className="sticky top-0 z-10 bg-primary text-primary-foreground">
          <tr>
            <th className="sticky left-0 bg-primary px-2 py-2 text-left">Fluxo energético</th>
            {cols.map((c) => (
              <th key={c} className="min-w-[72px] px-2 py-2 text-right font-semibold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrixRows(year).map(([l, vals]) => (
            <tr key={l} className={`border-t ${bold.has(l) ? "bg-secondary font-semibold" : "odd:bg-muted/40"}`}>
              <td className="sticky left-0 whitespace-nowrap bg-inherit px-2 py-1">{l}</td>
              {vals.map((x, i) => (
                <td key={i} className={`px-2 py-1 text-right tabular-nums ${totals.has(cols[i] ?? "") ? "font-semibold text-primary" : ""} ${x < 0 ? "text-negative" : ""}`}>
                {Math.abs(x) < 0.0005 ? "–" : fmt(x)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
