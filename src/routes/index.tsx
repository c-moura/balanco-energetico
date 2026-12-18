import { createFileRoute, Link } from "@tanstack/react-router";
import hero from "@/assets/paraiba-energia.jpg";
import { MENU } from "@/components/bepb/menu";
import { MenuLeaf } from "@/components/bepb/MenuLeaf";
import { LoginControl } from "@/components/bepb/LoginControl";
import { fmt, getLatestYear, v } from "@/lib/bepb";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BEPB — Balanço Energético da Paraíba" },
      { name: "description", content: "Painel interativo do Balanço Energético da Paraíba com dados das matrizes energéticas anuais." },
      { property: "og:title", content: "BEPB — Balanço Energético da Paraíba" },
      { property: "og:description", content: "Oferta, transformação e consumo final de energia na Paraíba." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Capa,
});

function Capa() {
  const year = getLatestYear();
  return (
    <div className="flex min-h-screen bg-sidebar">
      <aside className="hidden w-80 shrink-0 flex-col px-6 py-8 text-sidebar-foreground lg:flex">
        <p className="inline-block w-fit border-b-2 border-sidebar-primary pb-1 text-sm font-semibold tracking-wide">MENU</p>
        <nav className="mt-6 flex-1 space-y-4 text-sm">
          {MENU.map((g, i) => (
            <div key={g.label}>
              <Link
                to={g.to ?? g.items[0]?.to ?? "/painel"}
                className={i === 0 ? "block rounded-md bg-sidebar-primary px-4 py-2 font-semibold text-sidebar-primary-foreground" : "block border-l-2 border-sidebar-primary px-3 font-semibold hover:text-sidebar-primary"}
              >
                {g.label}
              </Link>
              <ul className="mt-1 space-y-0.5 pl-5">
                {g.items.map((it) => (
                  <li key={it.href ?? it.to}>
                    <MenuLeaf
                      item={it}
                      dot
                      className="flex items-center gap-2 py-0.5 text-sidebar-foreground/85 hover:text-sidebar-primary"
                      activeClassName="text-sidebar-primary"
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-6 border-t border-sidebar-border pt-4">
          <LoginControl className="w-full border-sidebar-border bg-sidebar-accent text-sidebar-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground" />
        </div>
      </aside>
      <section className="relative flex min-h-screen flex-1 items-center overflow-hidden">
        <img src={hero} alt="Parque eólico, usina solar, canaviais e litoral da Paraíba" width={1920} height={1088} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-hero-overlay" />
        <div className="absolute right-6 top-6 z-10 flex max-w-[calc(100%-3rem)] flex-wrap items-center justify-end gap-2">
          <span className="rounded-md bg-accent px-4 py-1.5 text-sm font-bold text-accent-foreground">EDIÇÃO 2026</span>
          <a
            href="/pdf/BEPB_2026_Relatorio_Sintese.pdf"
            download="BEPB_2026_Relatorio_Sintese.pdf"
            className="rounded-md bg-sky-700 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-sky-600"
          >
            Relatório de síntese
          </a>
          <a
            href="/pdf/BEPB2026.pdf"
            download="BEPB2026.pdf"
            className="rounded-md bg-sky-700 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-sky-600"
          >
            BEPB 2026
          </a>
        </div>
        <div className="absolute right-6 top-28 z-10 lg:hidden">
            <LoginControl idPrefix="home-mobile-login" className="border-white/40 bg-sidebar text-sidebar-foreground hover:bg-sidebar-accent" />
        </div>
        <div className="relative max-w-2xl px-8 text-primary-foreground lg:px-14">
          <h1 className="text-6xl font-bold uppercase leading-[0.95] md:text-7xl">
            Balanço Energético da Paraíba <span className="block text-accent">BEPB</span>
          </h1>
          <p className="mt-4 text-lg text-primary-foreground/90">Oferta, transformação e consumo final de energia</p>
          <div className="mt-5 h-1 w-20 bg-accent" />
          <p className="mt-5 text-lg">
            Ano base <b>{year}</b>
          </p>
          <div className="mt-6 grid max-w-lg grid-cols-3 gap-4 text-sm">
            <Stat n={fmt(v(year, "PRODUÇÃO", "Energia Total"))} l="Produção primária (10³ tep)" />
            <Stat n={fmt(v(year, "OFERTA INTERNA BRUTA", "Energia Total"))} l="Oferta interna (10³ tep)" />
            <Stat n={fmt(v(year, "CONSUMO FINAL", "Energia Total"))} l="Consumo final (10³ tep)" />
          </div>
          <Link to="/painel/panorama" className="mt-8 inline-flex items-center gap-3 rounded-md bg-accent px-6 py-3 font-bold uppercase tracking-wide text-accent-foreground transition-transform hover:translate-x-1">
            Acessar painel <span aria-hidden>›</span>
          </Link>
        </div>
      </section>
    </div>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return (
    <div className="border-l-2 border-accent pl-3">
      <p className="font-display text-2xl font-bold">{n}</p>
      <p className="text-xs text-primary-foreground/75">{l}</p>
    </div>
  );
}
