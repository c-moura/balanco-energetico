import { createFileRoute } from "@tanstack/react-router";
import { ChartCard } from "@/components/bepb/charts";
import { MatrixTable } from "@/components/bepb/MatrixTable";
import { PageHeader, useYear } from "@/components/bepb/year";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/relatorio-final")({
  head: () => pageHead("Relatório Final", "Matriz Consolidada completa do Balanço Energético da Paraíba."),
  component: Page,
});

function Page() {
  const { year } = useYear();
  return (
    <>
      <PageHeader eyebrow="Dados Consolidados" title="Relatório Final" text="Tabela completa da Matriz Consolidada, sem recálculo. Use o seletor para alternar o ano." yearToggle />
      <ChartCard title={`Matriz Consolidada ${year}`} subtitle="10³ tep · negativos em vermelho (exportação, transformação e perdas)">
        <MatrixTable year={year} />
      </ChartCard>
    </>
  );
}
