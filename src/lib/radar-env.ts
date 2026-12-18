import fs from "node:fs";
import path from "node:path";

export const RADAR_SUPABASE_URL = "NEXT_PUBLIC_RADAR_SUPABASE_URL";
export const RADAR_SUPABASE_ANON_KEY = "NEXT_PUBLIC_RADAR_SUPABASE_ANON_KEY";
export const RADAR_PACKAGE_NAME = "radar-de-remates";

export const RADAR_SETUP_MESSAGE =
  "Radar de Remates usa su propio proyecto de Supabase. Define NEXT_PUBLIC_RADAR_SUPABASE_URL y NEXT_PUBLIC_RADAR_SUPABASE_ANON_KEY en el entorno, o en radar/.env.local (ese archivo no se sube a git). Sin esas dos variables no se consulta ninguna base de datos.";

export function credentialsFromEnv(env: Record<string, string | undefined>):
  | { url: string; anonKey: string }
  | { error: string } {
  const url = env[RADAR_SUPABASE_URL]?.trim() ?? "";
  const anonKey = env[RADAR_SUPABASE_ANON_KEY]?.trim() ?? "";
  if (!url || !anonKey) return { error: RADAR_SETUP_MESSAGE };
  return { url, anonKey };
}

function readDotEnv(file: string): Record<string, string> {
  if (!fs.existsSync(file)) return {};
  const out: Record<string, string> = {};
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

/** Reads only radar/.env.local. Other env files, including a parent .env, are ignored. */
export function radarEnvFromDirectory(dir: string): Record<string, string | undefined> {
  const pkgPath = path.join(dir, "package.json");
  if (!fs.existsSync(pkgPath)) return {};
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as { name?: string };
    if (pkg.name !== RADAR_PACKAGE_NAME) return {};
  } catch {
    return {};
  }
  const local = readDotEnv(path.join(dir, ".env.local"));
  return {
    [RADAR_SUPABASE_URL]: local[RADAR_SUPABASE_URL],
    [RADAR_SUPABASE_ANON_KEY]: local[RADAR_SUPABASE_ANON_KEY],
  };
}
