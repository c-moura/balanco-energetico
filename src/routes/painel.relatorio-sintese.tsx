import { createFileRoute } from "@tanstack/react-router";
import { ChartCard } from "@/components/bepb/charts";
import { PageHeader } from "@/components/bepb/year";
import { ALL_SOURCES, RENEWABLE, SECTORS, getComparisonYears, elAt, fmt, label, pct, v, type Year } from "@/lib/bepb";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/relatorio-sintese")({
  head: () => pageHead("Relatório Síntese", "Síntese dos principais indicadores do Balanço Energético da Paraíba nos dois anos mais recentes."),
  component: Page,
});

const T = "Energia Total";
const ren = (y: Year) => ALL_SOURCES.filter((s) => RENEWABLE.has(s)).reduce((a, s) => a + v(y, "OFERTA INTERNA BRUTA", s), 0);

function Page() {
  const [previousYear, currentYear] = getComparisonYears();
  const previousYearNumber = Number(previousYear);
  const currentYearNumber = Number(currentYear);
  const rows: [string, number, number, string][] = [
    ["Produção de energia primária", v(previousYear, "PRODUÇÃO", T), v(currentYear, "PRODUÇÃO", T), "10³ tep"],
    ["Importação", v(previousYear, "IMPORTAÇÃO", T), v(currentYear, "IMPORTAÇÃO", T), "10³ tep"],
    ["Exportação (módulo)", -v(previousYear, "EXPORTAÇÃO", T), -v(currentYear, "EXPORTAÇÃO", T), "10³ tep"],
    ["Oferta interna bruta", v(previousYear, "OFERTA INTERNA BRUTA", T), v(currentYear, "OFERTA INTERNA BRUTA", T), "10³ tep"],
    ["Oferta interna renovável", ren(previousYear), ren(currentYear), "10³ tep"],
    ["Consumo final", v(previousYear, "CONSUMO FINAL", T), v(currentYear, "CONSUMO FINAL", T), "10³ tep"],
    ...SECTORS.map((s) => [`  ${label(s)}`, v(previousYear, s, T), v(currentYear, s, T), "10³ tep"] as [string, number, number, string]),
    ["Geração elétrica", elAt("TOTAL TRANSFORMAÇÃO", previousYearNumber), elAt("TOTAL TRANSFORMAÇÃO", currentYearNumber), "GWh"],
    ["Consumo de eletricidade", elAt("CONSUMO FINAL", previousYearNumber), elAt("CONSUMO FINAL", currentYearNumber), "GWh"],
    ["MMGD", elAt("MMGD (Total)", previousYearNumber), elAt("MMGD (Total)", currentYearNumber), "GWh"],
  ];
  const r24 = (ren(previousYear) / v(previousYear, "OFERTA INTERNA BRUTA", T)) * 100;
  const r25 = (ren(currentYear) / v(currentYear, "OFERTA INTERNA BRUTA", T)) * 100;
  return (
    <>
      <PageHeader eyebrow="Dados Consolidados" title="Relatório Síntese" text={`Indicadores-chave lidos diretamente das Matrizes Consolidadas ${previousYear} e ${currentYear} e da aba elétrica.`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard title={`Indicadores ${previousYear} × ${currentYear}`} className="lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="py-1">Indicador</th>
                <th className="text-right">{previousYear}</th>
                <th className="text-right">{currentYear}</th>
                <th className="text-right">Var. %</th>
                <th className="pl-2">Unid.</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([n, a, b, u]) => (
                <tr key={n} className="border-t">
                  <td className={`py-1.5 ${n.startsWith("  ") ? "pl-4 text-muted-foreground" : "font-medium"}`}>{n.trim()}</td>
                  <td className="text-right tabular-nums">{fmt(a)}</td>
                  <td className="text-right font-semibold tabular-nums">{fmt(b)}</td>
                  <td className={`text-right tabular-nums ${pct(b, a) >= 0 ? "text-positive" : "text-negative"}`}>{a ? `${fmt(pct(b, a))}%` : "–"}</td>
                  <td className="pl-2 text-xs text-muted-foreground">{u}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ChartCard>
        <ChartCard title={`Destaques de ${currentYear}`}>
          <ul className="space-y-3 text-sm">
            <li>
              Renováveis responderam por <b>{fmt(r25)}%</b> da oferta interna bruta (em {previousYear}: {fmt(r24)}%).
            </li>
            <li>
              A geração eólica chegou a <b>{fmt(elAt("EÓLICA", currentYearNumber))} GWh</b> ({fmt(pct(elAt("EÓLICA", currentYearNumber), elAt("EÓLICA", previousYearNumber)))}% sobre {previousYear}).
            </li>
            <li>
              O intercâmbio elétrico foi de <b>{fmt(elAt("IMPORTAÇÃO", currentYearNumber) + elAt("EXPORTAÇÃO", currentYearNumber))} GWh</b> em {currentYear} (importação + exportação).
            </li>
            <li>
              Transportes concentram <b>{fmt((v(currentYear, "TRANSPORTES - TOTAL", T) / v(currentYear, "CONSUMO FINAL ENERGÉTICO", T)) * 100)}%</b> do consumo final energético.
            </li>
          </ul>
        </ChartCard>
      </div>
    </>
  );
}
