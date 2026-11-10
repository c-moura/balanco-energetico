export type BepbBindings = {
  BEPB_DATA?: KVNamespace;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD?: string;
};

type KVNamespace = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
};

type RuntimeRequest = Request & { runtime?: { cloudflare?: { env?: BepbBindings } } };
const memoryStore = new Map<string, string>();
const memoryExpirations = new Map<string, number>();

export function bindingsFor(request: Request): BepbBindings {
  return (request as RuntimeRequest).runtime?.cloudflare?.env ?? {};
}

export function isDevelopment() { return import.meta.env.DEV; }

export async function readStored(key: string, request: Request): Promise<string | null> {
  const kv = bindingsFor(request).BEPB_DATA;
  if (kv) return kv.get(key);
  if (!isDevelopment()) return null;
  const expiry = memoryExpirations.get(key);
  if (expiry && expiry <= Date.now()) {
    memoryStore.delete(key);
    memoryExpirations.delete(key);
  }
  return memoryStore.get(key) ?? null;
}

export async function writeStored(key: string, value: string, request: Request, expirationTtl?: number) {
  const kv = bindingsFor(request).BEPB_DATA;
  if (kv) return kv.put(key, value, expirationTtl ? { expirationTtl } : undefined);
  if (isDevelopment()) {
    memoryStore.set(key, value);
    if (expirationTtl) memoryExpirations.set(key, Date.now() + expirationTtl * 1000);
    else memoryExpirations.delete(key);
    return;
  }
  throw new Error("O armazenamento compartilhado BEPB_DATA não está configurado.");
}

export async function deleteStored(key: string, request: Request) {
  const kv = bindingsFor(request).BEPB_DATA;
  if (kv) return kv.delete(key);
  if (isDevelopment()) {
    memoryStore.delete(key);
    memoryExpirations.delete(key);
  }
}

export function sessionToken(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  return cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("bepb_admin_session="))?.slice("bepb_admin_session=".length) ?? "";
}

export async function isAdmin(request: Request) {
  const token = sessionToken(request);
  return Boolean(token && (await readStored(`session:${token}`, request)) === "admin");
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}
