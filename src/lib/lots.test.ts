import assert from "node:assert/strict";
import test from "node:test";
import { formatAuctionDate, formatCLP } from "./format.ts";
import { filterLots, mapLot, missingLotFieldGroups, tableFromMissingRelation } from "./lots.ts";

test("maps only columns that are present", () => {
  const lot = mapLot(
    {
      id: "abc",
      title: "FH 540",
      brand: "Volvo",
      auction_houses: { name: "Karcal" },
      base_price: 12500000,
      category: "Camión",
      auction_date: "2026-12-20",
      lot_url: "https://ejemplo.cl/lote/1",
    },
    new Map(),
    0,
  );
  assert.equal(lot.title, "FH 540");
  assert.equal(lot.brand, "Volvo");
  assert.equal(lot.model, "");
  assert.equal(lot.auctionHouse, "Karcal");
  assert.equal(lot.basePrice, 12500000);
  assert.equal(lot.lotUrl, "https://ejemplo.cl/lote/1");
  assert.equal(lot.photoUrl, null);
});

test("rejects non-http lot links", () => {
  const lot = mapLot({ id: "1", title: "X", lot_url: "javascript:alert(1)" }, new Map(), 0);
  assert.equal(lot.lotUrl, null);
});

test("filters by text, house, brand and category without accents", () => {
  const lots = [
    mapLot(
      { id: "1", title: "Tolva", brand: "Randon", category: "camion", auction_house: "Karcal" },
      new Map(),
      0,
    ),
    mapLot(
      { id: "2", title: "Excavadora", brand: "Caterpillar", category: "maquinaria", auction_house: "Matus" },
      new Map(),
      1,
    ),
  ];
  const found = filterLots(lots, { text: "excav", house: "matus", brand: "Caterpillar", category: "Maquinaria" });
  assert.equal(found.length, 1);
  assert.equal(found[0]?.title, "Excavadora");
});

test("reports field groups absent from real rows", () => {
  const missing = missingLotFieldGroups([{ id: "1", title: "Solo título" }]);
  assert.ok(missing.some((item) => item.startsWith("foto")));
  assert.ok(!missing.some((item) => item.startsWith("titulo")));
});

test("reads the missing table name from PostgREST", () => {
  assert.equal(
    tableFromMissingRelation("Could not find the table 'public.saved_alerts' in the schema cache"),
    "saved_alerts",
  );
});

test("formats pesos and calendar dates", () => {
  assert.equal(formatCLP(1250000), "$ 1.250.000");
  assert.equal(formatCLP(null), "Sin precio");
  assert.equal(formatAuctionDate("2026-12-20"), "20-12-2026");
});
