import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { Camera, Plus, RotateCcw, Search, X } from 'lucide-react';
import {
    useInventoryCatalog,
    type CameraFormValues,
    type CameraRow,
    type ModalAnchorOffset,
} from '../../logics/inventory';
import {
    CATEGORY_TABS,
    MATTE_GRAIN_DARK,
    MATTE_GRAIN_LIGHT,
    STATUS_TABS,
    computeButtonAnchorOffset,
    matchesCatalogCategory,
    setSweepClockPaused,
    type CategoryFilter,
    type StatusFilter,
} from '../../logics/inventory/catalogSection.helpers';
import AdminBoundedCardDeck from './AdminBoundedCardDeck';
import AdminCatalogCard from './AdminCatalogCard';
import AdminCatalogFormModal from './AdminCatalogFormModal';
import AdminStatusConditionModal from './AdminStatusConditionModal';
import { StatusMicroIcon } from './CatalogMicroIcons';

interface AdminCatalogSectionProps {
    isDark: boolean;
}

function RasterResetIconButton({
    isDark,
    onClick,
    title = 'Reset filter',
}: {
    isDark: boolean;
    onClick: () => void;
    title?: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={title}
            aria-label={title}
            className={`relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-colors active:scale-95 ${
                isDark
                    ? 'border-orange-500/35 bg-orange-500/10 text-orange-400 hover:border-orange-500/70 hover:text-orange-300'
                    : 'border-orange-500/40 bg-orange-500/10 text-orange-600 hover:border-orange-500 hover:text-orange-700'
            }`}
        >
            <span
                aria-hidden="true"
                className="studio-raster-sweep pointer-events-none absolute inset-y-0 left-1/2 w-[5px] -translate-x-1/2 bg-gradient-to-r from-transparent via-orange-300/75 to-transparent"
            />
            <RotateCcw className="studio-raster-icon relative z-10 h-3.5 w-3.5" />
        </button>
    );
}

