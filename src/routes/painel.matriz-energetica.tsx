import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChartCard, CompareBars, Kpi } from "@/components/bepb/charts";
import { Sankey } from "@/components/bepb/Sankey";
import { PageHeader, useYear } from "@/components/bepb/year";
import { MatrixTable } from "@/components/bepb/MatrixTable";
import { ALL_SOURCES, getComparisonYears, compare, fmt, v, type Year } from "@/lib/bepb";
import { centerFlows, generalFlows } from "@/lib/flows";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/matriz-energetica")({
  head: () => pageHead("Matriz Energética PB", "Matriz Consolidada da Paraíba, comércio externo de energia e centros de transformação."),
  component: Page,
});

const T = "Energia Total";
const CENTERS: [string, string[], string][] = [
  ["C5_B03", ["CENTRAIS. ELET. SERV. PÚBLICO", "CENTRAIS ELET. AUTOPRODUTORAS"], "Centrais elétricas (total)"],
  ["C5_B04", ["CENTRAIS. ELET. SERV. PÚBLICO"], "Centrais de serviço público"],
  ["C5_B05", ["CENTRAIS ELET. AUTOPRODUTORAS"], "Centrais autoprodutoras"],
  ["C5_07", ["DESTILARIAS"], "Destilarias"],
  ["C5_10", ["CARVOARIAS"], "Carvoarias"],
];

function dependency(y: Year) {
  const dep = v(y, "IMPORTAÇÃO", T) + v(y, "EXPORTAÇÃO", T) + v(y, "VARIAÇÃO DE ESTOQUES", T);
  const dem = v(y, "PRODUÇÃO", "Energia Primária Total") + dep;
  return { dep, dem, pct: (dep / dem) * 100 };
}

function Page() {
  const { year } = useYear();
  const [ci, setCi] = useState(0);
  const [previousYear, currentYear] = getComparisonYears();
  const d24 = dependency(previousYear);
  const d25 = dependency(currentYear);
  const [code, rows, name] = CENTERS[ci] ?? CENTERS[0]!;
  return (
    <>
      <PageHeader eyebrow="Dados Consolidados" title="Matriz Energética PB" text="Matriz Consolidada (10³ tep), comércio externo e centros de transformação." yearToggle />

      <div className="grid gap-4 md:grid-cols-3">
        <Kpi label={`Dependência externa ${currentYear} (C4_01)`} value={`${fmt(d25.pct)}%`} unit="da demanda" delta={(d25.pct / d24.pct - 1) * 100} />
        <Kpi label={`Dependência externa líquida ${currentYear}`} value={fmt(d25.dep)} unit="10³ tep" />
        <Kpi label={`Demanda total ${currentYear}`} value={fmt(d25.dem)} unit="10³ tep" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard code="C4_03" title="Importações de energia" subtitle="Linha IMPORTAÇÃO, 10³ tep">
          <CompareBars data={compare(ALL_SOURCES, (y, c) => v(y, "IMPORTAÇÃO", c))} />
        </ChartCard>
        <ChartCard code="C4_04" title="Exportações de energia" subtitle="Linha EXPORTAÇÃO em módulo, 10³ tep">
          <CompareBars data={compare(ALL_SOURCES, (y, c) => -v(y, "EXPORTAÇÃO", c))} />
        </ChartCard>
        <ChartCard code="C1_03" title="Oferta interna de energia por fonte" subtitle="Linha OFERTA INTERNA BRUTA, 10³ tep" className="lg:col-span-2">
          <CompareBars data={compare(ALL_SOURCES, (y, c) => v(y, "OFERTA INTERNA BRUTA", c))} />
        </ChartCard>
      </div>

      <div className="mt-6">
        <ChartCard code={code} title={`Centro de transformação: ${name} — ${year}`} subtitle="Negativos = entradas; positivos = produtos; diferença = perdas de transformação (10³ tep)">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {CENTERS.map(([, , n], i) => (
              <button key={n} onClick={() => setCi(i)} className={`rounded-full border px-3 py-1 text-xs font-medium ${i === ci ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}>
                {n}
              </button>
            ))}
          </div>
          <Sankey flows={centerFlows(year, rows, name)} height={380} />
        </ChartCard>
      </div>

      <div className="mt-6">
        <ChartCard code="C1_13c" title={`Fluxo energético — ${year}`}>
          <Sankey flows={generalFlows(year)} />
        </ChartCard>
      </div>

      <div className="mt-6">
        <ChartCard title={`Matriz Consolidada ${year}`} subtitle="Valores em 10³ tep — leitura direta da planilha">
          <MatrixTable year={year} />
        </ChartCard>
      </div>
    </>
  );
}

