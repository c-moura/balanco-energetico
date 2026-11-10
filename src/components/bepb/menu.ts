export type MenuItem = { to?: string; href?: string; label: string };
export type MenuGroup = { label: string; to?: string; items: MenuItem[] };

export const POWERBI_MMGD =
  "https://app.powerbi.com/view?r=eyJrIjoiYmI4MDk4NDMtYTkzMy00MDNkLWFlZDQtOWY1NjY3NWY1MDA1IiwidCI6ImUyY2JmMWJmLWVkN2ItNDk2My1hYTFlLTBmN2I5MTZlYzJkNyJ9";

export const MENU: MenuGroup[] = [
  { label: "Panorama Energético", to: "/painel/panorama", items: [] },
  {
    label: "Oferta e Demanda de Energia",
    items: [
      { to: "/painel/fontes-primarias", label: "Fontes Primárias" },
      { to: "/painel/fontes-secundarias", label: "Fontes Secundárias" },
    ],
  },
  { label: "Consumo de Energia Setorial", items: [{ to: "/painel/setores", label: "Setores da Economia" }] },
  {
    label: "Dados Consolidados",
    items: [
      { to: "/painel/matriz-energetica", label: "Matriz Energética PB" },
      { to: "/painel/matriz-eletrica", label: "Matriz Elétrica PB" },
      { to: "/painel/capacidade-instalada", label: "Capacidade Instalada" },
      { to: "/painel/autoproducao", label: "Autoprodução de Eletricidade" },
      { to: "/painel/series-historicas", label: "Séries Históricas" },
      { to: "/painel/relatorio-final", label: "Relatório Final" },
      { to: "/painel/relatorio-sintese", label: "Relatório Síntese" },
    ],
  },
  {
    label: "Destaques",
    items: [
      { to: "/painel/geracao-distribuida", label: "Geração Distribuída" },
      { href: POWERBI_MMGD, label: "Micro e Mini Geração Distribuída" },
      { to: "/painel/recursos-reservas", label: "Recursos e Reservas Energéticas" },
    ],
  },
  { label: "Energia e Socioeconomia", to: "/painel/socioeconomia", items: [] },
];
