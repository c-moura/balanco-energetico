import { createFileRoute } from "@tanstack/react-router";
import { ChartCard, Kpi, TimeSeries } from "@/components/bepb/charts";
import { PageHeader } from "@/components/bepb/year";
import { elAt, elSeries, electricYears, getComparisonYears, fmt, pct } from "@/lib/bepb";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/geracao-distribuida")({
  head: () => pageHead("Geração Distribuída", "Evolução da micro e minigeração distribuída (MMGD) de eletricidade na Paraíba."),
  component: Page,
});

function Page() {
  const [previousYearLabel, currentYearLabel] = getComparisonYears();
  const previousYear = Number(previousYearLabel);
  const currentYear = Number(currentYearLabel);
  const t = elAt("MMGD (Total)", currentYear);
  const fv = elAt("Fotovoltaica", currentYear);
  return (
    <>
      <PageHeader eyebrow="Destaques" title="Geração Distribuída" text="Micro e minigeração distribuída — série oficial da planilha (não recalculada), GWh." />
      <div className="grid gap-4 md:grid-cols-3">
        <Kpi label={`MMGD total ${currentYear}`} value={fmt(t)} unit="GWh" delta={pct(t, elAt("MMGD (Total)", previousYear))} />
        <Kpi label={`MMGD fotovoltaica ${currentYear}`} value={fmt(fv)} unit="GWh" delta={pct(fv, elAt("Fotovoltaica", previousYear))} />
        <Kpi label="Participação fotovoltaica" value={`${fmt((fv / t) * 100)}%`} unit="do total" />
      </div>
      <div className="mt-6">
        <ChartCard code="C5_05b" title="Micro e minigeração distribuída" subtitle={`MMGD (Total), Fotovoltaica e Térmica, ${electricYears()[0]}–${electricYears().at(-1)}`}>
          <TimeSeries
            height={380}
            data={elSeries([
              ["MMGD (Total)", "MMGD (Total)"],
              ["Fotovoltaica", "Fotovoltaica"],
              ["Térmica --", "Térmica"],
            ])}
            keys={["MMGD (Total)", "Fotovoltaica", "Térmica"]}
          />
        </ChartCard>
      </div>
    </>
  );
}
