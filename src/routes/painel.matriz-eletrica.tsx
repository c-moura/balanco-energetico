import { createFileRoute } from "@tanstack/react-router";
import { ChartCard, CompareBars, Kpi, ShareDonut, StackedShare, VariationBars } from "@/components/bepb/charts";
import { Sankey } from "@/components/bepb/Sankey";
import { PageHeader, useYear } from "@/components/bepb/year";
import { SECTORS, getYears, getComparisonYears, elAt, fmt, label, pct, v } from "@/lib/bepb";
import { EL_GEN, EL_SECTORS, electricityFlows } from "@/lib/flows";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/matriz-eletrica")({
  head: () => pageHead("Matriz Elétrica PB", "Geração, oferta, intercâmbio e consumo setorial de eletricidade na Paraíba."),
  component: Page,
});

function Page() {
  const { year } = useYear();
  const y = Number(year);
  const [previousYearLabel, currentYearLabel] = getComparisonYears();
  const previousYear = Number(previousYearLabel);
  const currentYear = Number(currentYearLabel);
  const offer = (yy: number) => [
    ...EL_GEN.map(([row, name]) => ({ c: name, val: elAt(row, yy) })),
    { c: "Intercâmbio líquido", val: elAt("IMPORTAÇÃO", yy) + elAt("EXPORTAÇÃO", yy) },
  ];
  const offerData = offer(currentYear)
    .map((d, i) => ({ name: d.c, [previousYearLabel]: offer(previousYear)[i]?.val ?? 0, [currentYearLabel]: d.val }))
    .filter((d) => Number(d[previousYearLabel]) !== 0 || Number(d[currentYearLabel]) !== 0);
  const variation = EL_SECTORS.filter((s) => elAt(s, previousYear) > 0).map((s) => ({ name: label(s), value: pct(elAt(s, currentYear), elAt(s, previousYear)) }));
  const elecShare = getYears().map((yy) => {
    const r: Record<string, string | number> = { name: yy };
    for (const s of SECTORS) r[label(s)] = v(yy, s, "Energia Elétrica");
    return r;
  });
  const keys = SECTORS.map(label).filter((k) => elecShare.some((r) => Number(r[k]) > 0));
  const cf = elAt("CONSUMO FINAL", y);
  const gen = elAt("TOTAL TRANSFORMAÇÃO", y);

  return (
    <>
      <PageHeader eyebrow="Dados Consolidados" title="Matriz Elétrica PB" text="Fonte: aba mat_eletricidade_pb_expandida (GWh) e coluna Energia Elétrica da Matriz Consolidada." yearToggle />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label={`Geração total ${year}`} value={fmt(gen)} unit="GWh" delta={pct(gen, elAt("TOTAL TRANSFORMAÇÃO", previousYear))} />
        <Kpi label={`Consumo final ${year}`} value={fmt(cf)} unit="GWh" delta={pct(cf, elAt("CONSUMO FINAL", previousYear))} />
        <Kpi label={`Eólica ${year}`} value={fmt(elAt("EÓLICA", y))} unit="GWh" delta={pct(elAt("EÓLICA", y), elAt("EÓLICA", previousYear))} />
        <Kpi label={`Solar ${year}`} value={fmt(elAt("SOLAR", y))} unit="GWh" delta={pct(elAt("SOLAR", y), elAt("SOLAR", previousYear))} />
      </div>
      <div className="mt-6">
        <ChartCard code="C1_13d" title={`Fluxo de eletricidade — ${year}`} subtitle="Geração renovável / não renovável + importação → exportação, perdas e consumo setorial (GWh)">
          <Sankey flows={electricityFlows(y)} unit="GWh" height={460} />
        </ChartCard>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard code="C1_01b" title="Oferta interna de eletricidade por fonte" subtitle="Geração por fonte + intercâmbio líquido (importação + exportação), GWh">
          <CompareBars data={offerData} unit="GWh" />
        </ChartCard>
        <ChartCard code="C1_011" title="Variação do consumo setorial de eletricidade" subtitle={`(${currentYear} / ${previousYear} − 1) × 100`}>
          <VariationBars data={variation} />
        </ChartCard>
        <ChartCard code="C1_013" title={`Participação setorial no consumo de eletricidade — ${year}`} subtitle="Setor / soma dos setores × 100 (GWh)">
          <ShareDonut unit="GWh" data={EL_SECTORS.map((s) => ({ name: label(s), value: elAt(s, y) })).filter((d) => d.value > 0)} />
        </ChartCard>
        <ChartCard code="C1_10" title="Composição setorial do consumo de eletricidade" subtitle="Coluna Energia Elétrica da Matriz Consolidada, % do ano">
          <StackedShare data={elecShare} keys={keys} />
        </ChartCard>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">C1_012 (crescimento por subsetor industrial) não é exibido: a matriz aberta traz apenas o total industrial de eletricidade, com os subsetores zerados.</p>
    </>
  );
}
