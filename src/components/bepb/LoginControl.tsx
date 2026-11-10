import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { LogIn, LogOut, Pencil, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { currentBepbData, useUpdateBepbData } from "@/components/bepb/BepbDataProvider";
import { importBepbWorkbook } from "@/lib/import-bepb-workbook";
import { getAvailableYears, type BepbData } from "@/lib/bepb";

const AUTH_EVENT = "bepb-auth-change";

export function LoginControl({ className = "", idPrefix = "login" }: { className?: string; idPrefix?: string }) {
  const updateData = useUpdateBepbData();
  const [loginOpen, setLoginOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [importError, setImportError] = useState("");
  const [importStatus, setImportStatus] = useState("");
  const [pendingData, setPendingData] = useState<BepbData | null>(null);
  const [addedYear, setAddedYear] = useState("");
  const [activeYears, setActiveYears] = useState<string[]>([]);
  const [yearsStatus, setYearsStatus] = useState("");
  const [yearsError, setYearsError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const syncAuth = (event?: Event) => {
      const detail = (event as CustomEvent<{ authenticated: boolean }> | undefined)?.detail;
      if (detail) setAuthenticated(detail.authenticated);
    };
    window.addEventListener(AUTH_EVENT, syncAuth);
    fetch("/api/auth")
      .then((response) => response.json())
      .then((result: { authenticated?: boolean }) => {
        if (!cancelled) setAuthenticated(Boolean(result.authenticated));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      window.removeEventListener(AUTH_EVENT, syncAuth);
    };
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setLoginError("");
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json() as { error?: string; authenticated?: boolean };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível entrar.");
      setAuthenticated(true);
      window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { authenticated: true } }));
      setPassword("");
      setLoginOpen(false);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Não foi possível entrar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth", { method: "DELETE" }).catch(() => {});
    setAuthenticated(false);
    window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { authenticated: false } }));
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setPendingData(null);
    setAddedYear("");
    setImportError("");
    setImportStatus("");
    if (!file) return;
    setBusy(true);
    try {
      const result = await importBepbWorkbook(file, currentBepbData());
      setPendingData(result.data);
      setAddedYear(result.addedYears.join(", "));
      setImportStatus(`A edição ${result.addedYears.join(", ")} foi identificada e passou pelas validações.`);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Não foi possível processar a planilha.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  async function publishData() {
    if (!pendingData) return;
    setBusy(true);
    setImportError("");
    try {
      const response = await fetch("/api/bepb-data", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(pendingData),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível publicar a nova base.");
      updateData(pendingData);
      setEditOpen(false);
      setPendingData(null);
      setImportStatus("");
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Não foi possível publicar a nova base.");
    } finally {
      setBusy(false);
    }
  }

  async function saveActiveYears() {
    setBusy(true);
    setYearsError("");
    setYearsStatus("");
    try {
      const response = await fetch("/api/bepb-data", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ activeYears }),
      });
      const result = await response.json() as { error?: string; activeYears?: string[] };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível salvar os anos.");
      updateData({ ...currentBepbData(), activeYears: result.activeYears ?? activeYears });
      setYearsStatus("Anos visíveis atualizados para todos os usuários.");
    } catch (error) {
      setYearsError(error instanceof Error ? error.message : "Não foi possível salvar os anos.");
    } finally {
      setBusy(false);
    }
  }

  function openEditor() {
    const data = currentBepbData();
    setActiveYears(data.activeYears ?? getAvailableYears().slice(-5));
    setYearsError("");
    setYearsStatus("");
    setEditOpen(true);
  }

  return (
    <>
      {authenticated ? (
        <div className="flex w-full items-center gap-2">
          <Button type="button" variant="outline" className={`flex-1 ${className}`} onClick={openEditor}>
            <Pencil /> Editar
          </Button>
          <Button type="button" variant="ghost" size="icon" title="Sair do modo administrador" aria-label="Sair do modo administrador" onClick={handleLogout}>
            <LogOut />
          </Button>
        </div>
      ) : (
        <Button type="button" variant="outline" className={className} onClick={() => { setLoginError(""); setLoginOpen(true); }}>
          <LogIn /> Login
        </Button>
      )}

      <Dialog open={loginOpen} onOpenChange={setLoginOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Login do administrador</DialogTitle>
            <DialogDescription>Entre para publicar uma nova Matriz Aberta para todos os usuários.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor={`${idPrefix}-username`} className="text-sm font-medium">Login</label>
              <input id={`${idPrefix}-username`} name="username" autoComplete="username" required value={username} onChange={(event) => setUsername(event.target.value)} className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring" />
            </div>
            <div className="space-y-2">
              <label htmlFor={`${idPrefix}-password`} className="text-sm font-medium">Senha</label>
              <input id={`${idPrefix}-password`} name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring" />
            </div>
            {loginError && <p role="alert" className="text-sm text-destructive">{loginError}</p>}
            <DialogFooter><Button type="submit" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setImportError(""); setImportStatus(""); setPendingData(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publicar nova base anual</DialogTitle>
            <DialogDescription>Gerencie os anos visíveis para todos os usuários ou envie uma nova Matriz Aberta (.xlsx).</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <section className="space-y-3 rounded-md border p-4">
              <div>
                <h3 className="text-sm font-semibold">Anos disponíveis no painel</h3>
                <p className="text-xs text-muted-foreground">Ative de dois a cinco anos. Os gráficos comparativos precisam de pelo menos dois.</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {getAvailableYears().map((year) => {
                  const checked = activeYears.includes(year);
                  return (
                    <label key={year} className="flex items-center gap-2 rounded border px-3 py-2 text-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={busy || (checked && activeYears.length <= 2) || (!checked && activeYears.length >= 5)}
                        onChange={(event) => setActiveYears((current) => event.target.checked
                          ? [...current, year].sort((a, b) => Number(a) - Number(b))
                          : current.filter((item) => item !== year))}
                      />
                      {year}
                    </label>
                  );
                })}
              </div>
              {yearsStatus && <p role="status" className="text-sm text-positive">{yearsStatus}</p>}
              {yearsError && <p role="alert" className="text-sm text-destructive">{yearsError}</p>}
              <Button type="button" variant="outline" onClick={saveActiveYears} disabled={busy || activeYears.length < 2 || activeYears.length > 5}>
                {busy ? "Salvando…" : "Salvar anos visíveis"}
              </Button>
            </section>
            <div className="border-t" />
            <p className="text-sm font-semibold">Adicionar novo ano</p>
            <label htmlFor={`${idPrefix}-xlsx`} className="flex cursor-pointer flex-col items-center gap-2 rounded-md border border-dashed p-6 text-center text-sm hover:bg-muted/50">
              <Upload className="h-5 w-5" />
              <span>Selecionar arquivo XLSX (até 20 MB)</span>
              <input id={`${idPrefix}-xlsx`} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" onChange={handleFile} disabled={busy} />
            </label>
            {importStatus && <p role="status" className="text-sm text-positive">{importStatus} O ano {addedYear} será acrescentado ao seletor.</p>}
            {importError && <p role="alert" className="text-sm text-destructive">{importError}</p>}
            <DialogFooter>
              <Button type="button" onClick={publishData} disabled={!pendingData || busy}>{busy ? "Publicando…" : "Publicar para todos"}</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
