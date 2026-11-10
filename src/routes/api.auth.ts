import { createFileRoute } from "@tanstack/react-router";
import { bindingsFor, deleteStored, isAdmin, isDevelopment, sameOrigin, sessionToken, writeStored } from "@/lib/server/bepb-storage";

const SESSION_TTL = 8 * 60 * 60;
const COOKIE = "bepb_admin_session";

function json(body: unknown, status = 200, headers: HeadersInit = {}) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("cache-control", "no-store");
  return Response.json(body, { status, headers: responseHeaders });
}

function sessionCookie(request: Request, token: string, maxAge: number) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

export const Route = createFileRoute("/api/auth")({
  server: {
    handlers: {
      GET: async ({ request }) => json({ authenticated: await isAdmin(request) }),
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Origem da requisição inválida." }, 403);
        const store = bindingsFor(request);
        const expectedUser = store.ADMIN_USERNAME ?? (isDevelopment() ? "balancoenergetico" : "");
        const expectedPassword = store.ADMIN_PASSWORD ?? (isDevelopment() ? "P@ssw0rd" : "");
        if (!expectedUser || !expectedPassword) return json({ error: "Configure as credenciais administrativas no servidor." }, 503);

        let body: { username?: unknown; password?: unknown };
        try { body = await request.json(); } catch { return json({ error: "Dados de login inválidos." }, 400); }
        if (body.username !== expectedUser || body.password !== expectedPassword) return json({ error: "Login ou senha inválidos." }, 401);

        const token = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
        try {
          await writeStored(`session:${token}`, "admin", request, SESSION_TTL);
        } catch {
          return json({ error: "O armazenamento compartilhado não está configurado." }, 503);
        }
        return json({ authenticated: true }, 200, { "set-cookie": sessionCookie(request, token, SESSION_TTL) });
      },
      DELETE: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Origem da requisição inválida." }, 403);
        const token = sessionToken(request);
        if (token) await deleteStored(`session:${token}`, request);
        return json({ authenticated: false }, 200, { "set-cookie": sessionCookie(request, "", 0) });
      },
    },
  },
});
