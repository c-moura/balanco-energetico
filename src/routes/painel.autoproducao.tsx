import { createFileRoute } from "@tanstack/react-router";
import { ChartCard, CompareBars, Kpi, TimeSeries } from "@/components/bepb/charts";
import { Sankey } from "@/components/bepb/Sankey";
import { PageHeader, useYear } from "@/components/bepb/year";
import { elAt, elSeries, fmt, getComparisonYears, pct } from "@/lib/bepb";
import { centerFlows } from "@/lib/flows";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/autoproducao")({
  head: () => pageHead("Autoprodução de Eletricidade", "Centrais elétricas autoprodutoras da Paraíba: bagaço de cana, solar e MMGD."),
  component: Page,
});

const PLANTS = ["UTE Usina Monte Alegre", "UTE Agro Industrial Tabu", "UFV PB 1 - Ferreira Costa", "UFV Polpa Ideal I", "UFV Polpa Ideal II", "EDR LivMall", "UFV ITATEX"];

function Page() {
  const { year } = useYear();
  const [previousYearLabel, currentYearLabel] = getComparisonYears();
  const previousYear = Number(previousYearLabel);
  const currentYear = Number(currentYearLabel);
  const ape = elAt("CENT. ELET. AUTOPRODUTORAS", currentYear);
  return (
    <>
      <PageHeader eyebrow="Dados Consolidados" title="Autoprodução de Eletricidade" text="Centrais autoprodutoras = MMGD (total) + autoprodução centralizada (bagaço de cana + solar)." yearToggle />
      <div className="grid gap-4 md:grid-cols-3">
        <Kpi label={`Autoprodutoras ${currentYear}`} value={fmt(ape)} unit="GWh" delta={pct(ape, elAt("CENT. ELET. AUTOPRODUTORAS", previousYear))} />
        <Kpi label={`Centralizada a bagaço ${currentYear}`} value={fmt(elAt("Autoprodução centralizada a bagaço", currentYear))} unit="GWh" />
        <Kpi label={`Centralizada solar ${currentYear}`} value={fmt(elAt("Autoprodução centralizada solar", currentYear))} unit="GWh" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard code="C5_G03" title="Centrais elétricas autoprodutoras" subtitle={`2011–${currentYear}, GWh`}>
          <TimeSeries
            data={elSeries([
              ["CENT. ELET. AUTOPRODUTORAS", "Autoprodutoras (total)"],
              ["MMGD (Total)", "MMGD"],
              ["AUTOPRODUÇÃO CENTRALIZADA", "Centralizada"],
            ])}
            keys={["Autoprodutoras (total)", "MMGD", "Centralizada"]}
          />
        </ChartCard>
        <ChartCard title="Geração por usina autoprodutora" subtitle={`GWh, ${previousYearLabel} × ${currentYearLabel}`}>
          <CompareBars unit="GWh" data={PLANTS.map((p) => ({ name: p.replace(/ \(.*\)/, ""), [previousYearLabel]: elAt(p, previousYear), [currentYearLabel]: elAt(p, currentYear) })).filter((d) => Number(d[previousYearLabel]) > 0 || Number(d[currentYearLabel]) > 0)} />
        </ChartCard>
      </div>
      <div className="mt-6">
        <ChartCard code="C5_B05" title={`Centrais autoprodutoras — balanço de transformação ${year}`} subtitle="Matriz Consolidada, 10³ tep">
          <Sankey flows={centerFlows(year, ["CENTRAIS ELET. AUTOPRODUTORAS"], "Centrais autoprodutoras")} height={340} />
        </ChartCard>
      </div>
    </>
  );
}
