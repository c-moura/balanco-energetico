import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "@/components/bepb/charts";
import { PageHeader } from "@/components/bepb/year";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/painel/recursos-reservas")({
  head: () => pageHead("Recursos e Reservas Energéticas", "Recursos e reservas energéticas da Paraíba."),
  component: () => (
    <>
      <PageHeader eyebrow="Destaques" title="Recursos e Reservas Energéticas" />
      <EmptyState title="Dados ainda não incluídos" text="A matriz aberta 2024-25 não contém informações de recursos e reservas energéticas. Envie a planilha correspondente para gerar os gráficos desta seção." />
    </>
  ),
});
