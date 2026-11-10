import { createFileRoute } from "@tanstack/react-router";
import { ChartCard, CompareBars, ShareDonut } from "@/components/bepb/charts";
import { PageHeader, useYear } from "@/components/bepb/year";
import { elAt, getComparisonYears } from "@/lib/bepb";
import { EL_GEN } from "@/lib/flows";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/capacidade-instalada")({
  head: () => pageHead("Capacidade Instalada", "Parque gerador de eletricidade da Paraíba por fonte e por usina identificada."),
  component: Page,
});

const PLANTS: [string, number][] = [
  ["UTE Usina Monte Alegre", 19.2],
  ["UTE Agro Industrial Tabu", 12.2],
];

function Page() {
  const { year } = useYear();
  const y = Number(year);
  const [previousYearLabel, currentYearLabel] = getComparisonYears();
  const previousYear = Number(previousYearLabel);
  const currentYear = Number(currentYearLabel);
  return (
    <>
      <PageHeader eyebrow="Dados Consolidados" title="Capacidade Instalada" text="A matriz aberta não traz uma tabela de potência instalada; abaixo, a geração efetiva por fonte e as potências citadas nas usinas identificadas." yearToggle />
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title={`Mix de geração elétrica — ${year}`} subtitle="Participação de cada fonte na geração (GWh)">
          <ShareDonut unit="GWh" data={EL_GEN.map(([r, n]) => ({ name: n, value: elAt(r, y) })).filter((d) => d.value > 0.5)} />
        </ChartCard>
        <ChartCard title="Geração por fonte" subtitle={`GWh, ${previousYearLabel} × ${currentYearLabel}`}>
          <CompareBars unit="GWh" data={EL_GEN.map(([r, n]) => ({ name: n, [previousYearLabel]: elAt(r, previousYear), [currentYearLabel]: elAt(r, currentYear) })).filter((d) => Number(d[previousYearLabel]) > 0 || Number(d[currentYearLabel]) > 0)} />
        </ChartCard>
        <ChartCard title="Usinas autoprodutoras a bagaço com potência informada" subtitle="Potência (MW) conforme a planilha" className="lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="py-1">Usina</th>
                <th className="py-1 text-right">Potência (MW)</th>
                <th className="py-1 text-right">Geração {year} (GWh)</th>
                <th className="py-1 text-right">Fator de capacidade</th>
              </tr>
            </thead>
            <tbody>
              {PLANTS.map(([p, mw]) => {
                const g = elAt(p, y);
                return (
                  <tr key={p} className="border-t">
                    <td className="py-1.5">{p}</td>
                    <td className="text-right tabular-nums">{mw.toLocaleString("pt-BR")}</td>
                    <td className="text-right tabular-nums">{g.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</td>
                    <td className="text-right tabular-nums">{((g * 1000) / (mw * 8760) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ChartCard>
      </div>
    </>
  );
}
