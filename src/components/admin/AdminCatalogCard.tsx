import { useMemo, type MouseEvent } from 'react';
import { Layers, Pencil, Trash2 } from 'lucide-react';
import type { CameraRow } from '../../logics/inventory';
import { getSyncedSweepDelay } from '../../logics/inventory/catalogSection.helpers';
import {
    CameraStatusBadge,
    InventoryCodeBadge,
    StatusMicroIcon,
} from './CatalogMicroIcons';

interface AdminCatalogCardProps {
    cam: CameraRow;
    isDark: boolean;
    isBorrowed: boolean;
    isToggling: boolean;
    entranceDelayMs: number;
    sweepGradient: string;
    sweepSyncEpoch: number;
    matteGrain: string;
    consumeWasDragged: () => boolean;
    onOpenStatusPopup: (
        cam: CameraRow,
        e: MouseEvent<HTMLButtonElement>
    ) => void;
    onOpenEdit: (cam: CameraRow, e: MouseEvent<HTMLButtonElement>) => void;
    onDelete: (cam: CameraRow) => void;
}

function CatalogCardSweep({
    sweepGradient,
    syncEpoch,
}: {
    sweepGradient: string;
    syncEpoch: number;
}) {
    const delay = useMemo(() => getSyncedSweepDelay(), [syncEpoch]);

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[1.4rem] [contain:strict] sm:rounded-[1.65rem]"
        >
            <span
                key={syncEpoch}
                style={{
                    background: sweepGradient,
                    animationDelay: delay,
                }}
                className="studio-catalog-light-sweep absolute top-1/2 left-1/2 h-[340px] w-[96px] sm:h-[460px]"
            />
        </div>
    );
}

