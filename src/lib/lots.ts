import { normalizeText, safeHttpUrl } from "./format.ts";

export const CATEGORIES = [
  { value: "camion", label: "Camión" },
  { value: "chatarra", label: "Chatarra" },
  { value: "maquinaria", label: "Maquinaria" },
] as const;

/** Keys the screen will display when a row actually contains one of them. */
export const LOT_FIELD_CANDIDATES = {
  foto: ["photo_url", "image_url", "photo", "image", "imagen_url", "imagen"],
  titulo: ["title", "name", "titulo"],
  marca: ["brand", "marca"],
  modelo: ["model", "modelo"],
  anio: ["year", "anio", "año"],
  categoria: ["category", "categoria", "categoría"],
  estado: ["status", "estado"],
  precio_base: ["base_price", "precio_base", "price", "precio"],
  fecha_remate: ["auction_date", "fecha_remate", "auction_at", "fecha"],
  enlace: ["lot_url", "url", "link"],
  casa_remate: ["auction_house", "casa_remate", "auction_house_name", "casa"],
} as const;

export type LotCard = {
  id: string;
  title: string;
  brand: string;
  model: string;
  year: string;
  category: string;
  status: string;
  basePrice: number | null;
  auctionDate: string | null;
  lotUrl: string | null;
  photoUrl: string | null;
  auctionHouse: string;
};

export type LotFilters = {
  text: string;
  house: string;
  brand: string;
  category: string;
};

export const EMPTY_FILTERS: LotFilters = {
  text: "",
  house: "",
  brand: "",
  category: "",
};

const SYSTEM_KEYS = new Set(["id", "user_id", "created_at", "updated_at"]);

export function tableFromMissingRelation(message: string): string | null {
  const quoted = message.match(/'public\.([a-zA-Z0-9_]+)'/);
  if (quoted?.[1]) return quoted[1];
  const relation = message.match(/relation "public\.([a-zA-Z0-9_]+)"/);
  return relation?.[1] ?? null;
}

export function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === "PGRST205") return true;
  return /could not find the table/i.test(error.message ?? "");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pickString(row: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function pickNumber(row: Record<string, unknown>, keys: readonly string[]): number | null {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value.replace(/\./g, "").replace(",", "."));
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

function nestedHouse(row: Record<string, unknown>): Record<string, unknown> | null {
  const nested = row.auction_houses ?? row.auction_house;
  if (Array.isArray(nested)) return asRecord(nested[0]);
  return asRecord(nested);
}

export function mapLot(row: Record<string, unknown>, houses: Map<string, string>, index: number): LotCard {
  const nested = nestedHouse(row);
  const houseFromNest = nested ? pickString(nested, ["name", "nombre", "title"]) : "";
  const houseId = pickString(row, ["auction_house_id", "casa_remate_id"]);
  const auctionHouse =
    pickString(row, LOT_FIELD_CANDIDATES.casa_remate) || houseFromNest || (houseId ? houses.get(houseId) ?? "" : "");
  const photo = safeHttpUrl(pickString(row, LOT_FIELD_CANDIDATES.foto) || null);
  const lotUrl = safeHttpUrl(pickString(row, LOT_FIELD_CANDIDATES.enlace) || null);
  const id = pickString(row, ["id"]) || `lote-${index}`;
  const date = pickString(row, LOT_FIELD_CANDIDATES.fecha_remate);

  return {
    id,
    title: pickString(row, LOT_FIELD_CANDIDATES.titulo) || "Lote sin título",
    brand: pickString(row, LOT_FIELD_CANDIDATES.marca),
    model: pickString(row, LOT_FIELD_CANDIDATES.modelo),
    year: pickString(row, LOT_FIELD_CANDIDATES.anio),
    category: pickString(row, LOT_FIELD_CANDIDATES.categoria),
    status: pickString(row, LOT_FIELD_CANDIDATES.estado),
    basePrice: pickNumber(row, LOT_FIELD_CANDIDATES.precio_base),
    auctionDate: date || null,
    lotUrl,
    photoUrl: photo,
    auctionHouse,
  };
}

export function missingLotFieldGroups(rows: Record<string, unknown>[]): string[] {
  if (rows.length === 0) return [];
  const present = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) present.add(key);
    const nested = nestedHouse(row);
    if (nested) {
      for (const key of Object.keys(nested)) present.add(`auction_houses.${key}`);
    }
  }
  const missing: string[] = [];
  for (const [field, keys] of Object.entries(LOT_FIELD_CANDIDATES)) {
    const found = keys.some((key) => present.has(key));
    const houseEmbedded = field === "casa_remate" && [...present].some((key) => key.startsWith("auction_houses."));
    if (!found && !houseEmbedded) missing.push(`${field} (${keys.join(", ")})`);
  }
  return missing;
}

