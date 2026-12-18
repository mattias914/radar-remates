import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  RADAR_SUPABASE_ANON_KEY,
  RADAR_SUPABASE_URL,
  credentialsFromEnv,
  radarEnvFromDirectory,
} from "./radar-env.ts";

test("ignores sales-app env names", () => {
  const result = credentialsFromEnv({
    SUPABASE_URL: "https://sales.example",
    SUPABASE_PUBLISHABLE_KEY: "sales-key",
    VITE_SUPABASE_URL: "https://sales.example",
    VITE_SUPABASE_PUBLISHABLE_KEY: "vite-key",
  });
  assert.equal("error" in result, true);
});

test("accepts only the radar variables", () => {
  const result = credentialsFromEnv({
    SUPABASE_URL: "https://sales.example",
    [RADAR_SUPABASE_URL]: " https://radar.example ",
    [RADAR_SUPABASE_ANON_KEY]: " radar-anon ",
  });
  assert.deepEqual(result, { url: "https://radar.example", anonKey: "radar-anon" });
});

test("reads radar/.env.local and skips a parent .env", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "radar-env-"));
  const app = path.join(root, "radar");
  fs.mkdirSync(app);
  fs.writeFileSync(path.join(root, ".env"), "SUPABASE_URL=https://sales.example\nSUPABASE_PUBLISHABLE_KEY=secret\n");
  fs.writeFileSync(
    path.join(app, "package.json"),
    JSON.stringify({ name: "radar-de-remates" }),
  );
  fs.writeFileSync(
    path.join(app, ".env.local"),
    `${RADAR_SUPABASE_URL}=https://radar.example\n${RADAR_SUPABASE_ANON_KEY}=radar-anon\nSUPABASE_URL=https://sales.example\n`,
  );
  const env = radarEnvFromDirectory(app);
  assert.equal(env[RADAR_SUPABASE_URL], "https://radar.example");
  assert.equal(env[RADAR_SUPABASE_ANON_KEY], "radar-anon");
  assert.equal("SUPABASE_URL" in env, false);
  assert.deepEqual(radarEnvFromDirectory(root), {});
  fs.rmSync(root, { recursive: true, force: true });
});
