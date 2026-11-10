import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "@/components/bepb/charts";
import { PageHeader } from "@/components/bepb/year";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/socioeconomia")({
  head: () => pageHead("Energia e Socioeconomia", "Indicadores de energia e socioeconomia da Paraíba."),
  component: () => (
    <>
      <PageHeader eyebrow="Energia e Socioeconomia" title="Energia e Socioeconomia" />
      <EmptyState title="Dados ainda não incluídos" text="Indicadores como consumo per capita e intensidade energética precisam de população e PIB estadual, que não estão na matriz aberta. Envie esses dados para gerar os gráficos." />
    </>
  ),
});