export function categoryLabel(value: string): string {
  const match = CATEGORIES.find((item) => normalizeText(item.value) === normalizeText(value));
  if (match) return match.label;
  if (!value) return "Sin categoría";
  return value;
}

export function filterLots(lots: LotCard[], filters: LotFilters): LotCard[] {
  const text = normalizeText(filters.text);
  const house = normalizeText(filters.house);
  const brand = normalizeText(filters.brand);
  const category = normalizeText(filters.category);

  return lots
    .filter((lot) => {
      if (house && normalizeText(lot.auctionHouse) !== house) return false;
      if (brand && normalizeText(lot.brand) !== brand) return false;
      if (category && normalizeText(lot.category) !== category) return false;
      if (!text) return true;
      const haystack = normalizeText(
        [lot.title, lot.brand, lot.model, lot.year, lot.category, lot.status, lot.auctionHouse].join(" "),
      );
      return haystack.includes(text);
    })
    .slice()
    .sort((a, b) => {
      const left = a.auctionDate ? Date.parse(a.auctionDate) : Number.POSITIVE_INFINITY;
      const right = b.auctionDate ? Date.parse(b.auctionDate) : Number.POSITIVE_INFINITY;
      const aTime = Number.isNaN(left) ? Number.POSITIVE_INFINITY : left;
      const bTime = Number.isNaN(right) ? Number.POSITIVE_INFINITY : right;
      if (aTime !== bTime) return aTime - bTime;
      return a.title.localeCompare(b.title, "es");
    });
}

export function uniqueSorted(values: string[]): string[] {
  const seen = new Map<string, string>();
  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed) continue;
    const key = normalizeText(trimmed);
    if (!seen.has(key)) seen.set(key, trimmed);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "es"));
}

export type AlertValue = string | number | boolean | null;

export type AlertRow = {
  id: string;
  values: Record<string, AlertValue>;
};

export function alertColumns(rows: Record<string, unknown>[]): string[] {
  const columns: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (SYSTEM_KEYS.has(key) || seen.has(key)) continue;
      const value = row[key];
      if (value !== null && typeof value === "object") continue;
      seen.add(key);
      columns.push(key);
    }
  }
  return columns;
}

export function toAlertRow(row: Record<string, unknown>, index: number): AlertRow | null {
  const id = pickString(row, ["id"]);
  if (!id) return null;
  const values: Record<string, AlertValue> = {};
  for (const key of Object.keys(row)) {
    if (SYSTEM_KEYS.has(key)) continue;
    const value = row[key];
    if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      values[key] = value;
    }
  }
  if (Object.keys(values).length === 0 && index < 0) return { id, values };
  return { id, values };
}

export function blankAlert(columns: string[], sample: AlertRow | undefined): Record<string, AlertValue> {
  const values: Record<string, AlertValue> = {};
  for (const column of columns) {
    const current = sample?.values[column];
    if (typeof current === "number") values[column] = null;
    else if (typeof current === "boolean") values[column] = false;
    else values[column] = "";
  }
  return values;
}
