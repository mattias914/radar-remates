import { Suspense } from "react";
import { Dashboard } from "@/components/dashboard";
import { loadDashboard } from "@/lib/load-dashboard";

function BoardFallback() {
  return (
    <div className="mt-8 grid gap-4" aria-busy="true" aria-live="polite">
      <p className="text-sm text-[#93a0b5]">Cargando lotes…</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="h-72 animate-pulse rounded-2xl border border-[#2a3344] bg-[#121820]" />
        ))}
      </div>
    </div>
  );
}

async function LiveBoard() {
  const data = await loadDashboard();
  return <Dashboard data={data} />;
}

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2a3344] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#f0b429]">Chile</p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-5xl font-semibold tracking-tight text-white">
            Radar de Remates
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#93a0b5]">
            Lotes de camiones, chatarra y maquinaria. Los datos salen de Supabase, de las columnas que
            realmente existen.
          </p>
        </div>
      </header>
      <Suspense fallback={<BoardFallback />}>
        <LiveBoard />
      </Suspense>
    </div>
  );
}
