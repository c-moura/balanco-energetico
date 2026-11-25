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

function runtimeEnv() {
  return (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
}

function onNetlify() {
  const env = runtimeEnv();
  // Netlify Functions exposes SITE_ID at runtime; NETLIFY_SITE_ID is commonly
  // available during builds but is not guaranteed in the function runtime.
  return Boolean(env["SITE_ID"] || env["NETLIFY_SITE_ID"] || env["NETLIFY"] === "true");
}

async function netlifyStore() {
  const { getStore } = await import("@netlify/blobs");
  return getStore({ name: "bepb-app-data", consistency: "strong" });
}

export function bindingsFor(request: Request): BepbBindings {
  const bindings = (request as RuntimeRequest).runtime?.cloudflare?.env ?? {};
  const env = runtimeEnv();
  const username = bindings.ADMIN_USERNAME ?? env["ADMIN_USERNAME"];
  const password = bindings.ADMIN_PASSWORD ?? env["ADMIN_PASSWORD"];
  return {
    ...bindings,
    ...(username !== undefined ? { ADMIN_USERNAME: username } : {}),
    ...(password !== undefined ? { ADMIN_PASSWORD: password } : {}),
  };
}

export function isDevelopment() { return import.meta.env.DEV; }

export async function readStored(key: string, request: Request): Promise<string | null> {
  const kv = bindingsFor(request).BEPB_DATA;
  if (kv) return kv.get(key);
  if (onNetlify()) {
    const store = await netlifyStore();
    const blob = await store.getWithMetadata(key, { type: "text", consistency: "strong" });
    const value = blob?.data ?? null;
    if (value == null) return null;
    try {
      const envelope = JSON.parse(value) as { __bepbStorageEnvelope?: boolean; value?: string; expiresAt?: number };
      if (envelope.__bepbStorageEnvelope && typeof envelope.expiresAt === "number" && typeof envelope.value === "string") {
        if (envelope.expiresAt <= Date.now()) {
          await store.delete(key);
          return null;
        }
        return envelope.value;
      }
    } catch {
      // Dataset values are JSON strings, but do not require them to be envelope JSON.
    }
    return value;
  }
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
  if (onNetlify()) {
    const store = await netlifyStore();
    const storedValue = expirationTtl
      ? JSON.stringify({ __bepbStorageEnvelope: true, value, expiresAt: Date.now() + expirationTtl * 1000 })
      : value;
    await store.set(key, storedValue);
    return;
  }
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
  if (onNetlify()) {
    const store = await netlifyStore();
    await store.delete(key);
    return;
  }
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