export default function AdminCatalogSection({
    isDark,
}: AdminCatalogSectionProps) {
    const {
        cameras,
        activeLoanCameraIds,
        isLoading,
        isFormModalOpen,
        editingCamera,
        statusModalCamera,
        modalOrigin,
        isSaving,
        togglingId,
        openCreateModal,
        openEditModal,
        closeFormModal,
        openStatusModal,
        closeStatusModal,
        suggestCode,
        saveCamera,
        confirmStatusAndCondition,
        deleteCamera,
    } = useInventoryCatalog();

    const [categoryFilter, setCategoryFilter] =
        useState<CategoryFilter>('Semua Alat');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('Semua');
    const [searchQuery, setSearchQuery] = useState('');
    const [localOriginOffset, setLocalOriginOffset] =
        useState<ModalAnchorOffset>({ dx: 0, dy: 0 });
    const [sweepSyncEpoch, setSweepSyncEpoch] = useState(0);

    const isAnyModalOpen = isFormModalOpen || Boolean(statusModalCamera);

    useEffect(() => {
        setSweepClockPaused(isAnyModalOpen);
        if (!isAnyModalOpen) {
            setSweepSyncEpoch((prev) => prev + 1);
        }
    }, [isAnyModalOpen]);

    const hasActiveFilter =
        categoryFilter !== 'Semua Alat' ||
        statusFilter !== 'Semua' ||
        searchQuery.trim().length > 0;

    const handleResetFilters = () => {
        setCategoryFilter('Semua Alat');
        setStatusFilter('Semua');
        setSearchQuery('');
    };

    const stats = useMemo(() => {
        let totalUnits = 0;
        let availableUnits = 0;
        let borrowedUnits = 0;
        let maintenanceUnits = 0;

        for (const cam of cameras) {
            const qty = Math.max(1, cam.stok ?? 1);
            totalUnits += qty;
            if (cam.status === 'Dipinjam') {
                borrowedUnits += qty;
            } else if (cam.status === 'Maintenance') {
                maintenanceUnits += qty;
            } else {
                availableUnits += qty;
            }
        }

        return {
            jenisCount: cameras.length,
            totalUnits,
            availableUnits,
            borrowedUnits,
            maintenanceUnits,
        };
    }, [cameras]);

    const filteredCameras = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return cameras.filter((cam) => {
            if (!matchesCatalogCategory(cam, categoryFilter)) return false;
            if (statusFilter !== 'Semua' && cam.status !== statusFilter) {
                return false;
            }
            if (!q) return true;

            const inName = (cam.nama_barang || '').toLowerCase().includes(q);
            const inCode = (cam.kode_inventaris || '')
                .toLowerCase()
                .includes(q);
            const inType = (cam.tipe || '').toLowerCase().includes(q);
            const inBundle = Array.isArray(cam.isi_paket)
                ? cam.isi_paket.some((item) =>
                      String(item).toLowerCase().includes(q)
                  )
                : false;
            return inName || inCode || inType || inBundle;
        });
    }, [cameras, categoryFilter, statusFilter, searchQuery]);

    const handleOpenCreate = (e: MouseEvent<HTMLButtonElement>) => {
        const triggerEl = e.currentTarget;
        setLocalOriginOffset(computeButtonAnchorOffset(triggerEl));
        openCreateModal(triggerEl);
    };

    const handleOpenEdit = (
        cam: CameraRow,
        e: MouseEvent<HTMLButtonElement>
    ) => {
        const triggerEl = e.currentTarget;
        setLocalOriginOffset(computeButtonAnchorOffset(triggerEl));
        openEditModal(cam, triggerEl);
    };

    const handleOpenStatusPopup = (
        cam: CameraRow,
        e: MouseEvent<HTMLButtonElement>
    ) => {
        if (cam.status === 'Dipinjam' || togglingId === cam.id) return;
        const triggerEl = e.currentTarget;
        setLocalOriginOffset(computeButtonAnchorOffset(triggerEl));
        openStatusModal(cam, triggerEl);
    };

    const handleSubmitForm = async (
        values: CameraFormValues,
        pendingFile: File | null
    ): Promise<boolean> => {
        return await saveCamera(values, pendingFile);
    };

    const matteGrain = isDark ? MATTE_GRAIN_DARK : MATTE_GRAIN_LIGHT;

    const cardSurface = isDark
        ? 'border-orange-500/20 bg-[#080707]/88 text-neutral-100 shadow-[0_4px_14px_-3px_rgba(249,115,22,0.22)] [transform:translateZ(0)]'
        : 'border-stone-300/85 bg-[#f7f5f2]/88 text-stone-900 shadow-[0_4px_14px_-3px_rgba(234,88,12,0.13)] [transform:translateZ(0)]';

    const sweepGradient = isDark
        ? 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.52) 50%, rgba(255,255,255,0) 100%)'
        : 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.88) 50%, rgba(255,255,255,0) 100%)';

    const cameraIndexById = useMemo(
        () => new Map(filteredCameras.map((cam, idx) => [cam.id, idx])),
        [filteredCameras]
    );

    const effectiveOriginOffset = modalOrigin ?? localOriginOffset;

    return (
        <section className="space-y-3.5">
            <style>{`
                @keyframes studioSectionEnter {
                    0% {
                        opacity: 0;
                        transform: translate3d(0, 18px, 0);
                    }
                    100% {
                        opacity: 1;
                        transform: translate3d(0, 0, 0);
                    }
                }
            `}</style>

            {/* Kartu Gabungan: Header, Statistik Katalog & Kontrol Filter */}
            <div
                style={{
                    backgroundImage: matteGrain,
                    animation:
                        'studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) 0ms backwards',
                }}
                className={`rounded-[1.65rem] border p-5 ${cardSurface}`}
            >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-orange-500/25 bg-orange-500/12 text-orange-500">
                            <Camera className="h-4 w-4" />
                        </div>
                        <div>
                            <h1 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-extrabold tracking-tight sm:text-lg">
                                Katalog Inventaris Studio
                            </h1>
                            <p
                                className={`mt-0.5 text-xs leading-relaxed ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                Kelola unit kamera, lensa, paket bundling, serta
                                status kelayakan alat lab.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-500 active:scale-[0.99]"
                    >
                        <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                        <span>Tambah Alat</span>
                    </button>
                </div>

                {/* Baris Statistik Ringkas */}
                <div
                    className={`mt-4 grid grid-cols-4 divide-x border-t pt-3.5 ${
                        isDark
                            ? 'divide-white/10 border-white/8'
                            : 'divide-stone-300/80 border-stone-300/70'
                    }`}
                >
                    <div className="pr-2">
                        <span
                            className={`block text-[10px] font-bold tracking-wider uppercase ${
                                isDark ? 'text-neutral-400' : 'text-stone-500'
                            }`}
                        >
                            TOTAL
                        </span>
                        <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                            {stats.jenisCount} Jenis ({stats.totalUnits} Unit)
                        </p>
                    </div>

                    <div className="px-2.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-emerald-500 uppercase">
                            <StatusMicroIcon
                                status="Tersedia"
                                className="h-2.5 w-2.5 shrink-0"
                            />
                            <span>TERSEDIA</span>
                        </span>
                        <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                            {stats.availableUnits}
                        </p>
                    </div>

                    <div className="px-2.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-orange-500 uppercase">
                            <StatusMicroIcon
                                status="Dipinjam"
                                className="h-2.5 w-2.5 shrink-0"
                            />
                            <span>DIPINJAM</span>
                        </span>
                        <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                            {stats.borrowedUnits}
                        </p>
                    </div>

                    <div className="pl-2.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-amber-500 uppercase">
                            <StatusMicroIcon
                                status="Maintenance"
                                className="h-2.5 w-2.5 shrink-0"
                            />
                            <span>SERVIS</span>
                        </span>
                        <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                            {stats.maintenanceUnits}
                        </p>
                    </div>
                </div>

                {/* Area Filter */}
                <div
                    className={`mt-4 border-t pt-3.5 ${
                        isDark ? 'border-white/8' : 'border-stone-300/70'
                    }`}
                >
                    <div
                        className={`custom-scrollbar flex items-center gap-4 overflow-x-auto border-b pb-2.5 ${
                            isDark ? 'border-white/8' : 'border-stone-300/70'
                        }`}
                    >
                        {CATEGORY_TABS.map((tab) => {
                            const active = categoryFilter === tab;
                            return (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => setCategoryFilter(tab)}
                                    className={`relative shrink-0 cursor-pointer pb-1 text-xs font-bold transition-colors ${
                                        active
                                            ? 'text-orange-500'
                                            : isDark
                                              ? 'text-neutral-400 hover:text-neutral-200'
                                              : 'text-stone-500 hover:text-stone-900'
                                    }`}
                                >
                                    <span>{tab}</span>
                                    {active && (
                                        <span className="absolute right-0 -bottom-[11px] left-0 h-[2px] rounded-full bg-orange-500" />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                        <div className="relative w-[210px] max-w-full">
                            <Search
                                className={`pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 ${
                                    isDark
                                        ? 'text-neutral-500'
                                        : 'text-stone-400'
                                }`}
                            />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari nama, kode, isi paket..."
                                className={`w-full rounded-full border py-1.5 pl-8 text-xs font-medium transition-colors focus:border-orange-500 focus:outline-none ${
                                    searchQuery ? 'pr-7' : 'pr-3.5'
                                } ${
                                    isDark
                                        ? 'border-white/10 bg-[#050505]/90 text-neutral-100 placeholder:text-neutral-500'
                                        : 'border-stone-300/80 bg-white/90 text-stone-900 placeholder:text-stone-400'
                                }`}
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    aria-label="Hapus pencarian"
                                    className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-neutral-400 hover:text-orange-500"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        {hasActiveFilter && (
                            <RasterResetIconButton
                                isDark={isDark}
                                onClick={handleResetFilters}
                            />
                        )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-y-1">
                        {STATUS_TABS.map((st, idx) => {
                            const active = statusFilter === st;
                            return (
                                <div
                                    key={st}
                                    className="inline-flex items-center"
                                >
                                    {idx > 0 && (
                                        <span
                                            aria-hidden="true"
                                            className={`mx-2.5 h-3 w-[1px] ${
                                                isDark
                                                    ? 'bg-white/15'
                                                    : 'bg-stone-300'
                                            }`}
                                        />
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setStatusFilter(st)}
                                        className={`inline-flex cursor-pointer items-center gap-1.5 py-1 text-xs font-bold transition-colors ${
                                            active
                                                ? 'text-orange-500'
                                                : isDark
                                                  ? 'text-neutral-400 hover:text-neutral-200'
                                                  : 'text-stone-500 hover:text-stone-900'
                                        }`}
                                    >
                                        {st !== 'Semua' && (
                                            <StatusMicroIcon
                                                status={st}
                                                className="h-3 w-3 shrink-0"
                                            />
                                        )}
                                        <span>{st}</span>
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Grid Kartu Inventaris (2 Baris) */}
            {isLoading ? (
                <div className="flex flex-wrap justify-center gap-3 sm:gap-3.5">
                    {[1, 2, 3, 4].map((n) => (
                        <div
                            key={n}
                            style={{
                                backgroundImage: matteGrain,
                                animation: `studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) ${90 + (n - 1) * 55}ms backwards`,
                            }}
                            className={`w-[calc(50%-7px)] animate-pulse rounded-[1.4rem] border p-2.5 sm:rounded-[1.65rem] sm:p-4 md:w-[calc(25%-11px)] ${cardSurface}`}
                        >
                            <div className="flex justify-between">
                                <div className="h-4 w-16 rounded bg-orange-500/15" />
                                <div className="h-4 w-20 rounded bg-emerald-500/15" />
                            </div>
                            <div
                                className={`mt-2 h-24 rounded-xl sm:mt-3 sm:h-36 sm:rounded-2xl ${
                                    isDark ? 'bg-white/5' : 'bg-stone-200/70'
                                }`}
                            />
                            <div
                                className={`mt-2 h-3 w-24 rounded sm:mt-3 ${
                                    isDark ? 'bg-white/8' : 'bg-stone-200'
                                }`}
                            />
                            <div
                                className={`mt-1.5 h-4 w-32 rounded ${
                                    isDark ? 'bg-white/10' : 'bg-stone-200'
                                }`}
                            />
                        </div>
                    ))}
                </div>
            ) : (
                <AdminBoundedCardDeck
                    items={filteredCameras}
                    variant="4x2"
                    resetKey={`${categoryFilter}-${statusFilter}-${searchQuery}`}
                    isPaused={isAnyModalOpen}
                    isDark={isDark}
                    getItemKey={(cam) => cam.id}
                    emptyState={
                        <div
                            style={{
                                backgroundImage: matteGrain,
                                animation:
                                    'studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) 90ms backwards',
                            }}
                            className={`flex flex-col items-center justify-center rounded-[1.65rem] border px-5 py-10 text-center ${cardSurface}`}
                        >
                            <Camera className="h-7 w-7 text-orange-500/75" />
                            <p className="mt-2 text-sm font-bold">
                                Perangkat tidak ditemukan
                            </p>
                            <p
                                className={`mt-1 max-w-xs text-xs ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                Tidak ada alat yang cocok dengan filter kategori
                                atau kata kunci saat ini.
                            </p>
                            {hasActiveFilter && (
                                <div className="mt-3.5">
                                    <RasterResetIconButton
                                        isDark={isDark}
                                        onClick={handleResetFilters}
                                    />
                                </div>
                            )}
                        </div>
                    }
                    renderItem={(cam, renderKey, consumeWasDragged) => {
                        const isBorrowed =
                            cam.status === 'Dipinjam' ||
                            activeLoanCameraIds.has(cam.id);
                        const cardIdx = cameraIndexById.get(cam.id) ?? 0;
                        const entranceDelayMs = 90 + Math.min(cardIdx, 7) * 55;

                        return (
                            <AdminCatalogCard
                                key={renderKey}
                                cam={cam}
                                isDark={isDark}
                                isBorrowed={isBorrowed}
                                isToggling={togglingId === cam.id}
                                entranceDelayMs={entranceDelayMs}
                                sweepGradient={sweepGradient}
                                sweepSyncEpoch={sweepSyncEpoch}
                                matteGrain={matteGrain}
                                consumeWasDragged={consumeWasDragged}
                                onOpenStatusPopup={handleOpenStatusPopup}
                                onOpenEdit={handleOpenEdit}
                                onDelete={(target) => void deleteCamera(target)}
                            />
                        );
                    }}
                />
            )}

            {/* Modal Tambah / Edit Perangkat */}
            <AdminCatalogFormModal
                isOpen={isFormModalOpen}
                isDark={isDark}
                editingCamera={editingCamera}
                originOffset={effectiveOriginOffset}
                isSaving={isSaving}
                onClose={closeFormModal}
                onSuggestCode={suggestCode}
                onSubmit={handleSubmitForm}
            />

            {/* Pop-Up Mini Ubah Status & Keterangan Kondisi Fisik */}
            <AdminStatusConditionModal
                camera={statusModalCamera}
                isDark={isDark}
                originOffset={effectiveOriginOffset}
                isSubmitting={Boolean(togglingId)}
                onClose={closeStatusModal}
                onConfirm={confirmStatusAndCondition}
            />
        </section>
    );
}
