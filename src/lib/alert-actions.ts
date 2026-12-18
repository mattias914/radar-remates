"use server";

import { isMissingTableError, tableFromMissingRelation, type AlertValue } from "@/lib/lots";
import { getSupabase } from "@/lib/supabase";

const BLOCKED = new Set(["id", "user_id", "created_at", "updated_at"]);

export type ActionResult = { ok: true } | { ok: false; message: string };

function fail(message: string): ActionResult {
  return { ok: false, message };
}

function readableError(error: { code?: string; message: string }): string {
  if (isMissingTableError(error)) {
    const table = tableFromMissingRelation(error.message) ?? "solicitada";
    return `La tabla public.${table} no existe en este proyecto. No se guardó nada.`;
  }
  if (error.code === "42501" || /row-level security/i.test(error.message)) {
    return "La base rechazó el cambio (seguridad por fila). Hace falta una sesión con permiso sobre esa tabla.";
  }
  return error.message;
}

function cleanValues(values: Record<string, AlertValue>): { values: Record<string, AlertValue> } | { error: string } {
  const entries = Object.entries(values);
  if (entries.length > 40) return { error: "Demasiados campos para guardar." };
  const next: Record<string, AlertValue> = {};
  for (const [key, value] of entries) {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key) || BLOCKED.has(key)) {
      return { error: "Hay un campo que no se puede escribir." };
    }
    if (typeof value === "string") {
      if (value.length > 500) return { error: "Un texto supera los 500 caracteres." };
      next[key] = value;
    } else if (typeof value === "number") {
      if (!Number.isFinite(value)) return { error: "Hay un número inválido." };
      next[key] = value;
    } else if (typeof value === "boolean" || value === null) {
      next[key] = value;
    } else {
      return { error: "Hay un campo con un valor que no es texto, número o sí/no." };
    }
  }
  return { values: next };
}

export async function saveAlert(input: { id?: string; values: Record<string, AlertValue> }): Promise<ActionResult> {
  const supabase = getSupabase();
  if ("error" in supabase) return fail(supabase.error);
  const cleaned = cleanValues(input.values);
  if ("error" in cleaned) return fail(cleaned.error);
  if (Object.keys(cleaned.values).length === 0) {
    return fail("No hay columnas reales para guardar en saved_alerts.");
  }

  if (input.id) {
    if (!/^[0-9a-f-]{8,}$/i.test(input.id) && !/^[A-Za-z0-9_-]{1,80}$/.test(input.id)) {
      return fail("El identificador de la alerta no es válido.");
    }
    const { error, count } = await supabase.client
      .from("saved_alerts")
      .update(cleaned.values, { count: "exact" })
      .eq("id", input.id);
    if (error) return fail(readableError(error));
    if (count === 0) return fail("No se actualizó ninguna alerta. Puede que la fila no sea visible con esta clave.");
    return { ok: true };
  }

  const { error } = await supabase.client.from("saved_alerts").insert(cleaned.values);
  if (error) return fail(readableError(error));
  return { ok: true };
}

export async function deleteAlert(id: string): Promise<ActionResult> {
  if (!id) return fail("Falta el identificador de la alerta.");
  const supabase = getSupabase();
  if ("error" in supabase) return fail(supabase.error);
  const { error, count } = await supabase.client.from("saved_alerts").delete({ count: "exact" }).eq("id", id);
  if (error) return fail(readableError(error));
  if (count === 0) return fail("No se eliminó ninguna alerta.");
  return { ok: true };
}