export default function AdminCatalogCard({
    cam,
    isDark,
    isBorrowed,
    isToggling,
    entranceDelayMs,
    sweepGradient,
    sweepSyncEpoch,
    matteGrain,
    consumeWasDragged,
    onOpenStatusPopup,
    onOpenEdit,
    onDelete,
}: AdminCatalogCardProps) {
    const isMaintenance = cam.status === 'Maintenance';
    const bundleItems = Array.isArray(cam.isi_paket) ? cam.isi_paket : [];
    const bundleCount = bundleItems.length;

    return (
        <article
            style={{
                backgroundImage: matteGrain,
                animation: `studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) ${entranceDelayMs}ms backwards`,
            }}
            className={`studio-catalog-card relative flex h-full flex-col justify-between overflow-hidden rounded-[1.4rem] border px-2.5 py-2 [transform:translateZ(0)] sm:rounded-[1.65rem] sm:p-4 ${
                isDark
                    ? 'border-orange-500/20 bg-[#080707]/88 shadow-[0_4px_14px_-3px_rgba(249,115,22,0.22)] hover:border-orange-500/45'
                    : 'border-stone-300/85 bg-[#f7f5f2]/88 shadow-[0_4px_14px_-3px_rgba(234,88,12,0.13)] hover:border-orange-500/60'
            }`}
        >
            {/* Kilau Diagonal Lurus Paling Depan (Sinkron Timeline Aktif) */}
            <CatalogCardSweep
                sweepGradient={sweepGradient}
                syncEpoch={sweepSyncEpoch}
            />

            <div className="relative z-10">
                {/* Baris Atas: Kode Unit + Stok & Status */}
                <div className="flex items-center justify-between gap-1 sm:gap-2">
                    <div className="shrink-0 whitespace-nowrap">
                        <InventoryCodeBadge
                            code={cam.kode_inventaris}
                            tipe={cam.tipe ?? undefined}
                            isDark={isDark}
                        />
                    </div>

                    <div className="flex shrink-0 items-center gap-1 whitespace-nowrap sm:gap-1.5">
                        <span
                            className={`font-['Space_Grotesk',sans-serif] text-[10px] font-semibold tabular-nums sm:text-[11px] ${
                                isDark ? 'text-neutral-400' : 'text-stone-500'
                            }`}
                        >
                            {cam.stok ?? 1} Unit
                        </span>
                        <span
                            className={`hidden sm:inline ${
                                isDark ? 'text-neutral-600' : 'text-stone-300'
                            }`}
                        >
                            •
                        </span>
                        <div className="shrink-0 whitespace-nowrap">
                            <CameraStatusBadge
                                status={cam.status}
                                isDark={isDark}
                            />
                        </div>
                    </div>
                </div>

                {/* Kotak Gambar Produk (Ringkas di Mode Potret) */}
                <div
                    className={`relative mt-1.5 flex h-[72px] items-center justify-center overflow-hidden rounded-xl border p-1.5 sm:mt-3 sm:h-36 sm:rounded-2xl sm:p-3 ${
                        isDark
                            ? 'border-white/8 bg-[#050505]/90'
                            : 'border-stone-200/90 bg-white/85'
                    }`}
                >
                    <img
                        src={cam.image_url || '/kamera.webp'}
                        alt={cam.nama_barang}
                        draggable={false}
                        loading="lazy"
                        className="h-[58px] w-full object-contain sm:h-28"
                        onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                                '/kamera.webp';
                        }}
                    />

                    {bundleCount > 0 && (
                        <span
                            className={`absolute right-2 bottom-1 inline-flex items-center gap-1 text-[9.5px] font-bold sm:right-2.5 sm:bottom-2.5 sm:text-[10.5px] ${
                                isDark ? 'text-neutral-300' : 'text-stone-700'
                            }`}
                        >
                            <Layers className="h-2.5 w-2.5 text-orange-500 sm:h-3 sm:w-3" />
                            <span>{bundleCount} Item Paket</span>
                        </span>
                    )}
                </div>

                {/* Detail Tipe, Nama & Kondisi */}
                <div className="mt-1.5 sm:mt-3">
                    <span
                        className={`block text-[9.5px] font-bold tracking-wider uppercase sm:text-[10px] ${
                            isDark ? 'text-neutral-400' : 'text-stone-500'
                        }`}
                    >
                        {cam.tipe || 'PERANGKAT STUDIO'}
                    </span>
                    <h2 className="mt-0.5 line-clamp-1 font-['Plus_Jakarta_Sans',sans-serif] text-[13px] font-extrabold tracking-tight sm:text-sm">
                        {cam.nama_barang}
                    </h2>
                    <p
                        className={`mt-0.5 truncate text-[11px] sm:text-xs ${
                            isDark ? 'text-neutral-400' : 'text-stone-500'
                        }`}
                    >
                        Kondisi:{' '}
                        <span
                            className={
                                isDark ? 'text-neutral-300' : 'text-stone-700'
                            }
                        >
                            {cam.kondisi || 'Baik & Siap Pakai'}
                        </span>
                    </p>

                    {bundleCount > 0 && (
                        <p
                            className={`mt-1.5 hidden line-clamp-1 text-[11px] sm:block ${
                                isDark ? 'text-neutral-500' : 'text-stone-500'
                            }`}
                        >
                            Isi: {bundleItems.join(' • ')}
                        </p>
                    )}
                </div>
            </div>

            {/* Baris Tombol Aksi */}
            <div
                className={`relative z-10 mt-2 flex items-center justify-between gap-1.5 border-t pt-2 sm:mt-3.5 sm:gap-2 sm:pt-3 ${
                    isDark ? 'border-white/8' : 'border-stone-300/70'
                }`}
            >
                <button
                    type="button"
                    disabled={cam.status === 'Dipinjam' || isToggling}
                    onClick={(e) => {
                        if (consumeWasDragged()) return;
                        onOpenStatusPopup(cam, e);
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border bg-transparent px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors disabled:cursor-not-allowed sm:px-3 sm:py-1.5 sm:text-xs ${
                        isMaintenance
                            ? isDark
                                ? 'border-emerald-500/40 text-emerald-400 hover:border-emerald-400'
                                : 'border-emerald-500/60 text-emerald-700 hover:border-emerald-600'
                            : isDark
                              ? 'border-white/12 text-neutral-200 hover:border-amber-500/40 hover:text-amber-400'
                              : 'border-stone-300 text-stone-700 hover:border-amber-400 hover:text-amber-700'
                    } ${cam.status === 'Dipinjam' ? 'opacity-45' : ''}`}
                >
                    <StatusMicroIcon
                        status={isMaintenance ? 'Tersedia' : 'Maintenance'}
                        className="h-3 w-3 shrink-0"
                    />
                    <span>{isMaintenance ? 'Set Tersedia' : 'Set Servis'}</span>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                    <button
                        type="button"
                        onClick={(e) => {
                            if (consumeWasDragged()) return;
                            onOpenEdit(cam, e);
                        }}
                        aria-label={`Edit ${cam.nama_barang}`}
                        className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl border transition-colors sm:h-8 sm:w-8 ${
                            isDark
                                ? 'border-white/12 text-neutral-300 hover:border-orange-500/50 hover:text-orange-400'
                                : 'border-stone-300 text-stone-600 hover:border-orange-500 hover:text-orange-600'
                        }`}
                    >
                        <Pencil className="h-3.5 w-3.5" />
                    </button>

                    <button
                        type="button"
                        disabled={isBorrowed}
                        onClick={() => {
                            if (consumeWasDragged()) return;
                            onDelete(cam);
                        }}
                        aria-label={`Hapus ${cam.nama_barang}`}
                        title="Hapus perangkat"
                        className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl border transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8 ${
                            isDark
                                ? 'border-white/12 text-neutral-300 hover:border-rose-500/50 hover:text-rose-400'
                                : 'border-stone-300 text-stone-600 hover:border-rose-400 hover:text-rose-600'
                        }`}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            </div>
        </article>
    );
}
