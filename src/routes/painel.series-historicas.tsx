import { createFileRoute } from "@tanstack/react-router";
import { ChartCard, TimeSeries } from "@/components/bepb/charts";
import { PageHeader } from "@/components/bepb/year";
import { electricYears, el, elSeries } from "@/lib/bepb";
import { EL_GEN } from "@/lib/flows";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/series-historicas")({
  head: () => pageHead("Séries Históricas", "Séries históricas de geração, intercâmbio e consumo de eletricidade na Paraíba."),
  component: Page,
});

function Page() {
  const gen = EL_GEN.filter(([row]) => el(row).some((x) => x > 0)).map(([row, name]) => [row, name] as [string, string]);
  const nonRen = EL_GEN.filter(([row, , ren]) => !ren).map(([row, name]) => [row, name] as [string, string]);
  const net = electricYears().map((ano, i) => ({ ano, "Intercâmbio líquido": (el("IMPORTAÇÃO")[i] ?? 0) + (el("EXPORTAÇÃO")[i] ?? 0) }));
  return (
    <>
      <PageHeader eyebrow="Dados Consolidados" title="Séries Históricas" text={`Eletricidade na Paraíba, ${electricYears()[0]}–${electricYears().at(-1)} (GWh). Fonte: mat_eletricidade_pb_expandida.`} />
      <div className="grid gap-6">
        <ChartCard code="C5_G01b" title="Geração de energia elétrica por fonte" subtitle="Sem a linha agregada TÉRMICA, para evitar dupla contagem">
          <TimeSeries data={elSeries(gen)} keys={gen.map((g) => g[1])} stacked height={360} />
        </ChartCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard code="C5_G01" title="Geração de energia elétrica total" subtitle="Linha TOTAL TRANSFORMAÇÃO">
            <TimeSeries data={elSeries([["TOTAL TRANSFORMAÇÃO", "Geração total"]])} keys={["Geração total"]} stacked />
          </ChartCard>
          <ChartCard code="C4_05" title="Intercâmbio líquido de eletricidade" subtitle="Importação + Exportação. Positivo = importador líquido">
            <TimeSeries data={net} keys={["Intercâmbio líquido"]} />
          </ChartCard>
          <ChartCard code="C1_01a" title="Geração elétrica — fontes não renováveis" subtitle="Leitura direta, área empilhada">
            <TimeSeries data={elSeries(nonRen)} keys={nonRen.map((g) => g[1])} stacked />
          </ChartCard>
          <ChartCard code="C5_G02 / G03" title="Centrais de serviço público × autoprodutoras">
            <TimeSeries
              data={elSeries([
                ["CENTRAIS. ELET. SERV. PÚBLICO", "Serviço público"],
                ["CENT. ELET. AUTOPRODUTORAS", "Autoprodutoras"],
              ])}
              keys={["Serviço público", "Autoprodutoras"]}
            />
          </ChartCard>
        </div>
        <ChartCard code="C1_10b" title="Histórico do consumo setorial de eletricidade">
          <TimeSeries
            height={360}
            data={elSeries([
              ["INDUSTRIAL TOTAL", "Industrial"],
              ["RESIDENCIAL", "Residencial"],
              ["COMERCIAL", "Comercial"],
              ["PÚBLICO", "Público"],
              ["AGROPECUÁRIO", "Agropecuário"],
              ["SETOR ENERGÉTICO", "Setor energético"],
              ["TRANSPORTES TOTAL", "Transportes"],
            ])}
            keys={["Industrial", "Residencial", "Comercial", "Público", "Agropecuário", "Setor energético", "Transportes"]}
          />
        </ChartCard>
      </div>
    </>
  );
}
