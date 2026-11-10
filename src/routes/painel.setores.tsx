import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChartCard, CompareBars, StackedShare } from "@/components/bepb/charts";
import { PageHeader } from "@/components/bepb/year";
import { ALL_SOURCES, BIOMASS, SECTORS, SECTOR_DETAIL, getYears, getComparisonYears, compare, fmt, label, pct, v } from "@/lib/bepb";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/setores")({
  head: () => pageHead("Setores da Economia", "Estrutura do consumo de energia por setor e subsetor da economia paraibana."),
  component: Page,
});

const T = "Energia Total";

function Page() {
  const [sector, setSector] = useState("RESIDENCIAL");
  const bio = getYears().map((y) => {
    const r: Record<string, string | number> = { name: y };
    for (const s of SECTORS) r[label(s)] = BIOMASS.reduce((a, c) => a + v(y, s, c), 0);
    return r;
  });
  const bioKeys = SECTORS.map(label).filter((k) => bio.some((r) => Number(r[k]) > 0));
  const [previousYear, currentYear] = getComparisonYears();
  const t24 = v(previousYear, sector, T);
  const t25 = v(currentYear, sector, T);

  return (
    <>
      <PageHeader eyebrow="Consumo de Energia Setorial" title="Setores da Economia" text={`Para cada setor, leitura direta da célula [setor × fonte] da Matriz Consolidada, ${previousYear} × ${currentYear}. Fontes com valor zero são omitidas.`} />
      <ChartCard code="C3_xx" title={`Estrutura de consumo — ${label(sector)}`} subtitle={`Total: ${fmt(t24)} (${previousYear}) → ${fmt(t25)} 10³ tep (${currentYear}) · ${pct(t25, t24) >= 0 ? "+" : ""}${fmt(pct(t25, t24))}%`}>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {SECTOR_DETAIL.map((s) => (
            <button
              key={s}
              onClick={() => setSector(s)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${s === sector ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}
            >
              {label(s)}
            </button>
          ))}
        </div>
        <CompareBars data={compare(ALL_SOURCES, (y, c) => v(y, sector, c))} />
      </ChartCard>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard code="C1_05" title="Consumo final por setor" subtitle="Energia Total, 10³ tep">
          <CompareBars data={compare(SECTORS, (y, c) => v(y, c, T), label)} />
        </ChartCard>
        <ChartCard code="C1_04" title="Consumo final por fonte" subtitle="Linha CONSUMO FINAL, 10³ tep">
          <CompareBars data={compare(ALL_SOURCES, (y, c) => v(y, "CONSUMO FINAL", c))} />
        </ChartCard>
        <ChartCard code="C1_06" title="Consumo final energético por fonte" subtitle="Linha CONSUMO FINAL ENERGÉTICO, 10³ tep">
          <CompareBars data={compare(ALL_SOURCES, (y, c) => v(y, "CONSUMO FINAL ENERGÉTICO", c))} />
        </ChartCard>
        <div className="grid gap-6">
          <ChartCard code="C1_07" title="Consumo final não energético por fonte" subtitle="Linha CONSUMO FINAL NÃO ENERGÉTICO, 10³ tep">
            <CompareBars data={compare(ALL_SOURCES, (y, c) => v(y, "CONSUMO FINAL NÃO ENERGÉTICO", c))} />
          </ChartCard>
          <ChartCard code="C1_12" title="Composição setorial do consumo de biomassa" subtitle="Lenha + Bagaço + Carvão Vegetal + Biogás, % do ano">
            <StackedShare data={bio} keys={bioKeys} />
          </ChartCard>
        </div>
      </div>
    </>
  );
}
