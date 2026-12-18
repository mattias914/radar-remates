"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { deleteAlert, saveAlert } from "@/lib/alert-actions";
import { CATEGORIES, blankAlert, type AlertRow, type AlertValue } from "@/lib/lots";

type Draft = {
  id?: string;
  values: Record<string, AlertValue>;
};

export function AlertsDialog({
  alerts,
  columns,
  tableReady,
  notes,
  setupMessage,
}: {
  alerts: AlertRow[];
  columns: string[];
  tableReady: boolean;
  notes: string[];
  setupMessage?: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const sample = alerts[0];

  function startCreate() {
    setMessage(null);
    setDraft({ values: blankAlert(columns, sample) });
  }

  function startEdit(alert: AlertRow) {
    setMessage(null);
    setDraft({ id: alert.id, values: { ...alert.values } });
  }

  async function onSave() {
    if (!draft) return;
    setPending(true);
    setMessage(null);
    const result = await saveAlert({ id: draft.id, values: draft.values });
    setPending(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setDraft(null);
    setMessage(draft.id ? "Alerta actualizada." : "Alerta creada.");
    router.refresh();
  }

  async function onDelete(id: string) {
    if (!window.confirm("¿Eliminar esta alerta?")) return;
    setPending(true);
    setMessage(null);
    const result = await deleteAlert(id);
    setPending(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    if (draft?.id === id) setDraft(null);
    setMessage("Alerta eliminada.");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full border border-[#f0b429] px-4 py-2 text-sm font-semibold text-[#f0b429] hover:bg-[#f0b429] hover:text-[#1a1203]"
      >
        Alertas{alerts.length > 0 ? ` (${alerts.length})` : ""}
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="alerts-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#2a3344] bg-[#10151c] p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="alerts-title" className="font-[family-name:var(--font-display)] text-3xl text-white">
                  Alertas guardadas
                </h2>
                <p className="mt-1 text-sm text-[#93a0b5]">
                  {setupMessage
                    ? "Primero conecta el proyecto de Supabase de Radar."
                    : tableReady
                      ? "Crear y editar filas de saved_alerts."
                      : "No se puede guardar nada hasta que exista la tabla."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full px-3 py-1 text-sm text-[#93a0b5] hover:bg-white/5 hover:text-white"
              >
                Cerrar
              </button>
            </div>

            {setupMessage ? (
              <p className="mt-4 rounded-xl border border-[#f0b429]/40 bg-[#f0b429]/10 p-3 text-sm text-[#f6e2b0]">
                {setupMessage}
              </p>
            ) : !tableReady ? (
              <p className="mt-4 rounded-xl border border-[#f0b429]/40 bg-[#f0b429]/10 p-3 text-sm text-[#f6e2b0]">
                No existe la tabla public.saved_alerts, así que no hay columnas para crear o editar.
              </p>
            ) : columns.length === 0 ? (
              <p className="mt-4 rounded-xl border border-[#2a3344] p-3 text-sm text-[#c5d0e0]">
                La tabla está vacía y la API no entrega la lista de columnas. Cuando exista una fila, el
                formulario usa esas columnas.
              </p>
            ) : (
              <div className="mt-4 grid gap-3">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={startCreate}
                    className="rounded-full bg-[#f0b429] px-4 py-2 text-sm font-semibold text-[#1a1203]"
                  >
                    Nueva alerta
                  </button>
                </div>
                {alerts.length === 0 ? (
                  <p className="text-sm text-[#93a0b5]">Todavía no hay alertas.</p>
                ) : (
                  <ul className="grid gap-2">
                    {alerts.map((alert) => (
                      <li
                        key={alert.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2a3344] px-3 py-2"
                      >
                        <p className="text-sm text-[#e7edf5]">
                          {Object.entries(alert.values)
                            .slice(0, 3)
                            .map(([key, value]) => `${key}: ${String(value ?? "—")}`)
                            .join(" · ") || alert.id}
                        </p>
                        <span className="flex gap-2">
                          <button type="button" className="text-sm text-[#f0b429]" onClick={() => startEdit(alert)}>
                            Editar
                          </button>
                          <button
                            type="button"
                            className="text-sm text-[#f07167]"
                            disabled={pending}
                            onClick={() => onDelete(alert.id)}
                          >
                            Eliminar
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {draft ? (
                  <form
                    className="grid gap-3 rounded-xl border border-[#2a3344] p-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void onSave();
                    }}
                  >
                    <p className="text-sm font-semibold text-white">{draft.id ? "Editar alerta" : "Nueva alerta"}</p>
                    {columns.map((column) => (
                      <label key={column} className="grid gap-1 text-sm">
                        <span className="text-[#93a0b5]">{column}</span>
                        <AlertField
                          column={column}
                          value={draft.values[column] ?? ""}
                          sample={sample?.values[column]}
                          onChange={(value) =>
                            setDraft({ ...draft, values: { ...draft.values, [column]: value } })
                          }
                        />
                      </label>
                    ))}
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={pending}
                        className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#121820] disabled:opacity-50"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDraft(null)}
                        className="rounded-full px-4 py-2 text-sm text-[#93a0b5]"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : null}
              </div>
            )}

            {notes.length > 0 ? (
              <ul className="mt-4 grid gap-1 text-xs text-[#93a0b5]">
                {notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : null}
            {message ? <p className="mt-3 text-sm text-[#f6e2b0]">{message}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

function AlertField({
  column,
  value,
  sample,
  onChange,
}: {
  column: string;
  value: AlertValue;
  sample: AlertValue | undefined;
  onChange: (value: AlertValue) => void;
}) {
  if (typeof sample === "boolean" || typeof value === "boolean") {
    return (
      <input
        type="checkbox"
        checked={value === true}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 accent-[#f0b429]"
      />
    );
  }
  if (column === "category" || column === "categoria") {
    const current = typeof value === "string" ? value : "";
    return (
      <select
        value={current}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-lg border border-[#2a3344] bg-[#090c11] px-3 py-2 text-[#e7edf5]"
      >
        <option value="">Sin categoría</option>
        {CATEGORIES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
        {current && !CATEGORIES.some((item) => item.value === current) ? (
          <option value={current}>{current}</option>
        ) : null}
      </select>
    );
  }
  if (typeof sample === "number" || typeof value === "number") {
    return (
      <input
        inputMode="numeric"
        value={value ?? ""}
        onChange={(event) => {
          const raw = event.target.value.trim();
          if (!raw) {
            onChange(null);
            return;
          }
          const parsed = Number(raw);
          onChange(Number.isFinite(parsed) ? parsed : raw);
        }}
        className="rounded-lg border border-[#2a3344] bg-[#090c11] px-3 py-2 text-[#e7edf5]"
      />
    );
  }
  return (
    <input
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      className="rounded-lg border border-[#2a3344] bg-[#090c11] px-3 py-2 text-[#e7edf5]"
    />
  );
}
