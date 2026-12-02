import { build } from "esbuild";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import path from "node:path";
export function validateSupabaseUrl(raw) {
  const url = new URL(raw || "");
  if (
    url.protocol !== "https:" ||
    !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  )
    throw new Error(
      "MOBILE_SUPABASE_URL deve ser a URL HTTPS do projeto Supabase.",
    );
  return url.origin;
}
export async function main() {
  config({ path: ".env.local", quiet: true });
  // Sem MOBILE_SUPABASE_URL o APK sai em modo protótipo (dados fictícios em
  // memória, sem rede) — é o padrão para apresentação e para o GitHub Actions.
  // Com a variável configurada, o APK usa a Edge Function `mobile-api`.
  const rawUrl = process.env.MOBILE_SUPABASE_URL;
  const demo = !rawUrl;
  const url = demo ? "" : validateSupabaseUrl(rawUrl);
  // Only these public constants are injected. Never spread process.env into a browser build.
  await build({
    entryPoints: ["mobile/app.tsx"],
    outfile: "www/app.js",
    bundle: true,
    minify: true,
    platform: "browser",
    define: {
      __SUPABASE_URL__: JSON.stringify(url),
      __DEMO_MODE__: JSON.stringify(demo),
      "process.env.NODE_ENV": '"production"',
    },
    metafile: true,
  }).then((result) => {
    if (
      Object.keys(result.metafile.inputs).some((p) =>
        /src\/(db|lib\/actions)|\bpg\b|bcrypt/.test(p),
      )
    )
      throw new Error("Módulo de servidor no APK.");
  });
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  await main();
