import { useState } from "react";
import { ChartCard } from "./charts";
import { Sankey } from "./Sankey";
import { useYear } from "./year";
import { sourceFlows } from "@/lib/flows";

export function SourceSankeyCard({ sources }: { sources: string[] }) {
  const { year } = useYear();
  const [src, setSrc] = useState<string>(sources[0] ?? "");
  return (
    <ChartCard code="C2_xx Sankey" title={`Fluxo do energético: ${src} — ${year}`} subtitle="Oferta bruta distribuída para transformação, perdas e consumo final (10³ tep, Matriz Consolidada)">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {sources.map((s) => (
          <button
            key={s}
            onClick={() => setSrc(s)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${s === src ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}
          >
            {s}
          </button>
        ))}
      </div>
      <Sankey flows={sourceFlows(year, src)} height={440} />
    </ChartCard>
  );
}
