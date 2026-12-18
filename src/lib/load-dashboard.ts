import { connection } from "next/server";
import {
  alertColumns,
  isMissingTableError,
  mapLot,
  missingLotFieldGroups,
  tableFromMissingRelation,
  toAlertRow,
  type AlertRow,
  type LotCard,
} from "@/lib/lots";
import { getSupabase } from "@/lib/supabase";

export type DashboardData = {
  lots: LotCard[];
  alerts: AlertRow[];
  alertColumns: string[];
  missingTables: string[];
  missingLotFields: string[];
  notes: string[];
  configError: string | null;
  lotsTableReady: boolean;
  alertsTableReady: boolean;
};

const EMPTY: DashboardData = {
  lots: [],
  alerts: [],
  alertColumns: [],
  missingTables: [],
  missingLotFields: [],
  notes: [],
  configError: null,
  lotsTableReady: false,
  alertsTableReady: false,
};

type DbError = { code?: string; message: string; details?: string } | null;

function rememberMissing(target: Set<string>, error: DbError) {
  if (!isMissingTableError(error) || !error) return;
  const table = tableFromMissingRelation(error.message);
  if (table) target.add(table);
}

function asRows(data: unknown): Record<string, unknown>[] {
  if (!Array.isArray(data)) return [];
  return data.filter(
    (row): row is Record<string, unknown> => !!row && typeof row === "object" && !Array.isArray(row),
  );
}

export async function loadDashboard(): Promise<DashboardData> {
  await connection();
  const supabase = getSupabase();
  if ("error" in supabase) {
    return { ...EMPTY, configError: supabase.error };
  }
  const client = supabase.client;
  const missing = new Set<string>();
  const notes: string[] = [];

  const [lotsEmbed, housesProbe, alertsProbe] = await Promise.all([
    client.from("lots").select("*, auction_houses(*)").limit(200),
    client.from("auction_houses").select("*").limit(500),
    client.from("saved_alerts").select("*").limit(200),
  ]);

  rememberMissing(missing, lotsEmbed.error as DbError);
  rememberMissing(missing, housesProbe.error as DbError);
  rememberMissing(missing, alertsProbe.error as DbError);

  let lotRows: Record<string, unknown>[] = [];
  const houseRows = housesProbe.error ? [] : asRows(housesProbe.data);
  const houses = new Map<string, string>();
  for (const row of houseRows) {
    const id = typeof row.id === "string" ? row.id : "";
    const name =
      (typeof row.name === "string" && row.name) ||
      (typeof row.nombre === "string" && row.nombre) ||
      "";
    if (id && name) houses.set(id, name);
  }

  const embedError = lotsEmbed.error as DbError;
  const embedMissingTable = tableFromMissingRelation(embedError?.message ?? "");
  if (!embedError) {
    lotRows = asRows(lotsEmbed.data);
  } else if (embedMissingTable !== "lots") {
    const plain = await client.from("lots").select("*").limit(200);
    if (plain.error) {
      if (isMissingTableError(plain.error as DbError)) rememberMissing(missing, plain.error as DbError);
      else notes.push(plain.error.message);
    } else {
      lotRows = asRows(plain.data);
      if (embedMissingTable !== "auction_houses") {
        notes.push(
          "lots y auction_houses no tienen una relación que PostgREST pueda unir. Las casas se cruzan por id cuando ambas filas lo traen.",
        );
      }
    }
  }

  if (housesProbe.error && !isMissingTableError(housesProbe.error as DbError)) {
    notes.push(housesProbe.error.message);
  }

  if (lotRows.length === 200) notes.push("Se muestran como máximo 200 lotes.");
  if (!missing.has("lots") && lotRows.length === 0 && !lotsEmbed.error) {
    notes.push("La tabla lots existe y no tiene filas, así que no se pueden confirmar sus columnas.");
  }

  const alertRows = alertsProbe.error ? [] : asRows(alertsProbe.data);
  const alerts = alertRows.flatMap((row, index) => {
    const alert = toAlertRow(row, index);
    return alert ? [alert] : [];
  });

  if (!missing.has("saved_alerts") && alertsProbe.error) {
    notes.push(alertsProbe.error.message);
  }
  if (!missing.has("saved_alerts") && !alertsProbe.error && alertRows.length === 0) {
    notes.push("La tabla saved_alerts existe y no tiene filas. Sin una fila no hay columnas reales para el formulario.");
  }

  return {
    lots: lotRows.map((row, index) => mapLot(row, houses, index)),
    alerts,
    alertColumns: alertColumns(alertRows),
    missingTables: [...missing].sort(),
    missingLotFields: missing.has("lots") ? [] : missingLotFieldGroups(lotRows),
    notes,
    configError: null,
    lotsTableReady: !missing.has("lots"),
    alertsTableReady: !missing.has("saved_alerts"),
  };
}
