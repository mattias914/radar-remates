import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  RADAR_SUPABASE_ANON_KEY,
  RADAR_SUPABASE_URL,
  credentialsFromEnv,
  radarEnvFromDirectory,
} from "./radar-env.ts";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (isNewSupabaseApiKey(supabaseKey) && headers.get("Authorization") === `Bearer ${supabaseKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

export function getSupabase(): { client: SupabaseClient } | { error: string } {
  const fileEnv = radarEnvFromDirectory(process.cwd());
  const creds = credentialsFromEnv({
    [RADAR_SUPABASE_URL]: process.env[RADAR_SUPABASE_URL] || fileEnv[RADAR_SUPABASE_URL],
    [RADAR_SUPABASE_ANON_KEY]: process.env[RADAR_SUPABASE_ANON_KEY] || fileEnv[RADAR_SUPABASE_ANON_KEY],
  });
  if ("error" in creds) return creds;
  return {
    client: createClient(creds.url, creds.anonKey, {
      global: { fetch: createSupabaseFetch(creds.anonKey) },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }),
  };
}
