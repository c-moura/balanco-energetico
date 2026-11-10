import { createFileRoute } from "@tanstack/react-router";
import { ChartCard, CompareBars, ShareDonut } from "@/components/bepb/charts";
import { SourceSankeyCard } from "@/components/bepb/SourceSankeyCard";
import { PageHeader, useYear } from "@/components/bepb/year";
import { PRIMARY, compare, v } from "@/lib/bepb";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/fontes-primarias")({
  head: () => pageHead("Fontes Primárias", "Produção, oferta interna e consumo das fontes primárias de energia na Paraíba."),
  component: Page,
});

function Page() {
  const { year } = useYear();
  return (
    <>
      <PageHeader eyebrow="Oferta e Demanda de Energia" title="Fontes Primárias" text="Hidráulica, solar, eólica, lenha, caldo, melaço, bagaço, gás natural e biogás." yearToggle />
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard code="C2_01b" title="Fontes primárias na oferta interna bruta" subtitle="Linha OFERTA INTERNA BRUTA, 10³ tep">
          <CompareBars data={compare(PRIMARY, (y, c) => v(y, "OFERTA INTERNA BRUTA", c))} />
        </ChartCard>
        <ChartCard code="C2_01a" title="Estrutura de consumo das fontes primárias" subtitle="Linha CONSUMO FINAL ENERGÉTICO, 10³ tep">
          <CompareBars data={compare(PRIMARY, (y, c) => v(y, "CONSUMO FINAL ENERGÉTICO", c))} />
        </ChartCard>
        <ChartCard code="C1_02" title="Produção de energia primária" subtitle="Linha PRODUÇÃO, 10³ tep">
          <CompareBars data={compare(PRIMARY, (y, c) => v(y, "PRODUÇÃO", c))} />
        </ChartCard>
        <ChartCard title={`Participação na produção primária — ${year}`} subtitle="% da produção total">
          <ShareDonut unit="10³ tep" data={PRIMARY.map((s) => ({ name: s, value: v(year, "PRODUÇÃO", s) })).filter((d) => d.value > 0.05)} />
        </ChartCard>
        <ChartCard code="C1_015" title="Consumo de gás natural por setor" subtitle="Coluna Gás Natural, 10³ tep" className="lg:col-span-2">
          <CompareBars
            data={compare(
              ["SETOR ENERGÉTICO", "RESIDENCIAL", "COMERCIAL", "PÚBLICO", "TRANSPORTES - TOTAL", "INDUSTRIAL TOTAL", "ALIMENTOS E BEBIDAS", "CERÂMICA", "PAPEL E CELULOSE", "OUTRAS INDÚSTRIAS", "NÃO FERROSOS E OUT. METALURG."],
              (y, c) => v(y, c, "Gás Natural"),
            )}
          />
        </ChartCard>
      </div>
      <div className="mt-6">
        <SourceSankeyCard sources={PRIMARY} />
      </div>
    </>
  );
}
