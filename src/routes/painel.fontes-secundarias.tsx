import { createFileRoute } from "@tanstack/react-router";
import { ChartCard, CompareBars, StackedShare } from "@/components/bepb/charts";
import { SourceSankeyCard } from "@/components/bepb/SourceSankeyCard";
import { PageHeader } from "@/components/bepb/year";
import { PETRO, SECONDARY, SECTORS, getYears, compare, label, v } from "@/lib/bepb";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/fontes-secundarias")({
  head: () => pageHead("Fontes Secundárias", "Consumo de derivados de petróleo, etanol, eletricidade e carvão vegetal na Paraíba."),
  component: Page,
});

function Page() {
  const petroBySector = getYears().map((y) => {
    const row: Record<string, string | number> = { name: y };
    for (const s of SECTORS) row[label(s)] = PETRO.reduce((a, c) => a + v(y, s, c), 0);
    return row;
  });
  const petroKeys = SECTORS.map(label).filter((k) => petroBySector.some((r) => Number(r[k]) > 0));
  return (
    <>
      <PageHeader eyebrow="Oferta e Demanda de Energia" title="Fontes Secundárias" text="Etanol, eletricidade, derivados de petróleo e carvão vegetal." yearToggle />
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard code="C2_17" title="Fontes secundárias no consumo final" subtitle="Linha CONSUMO FINAL ENERGÉTICO, 10³ tep">
          <CompareBars data={compare(SECONDARY, (y, c) => v(y, "CONSUMO FINAL ENERGÉTICO", c))} />
        </ChartCard>
        <ChartCard code="C2_18" title="Derivados de petróleo e gás natural" subtitle="Consumo final energético por fonte, 10³ tep">
          <CompareBars data={compare(["Gás Natural", ...PETRO], (y, c) => v(y, "CONSUMO FINAL ENERGÉTICO", c))} />
        </ChartCard>
        <ChartCard code="C2_32" title="Álcool etílico total" subtitle="Linha CONSUMO FINAL: anidro e hidratado, 10³ tep">
          <CompareBars data={compare(["Etanol Anidro", "Etanol Hidratado"], (y, c) => v(y, "CONSUMO FINAL", c))} />
        </ChartCard>
        <ChartCard code="C1_09" title="Composição setorial dos derivados de petróleo" subtitle="Diesel + Gasolina + GLP + Óleo Combustível + QAV, % do ano">
          <StackedShare data={petroBySector} keys={petroKeys} />
        </ChartCard>
      </div>
      <div className="mt-6">
        <SourceSankeyCard sources={SECONDARY} />
      </div>
    </>
  );
}
