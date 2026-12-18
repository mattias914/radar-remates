"use client";

import { useMemo, useState } from "react";
import { AlertsDialog } from "@/components/alerts-dialog";
import { LotCardView } from "@/components/lot-card";
import { CATEGORIES, EMPTY_FILTERS, filterLots, uniqueSorted, type LotFilters } from "@/lib/lots";
import type { DashboardData } from "@/lib/load-dashboard";

export function Dashboard({ data }: { data: DashboardData }) {
  const [filters, setFilters] = useState<LotFilters>(EMPTY_FILTERS);
  const houses = useMemo(() => uniqueSorted(data.lots.map((lot) => lot.auctionHouse)), [data.lots]);
  const brands = useMemo(() => uniqueSorted(data.lots.map((lot) => lot.brand)), [data.lots]);
  const visible = useMemo(() => filterLots(data.lots, filters), [data.lots, filters]);
  const alertNotes = data.notes.filter((note) => note.toLowerCase().includes("saved_alerts"));

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#93a0b5]">
          {data.configError
            ? "Sin conexión a la base de Radar"
            : data.lotsTableReady
              ? `${visible.length} de ${data.lots.length} lotes`
              : "Sin lotes: falta la tabla"}
        </p>
        <AlertsDialog
          alerts={data.alerts}
          columns={data.alertColumns}
          tableReady={data.alertsTableReady}
          notes={alertNotes}
          setupMessage={data.configError}
        />
      </div>

      <form className="mt-4 grid gap-3 rounded-2xl border border-[#2a3344] bg-[#121820]/80 p-4 md:grid-cols-4">
        <label className="grid gap-1 text-sm md:col-span-1">
          <span className="text-[#93a0b5]">Buscar</span>
          <input
            value={filters.text}
            onChange={(event) => setFilters({ ...filters, text: event.target.value })}
            placeholder="Título, marca, modelo…"
            className="rounded-lg border border-[#2a3344] bg-[#090c11] px-3 py-2 text-[#e7edf5] outline-none placeholder:text-[#66758a] focus:border-[#f0b429]"
          />
        </label>
        <SelectFilter
          label="Casa de remate"
          value={filters.house}
          emptyLabel="Todas las casas"
          options={houses}
          onChange={(house) => setFilters({ ...filters, house })}
        />
        <SelectFilter
          label="Marca"
          value={filters.brand}
          emptyLabel="Todas las marcas"
          options={brands}
          onChange={(brand) => setFilters({ ...filters, brand })}
        />
        <label className="grid gap-1 text-sm">
          <span className="text-[#93a0b5]">Categoría</span>
          <select
            value={filters.category}
            onChange={(event) => setFilters({ ...filters, category: event.target.value })}
            className="rounded-lg border border-[#2a3344] bg-[#090c11] px-3 py-2 text-[#e7edf5] outline-none focus:border-[#f0b429]"
          >
            <option value="">Todas las categorías</option>
            {CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </form>

      {data.configError ? (
        <section className="mt-4 rounded-xl border border-[#f0b429]/40 bg-[#f0b429]/10 p-4 text-sm text-[#f6e2b0]">
          <h2 className="font-semibold text-white">Configura el Supabase de Radar</h2>
          <p className="mt-2">{data.configError}</p>
        </section>
      ) : null}

      {data.missingTables.length > 0 ? (
        <section className="mt-4 rounded-xl border border-[#f0b429]/40 bg-[#f0b429]/10 p-4 text-sm text-[#f6e2b0]">
          <h2 className="font-semibold text-white">Tablas que no están en esta base</h2>
          <ul className="mt-2 list-disc pl-5">
            {data.missingTables.map((table) => (
              <li key={table}>
                <code>public.{table}</code>
              </li>
            ))}
          </ul>
          <p className="mt-2">
            No se creó una migración. Cuando esas tablas existan, esta pantalla lee las columnas que vengan
            en cada fila.
          </p>
        </section>
      ) : null}

      {data.missingLotFields.length > 0 ? (
        <section className="mt-4 rounded-xl border border-[#2a3344] p-4 text-sm text-[#c5d0e0]">
          <h2 className="font-semibold text-white">Columnas que no vienen en lots</h2>
          <ul className="mt-2 list-disc pl-5">
            {data.missingLotFields.map((field) => (
              <li key={field}>{field}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {data.notes.filter((note) => !note.toLowerCase().includes("saved_alerts")).length > 0 ? (
        <ul className="mt-4 grid gap-1 text-sm text-[#93a0b5]">
          {data.notes
            .filter((note) => !note.toLowerCase().includes("saved_alerts"))
            .map((note) => (
              <li key={note}>{note}</li>
            ))}
        </ul>
      ) : null}

      {visible.length === 0 && !data.configError ? (
        <p className="mt-8 rounded-2xl border border-dashed border-[#2a3344] px-4 py-10 text-center text-sm text-[#93a0b5]">
          {data.lotsTableReady
            ? data.lots.length === 0
              ? "Todavía no hay lotes publicados."
              : "Ningún lote coincide con los filtros."
            : "No se pueden listar lotes porque falta la tabla public.lots."}
        </p>
      ) : null}
      {visible.length > 0 ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((lot) => (
            <LotCardView key={lot.id} lot={lot} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SelectFilter({
  label,
  value,
  emptyLabel,
  options,
  onChange,
}: {
  label: string;
  value: string;
  emptyLabel: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="text-[#93a0b5]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-lg border border-[#2a3344] bg-[#090c11] px-3 py-2 text-[#e7edf5] outline-none focus:border-[#f0b429]"
      >
        <option value="">{emptyLabel}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
