import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { MENU } from "@/components/bepb/menu";
import { MenuLeaf } from "@/components/bepb/MenuLeaf";
import { LoginControl } from "@/components/bepb/LoginControl";
import { YearProvider } from "@/components/bepb/year";

export const Route = createFileRoute("/painel")({
  component: PainelLayout,
});

function PainelLayout() {
  return (
    <YearProvider>
      <div className="flex min-h-screen bg-background">
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col overflow-hidden bg-sidebar px-5 py-6 text-sidebar-foreground lg:flex">
          <Link to="/" className="block">
            <p className="font-display text-2xl font-bold leading-none">BEPB</p>
            <p className="text-xs text-sidebar-foreground/70">Balanço Energético da Paraíba</p>
          </Link>
          <p className="mt-6 inline-block border-b-2 border-sidebar-primary pb-1 text-sm font-semibold tracking-wide">MENU</p>
          <nav className="mt-4 flex-1 space-y-4 overflow-y-auto text-sm">
            {MENU.map((g) => (
              <div key={g.label}>
                {g.to ? (
                  <Link
                    to={g.to}
                    className="block rounded-md border-l-2 border-sidebar-primary px-3 py-1.5 font-semibold hover:bg-sidebar-accent"
                    activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary" }}
                  >
                    {g.label}
                  </Link>
                ) : (
                  <p className="border-l-2 border-sidebar-primary px-3 font-semibold">{g.label}</p>
                )}
                {g.items.length > 0 && (
                  <ul className="mt-1 space-y-0.5 pl-4">
                    {g.items.map((it) => (
                      <li key={it.href ?? it.to}>
                        <MenuLeaf
                          item={it}
                          dot
                          className="flex items-center gap-2 rounded px-2 py-1 text-sidebar-foreground/85 hover:bg-sidebar-accent"
                          activeClassName="bg-sidebar-primary text-sidebar-primary-foreground font-semibold hover:bg-sidebar-primary"
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </nav>
          <div className="mt-4 border-t border-sidebar-border pt-4">
            <LoginControl
              className="w-full border-sidebar-border bg-sidebar-accent text-sidebar-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground"
            />
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <div className="sticky top-0 z-10 flex gap-2 overflow-x-auto border-b bg-sidebar px-4 py-2 lg:hidden">
            {MENU.flatMap((g) => (g.to ? [{ label: g.label, to: g.to }] : g.items)).map((it) => (
              <MenuLeaf
                key={it.href ?? it.to}
                item={it}
                className="whitespace-nowrap rounded px-2 py-1 text-xs text-sidebar-foreground"
                activeClassName="bg-sidebar-primary text-sidebar-primary-foreground"
              />
            ))}
          </div>
          <main className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </YearProvider>
  );
}
