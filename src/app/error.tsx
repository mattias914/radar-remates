"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="font-[family-name:var(--font-display)] text-4xl text-white">No se pudo abrir el radar</h1>
      <p className="mt-3 text-sm text-[#93a0b5]">Hubo un error al cargar esta pantalla.</p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 rounded-full bg-[#f0b429] px-5 py-2 text-sm font-semibold text-[#1a1203]"
      >
        Reintentar
      </button>
    </div>
  );
}
