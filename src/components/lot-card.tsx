"use client";

import { useState } from "react";
import { formatAuctionDate, formatCLP } from "@/lib/format";
import { categoryLabel, type LotCard } from "@/lib/lots";

const CATEGORY_TONE: Record<string, string> = {
  camion: "bg-sky-400/15 text-sky-200",
  chatarra: "bg-orange-400/15 text-orange-200",
  maquinaria: "bg-emerald-400/15 text-emerald-200",
};

export function LotCardView({ lot }: { lot: LotCard }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const tone = CATEGORY_TONE[lot.category.trim().toLowerCase()] ?? "bg-white/10 text-[#d5deea]";
  const showPhoto = lot.photoUrl && !photoFailed;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-[#2a3344] bg-[#121820] shadow-[0_20px_50px_rgba(0,0,0,0.25)]">
      <div className="relative aspect-[16/10] bg-[#0d1218]">
        {showPhoto ? (
          // Remote lot photos are arbitrary house URLs, not files in this app.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={lot.photoUrl ?? ""}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <div className="flex h-full items-end bg-[linear-gradient(145deg,#1a2330,#0d1218)] p-4">
            <span className="font-[family-name:var(--font-display)] text-3xl tracking-wide text-white/30">
              {categoryLabel(lot.category)}
            </span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
            {categoryLabel(lot.category)}
          </span>
          <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs font-medium text-[#c5d0e0]">
            {lot.status || "Sin estado"}
          </span>
        </div>
        <h2 className="text-lg font-semibold leading-snug text-white">{lot.title}</h2>
        <p className="text-sm text-[#93a0b5]">
          {[lot.brand || "Sin marca", lot.model || "Sin modelo", lot.year || "Sin año"].join(" · ")}
        </p>
        <dl className="mt-auto grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs uppercase tracking-wide text-[#93a0b5]">Casa de remate</dt>
            <dd className="mt-1 text-[#e7edf5]">{lot.auctionHouse || "Sin casa"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-[#93a0b5]">Fecha</dt>
            <dd className="mt-1 text-[#e7edf5]">{formatAuctionDate(lot.auctionDate)}</dd>
          </div>
        </dl>
        <div className="flex items-center justify-between gap-3 border-t border-[#2a3344] pt-3">
          <p className="font-[family-name:var(--font-display)] text-3xl tracking-wide text-[#f0b429]">
            {formatCLP(lot.basePrice)}
          </p>
          {lot.lotUrl ? (
            <a
              href={lot.lotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#121820] hover:bg-[#f0b429]"
            >
              Ver lote
            </a>
          ) : (
            <span className="rounded-full border border-[#2a3344] px-4 py-2 text-sm text-[#93a0b5]">Sin enlace</span>
          )}
        </div>
      </div>
    </article>
  );
}
