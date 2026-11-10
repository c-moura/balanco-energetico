import { createFileRoute } from "@tanstack/react-router";
import { ChartCard, CompareBars, Kpi, ShareDonut } from "@/components/bepb/charts";
import { Sankey } from "@/components/bepb/Sankey";
import { PageHeader, useYear } from "@/components/bepb/year";
import { ALL_SOURCES, PRIMARY, RENEWABLE, SECTORS, getComparisonYears, compare, fmt, label, pct, v } from "@/lib/bepb";
import { generalFlows } from "@/lib/flows";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/panorama")({
  head: () => pageHead("Panorama Energético", "Visão geral da produção, oferta e consumo de energia da Paraíba."),
  component: Page,
});

const T = "Energia Total";

function Page() {
  const { year } = useYear();
  const [previousYear, currentYear] = getComparisonYears();
  const k = (row: string) => [v(currentYear, row, T), pct(v(currentYear, row, T), v(previousYear, row, T))] as const;
  const [prod, dProd] = k("PRODUÇÃO");
  const [oib, dOib] = k("OFERTA INTERNA BRUTA");
  const [cf, dCf] = k("CONSUMO FINAL");
  const [imp, dImp] = k("IMPORTAÇÃO");
  const renov = ALL_SOURCES.filter((s) => RENEWABLE.has(s)).reduce((a, s) => a + v(year, "OFERTA INTERNA BRUTA", s), 0);
  const oibY = v(year, "OFERTA INTERNA BRUTA", T);

  return (
    <>
      <PageHeader eyebrow="Panorama" title="Panorama Energético" text="Principais agregados do balanço energético da Paraíba. Valores em 10³ tep, lidos da Matriz Consolidada." yearToggle />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label={`Produção de energia primária ${currentYear}`} value={fmt(prod)} unit="10³ tep" delta={dProd} />
        <Kpi label={`Oferta interna bruta ${currentYear}`} value={fmt(oib)} unit="10³ tep" delta={dOib} />
        <Kpi label={`Consumo final ${currentYear}`} value={fmt(cf)} unit="10³ tep" delta={dCf} />
        <Kpi label={`Importações ${currentYear}`} value={fmt(imp)} unit="10³ tep" delta={dImp} />
      </div>
      <div className="mt-6 grid gap-6">
        <ChartCard code="C1_13c" title={`Fluxo energético da Paraíba — ${year}`} subtitle="Produção e importação → oferta → consumo final por setor (10³ tep)">
          <Sankey flows={generalFlows(year)} />
        </ChartCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard code="C1_02" title="Produção de energia primária" subtitle="Linha PRODUÇÃO, 10³ tep">
            <CompareBars data={compare(PRIMARY, (y, c) => v(y, "PRODUÇÃO", c))} />
          </ChartCard>
          <ChartCard code="C1_05" title="Consumo final por setor" subtitle="Coluna Energia Total, 10³ tep">
            <CompareBars data={compare(SECTORS, (y, c) => v(y, c, T), label)} />
          </ChartCard>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title={`Renováveis na oferta interna — ${year}`} subtitle="Participação das fontes renováveis na OIB">
            <ShareDonut unit="10³ tep" data={[{ name: "Renováveis", value: renov }, { name: "Não renováveis", value: Math.max(0, oibY - renov) }]} />
          </ChartCard>
          <ChartCard title={`Consumo final por setor — ${year}`} subtitle="Participação (%)">
            <ShareDonut unit="10³ tep" data={SECTORS.map((s) => ({ name: label(s), value: v(year, s, T) }))} />
          </ChartCard>
        </div>
      </div>
    </>
  );
}
