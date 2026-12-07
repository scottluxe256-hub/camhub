import { useMemo, useState, type MouseEvent } from 'react';
import {
    Camera,
    Check,
    Layers,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import * as inventoryModule from '../../logics/inventory';
import type {
    CameraFormValues,
    CameraRow,
    CameraStatus,
    ModalAnchorOffset,
} from '../../logics/inventory';
import AdminBoundedCardDeck from './AdminBoundedCardDeck';
import AdminCatalogFormModal from './AdminCatalogFormModal';
import {
    CameraStatusBadge,
    InventoryCodeBadge,
    StatusMicroIcon,
} from './CatalogMicroIcons';

interface AdminCatalogSectionProps {
    isDark: boolean;
}

type CategoryFilter =
    | 'Semua Alat'
    | 'Paket Bundling'
    | 'Kamera'
    | 'Lensa'
    | 'Aksesoris';

type StatusFilter = 'Semua' | CameraStatus;

const CATEGORY_TABS: CategoryFilter[] = [
    'Semua Alat',
    'Paket Bundling',
    'Kamera',
    'Lensa',
    'Aksesoris',
];

const STATUS_TABS: StatusFilter[] = [
    'Semua',
    'Tersedia',
    'Dipinjam',
    'Maintenance',
];

const MATTE_GRAIN_DARK = `url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.022'/%3E%3C/svg%3E")`;
const MATTE_GRAIN_LIGHT = `url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E")`;

const rawInventoryModule = inventoryModule as Record<string, unknown>;

function resolveInventoryHook(): () => Record<string, unknown> {
    const preferredNames = [
        'useAdminInventory',
        'useInventoryAdmin',
        'useAdminCatalog',
        'useCatalogInventory',
        'useStudioInventory',
        'useAdminCameras',
        'useCameraInventory',
        'useCameraCatalog',
        'useInventory',
    ];

    for (const name of preferredNames) {
        if (typeof rawInventoryModule[name] === 'function') {
            return rawInventoryModule[name] as () => Record<string, unknown>;
        }
    }

    for (const [key, val] of Object.entries(rawInventoryModule)) {
        if (key.startsWith('use') && typeof val === 'function') {
            return val as () => Record<string, unknown>;
        }
    }

    return () => ({});
}

const useResolvedInventoryHook = resolveInventoryHook();

function computeButtonAnchorOffset(
    triggerEl?: HTMLElement | null
): ModalAnchorOffset {
    if (!triggerEl || typeof window === 'undefined') {
        return { dx: 0, dy: 0 };
    }
    const rect = triggerEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return {
        dx: Math.round(centerX - window.innerWidth / 2),
        dy: Math.round(centerY - window.innerHeight / 2),
    };
}

function matchesCategory(cam: CameraRow, category: CategoryFilter): boolean {
    if (category === 'Semua Alat') return true;
    const tipe = (cam.tipe || '').toLowerCase();
    const kode = (cam.kode_inventaris || '').toUpperCase();

    if (category === 'Paket Bundling') {
        return (
            tipe.includes('paket') ||
            tipe.includes('bundling') ||
            kode.startsWith('PKT')
        );
    }
    if (category === 'Kamera') {
        return (
            (tipe.includes('kamera') || kode.startsWith('CAM')) &&
            !tipe.includes('paket')
        );
    }
    if (category === 'Lensa') {
        return tipe.includes('lensa') || kode.startsWith('LNS');
    }
    if (category === 'Aksesoris') {
        return (
            tipe.includes('aksesoris') ||
            tipe.includes('aksesori') ||
            tipe.includes('audio') ||
            tipe.includes('lighting') ||
            tipe.includes('tripod') ||
            kode.startsWith('ACC')
        );
    }
    return true;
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
            className={`relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-colors active:scale-95 ${isDark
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
    const inv = useResolvedInventoryHook() ?? {};

    const rawCameras =
        inv.cameras ??
        inv.cameraList ??
        inv.items ??
        inv.allCameras ??
        inv.data;
    const cameras: CameraRow[] = Array.isArray(rawCameras)
        ? (rawCameras as CameraRow[])
        : [];

    const loading = Boolean(inv.loading ?? inv.isLoading ?? false);
    const isSaving = Boolean(
        inv.isSaving ?? inv.saving ?? inv.submitting ?? false
    );

    const [localModalOpen, setLocalModalOpen] = useState(false);
    const [localEditingCamera, setLocalEditingCamera] =
        useState<CameraRow | null>(null);
    const [localOriginOffset, setLocalOriginOffset] =
        useState<ModalAnchorOffset>({ dx: 0, dy: 0 });

    const [categoryFilter, setCategoryFilter] =
        useState<CategoryFilter>('Semua Alat');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('Semua');
    const [searchQuery, setSearchQuery] = useState('');
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [togglingId, setTogglingId] = useState<string | null>(null);

    const hookModalOpen =
        typeof inv.isFormOpen === 'boolean'
            ? inv.isFormOpen
            : typeof inv.isModalOpen === 'boolean'
                ? inv.isModalOpen
                : typeof inv.modalOpen === 'boolean'
                    ? inv.modalOpen
                    : undefined;

    const isModalOpen = hookModalOpen ?? localModalOpen;

    const editingCamera =
        (inv.editingCamera as CameraRow | null | undefined) !== undefined
            ? (inv.editingCamera as CameraRow | null)
            : localEditingCamera;

    const originOffset =
        (inv.originOffset as ModalAnchorOffset | undefined) ??
        localOriginOffset;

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
            if (!matchesCategory(cam, categoryFilter)) return false;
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
        const offset = computeButtonAnchorOffset(triggerEl);
        setLocalOriginOffset(offset);
        setLocalEditingCamera(null);

        const openFn = (inv.openCreateModal ??
            inv.openAddModal ??
            inv.handleOpenAdd ??
            inv.openModal) as
            | ((el?: HTMLElement | null) => void)
            | undefined;

        if (typeof openFn === 'function') {
            openFn(triggerEl);
        }
        setLocalModalOpen(true);
    };

    const handleOpenEdit = (
        cam: CameraRow,
        e: MouseEvent<HTMLButtonElement>
    ) => {
        const triggerEl = e.currentTarget;
        const offset = computeButtonAnchorOffset(triggerEl);
        setLocalOriginOffset(offset);
        setLocalEditingCamera(cam);

        const editFn = (inv.openEditModal ?? inv.handleOpenEdit) as
            | ((item: CameraRow, el?: HTMLElement | null) => void)
            | undefined;

        if (typeof editFn === 'function') {
            editFn(cam, triggerEl);
        }
        setLocalModalOpen(true);
    };

    const handleCloseModal = () => {
        const closeFn = (inv.closeFormModal ??
            inv.closeModal ??
            inv.handleCloseModal) as (() => void) | undefined;

        if (typeof closeFn === 'function') {
            closeFn();
        }
        setLocalModalOpen(false);
        setLocalEditingCamera(null);
    };

    const handleSuggestCode = (tipe: string): string => {
        const suggestFn = (inv.suggestCode ??
            inv.onSuggestCode ??
            inv.generateCode ??
            inv.getNextCode) as ((t: string) => string) | undefined;

        if (typeof suggestFn === 'function') {
            return suggestFn(tipe);
        }

        const upper = tipe.toLowerCase();
        const prefix =
            upper.includes('paket') || upper.includes('bundling')
                ? 'PKT'
                : upper.includes('lensa')
                    ? 'LNS'
                    : upper.includes('aksesoris') ||
                        upper.includes('audio') ||
                        upper.includes('lighting')
                        ? 'ACC'
                        : 'CAM';

        const existingNums = cameras
            .map((c) => (c.kode_inventaris || '').toUpperCase())
            .filter((k) => k.startsWith(`${prefix}-`))
            .map((k) => parseInt(k.replace(`${prefix}-`, ''), 10))
            .filter((n) => !Number.isNaN(n));

        const nextNum =
            existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1;
        return `${prefix}-${String(nextNum).padStart(3, '0')}`;
    };

    const handleSubmitForm = async (
        values: CameraFormValues,
        pendingFile: File | null
    ): Promise<boolean> => {
        const combinedSave = (inv.submitCameraForm ??
            inv.handleSaveCamera ??
            inv.saveCamera ??
            inv.upsertCamera ??
            inv.submitForm ??
            inv.onSubmit) as
            | ((
                vals: CameraFormValues,
                file: File | null,
                editing?: CameraRow | null
            ) => Promise<boolean | void>)
            | undefined;

        if (typeof combinedSave === 'function') {
            const res = await combinedSave(values, pendingFile, editingCamera);
            const ok = res !== false;
            if (ok) {
                handleCloseModal();
            }
            return ok;
        }

        if (editingCamera) {
            const updateFn = (inv.updateCamera ?? inv.editCamera) as
                | ((
                    id: string,
                    vals: CameraFormValues,
                    file: File | null
                ) => Promise<boolean | void>)
                | undefined;

            if (typeof updateFn === 'function') {
                const res = await updateFn(
                    editingCamera.id,
                    values,
                    pendingFile
                );
                const ok = res !== false;
                if (ok) {
                    handleCloseModal();
                }
                return ok;
            }
        } else {
            const createFn = (inv.createCamera ?? inv.addCamera) as
                | ((
                    vals: CameraFormValues,
                    file: File | null
                ) => Promise<boolean | void>)
                | undefined;

            if (typeof createFn === 'function') {
                const res = await createFn(values, pendingFile);
                const ok = res !== false;
                if (ok) {
                    handleCloseModal();
                }
                return ok;
            }
        }

        return false;
    };

    const handleToggleMaintenance = async (cam: CameraRow) => {
        if (cam.status === 'Dipinjam' || togglingId === cam.id) return;

        const nextStatus: CameraStatus =
            cam.status === 'Maintenance' ? 'Tersedia' : 'Maintenance';

        const toggleObjFn = (inv.toggleMaintenance ??
            inv.toggleCameraStatus ??
            inv.handleToggleStatus ??
            inv.handleToggleMaintenance ??
            inv.setMaintenanceStatus) as
            | ((item: CameraRow) => Promise<void> | void)
            | undefined;

        const statusByIdFn = (inv.updateCameraStatus ??
            inv.setCameraStatus ??
            inv.changeStatus) as
            | ((id: string, status: CameraStatus) => Promise<void> | void)
            | undefined;

        setTogglingId(cam.id);
        try {
            if (typeof toggleObjFn === 'function') {
                await toggleObjFn(cam);
            } else if (typeof statusByIdFn === 'function') {
                await statusByIdFn(cam.id, nextStatus);
            }
        } finally {
            setTogglingId(null);
        }
    };

    const handleDeleteClick = async (cam: CameraRow) => {
        if (cam.status === 'Dipinjam') return;

        if (confirmDeleteId !== cam.id) {
            setConfirmDeleteId(cam.id);
            window.setTimeout(() => {
                setConfirmDeleteId((prev) => (prev === cam.id ? null : prev));
            }, 3200);
            return;
        }

        setConfirmDeleteId(null);
        const deleteFn = (inv.deleteCamera ??
            inv.removeCamera ??
            inv.handleDeleteCamera) as
            | ((item: CameraRow) => Promise<void> | void)
            | undefined;

        if (typeof deleteFn === 'function') {
            await deleteFn(cam);
        }
    };

    const matteGrain = isDark ? MATTE_GRAIN_DARK : MATTE_GRAIN_LIGHT;

    // Matte hitam pekat 88% opacity + tipis orange rim GPU
    const cardSurface = isDark
        ? 'border-orange-500/20 bg-[#080707]/88 text-neutral-100 shadow-[0_4px_14px_-3px_rgba(249,115,22,0.22)] [transform:translateZ(0)]'
        : 'border-stone-300/85 bg-[#f7f5f2]/88 text-stone-900 shadow-[0_4px_14px_-3px_rgba(234,88,12,0.13)] [transform:translateZ(0)]';

    const sweepGradient = isDark
        ? 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.52) 50%, rgba(255,255,255,0) 100%)'
        : 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.88) 50%, rgba(255,255,255,0) 100%)';

    const syncDelay = useMemo(
        () => `-${((Date.now() % 5500) / 1000).toFixed(3)}s`,
        []
    );

    const cameraIndexById = useMemo(
        () => new Map(filteredCameras.map((cam, idx) => [cam.id, idx])),
        [filteredCameras]
    );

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
                {/* Baris Judul & Tombol Tambah Alat di Pojok Kanan Atas */}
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
                                className={`mt-0.5 text-xs leading-relaxed ${isDark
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

                {/* Baris Statistik Ringkas dengan Garis Batas Vertikal */}
                <div
                    className={`mt-4 grid grid-cols-4 divide-x border-t pt-3.5 ${isDark
                        ? 'divide-white/10 border-white/8'
                        : 'divide-stone-300/80 border-stone-300/70'
                        }`}
                >
                    <div className="pr-2">
                        <span
                            className={`block text-[10px] font-bold tracking-wider uppercase ${isDark ? 'text-neutral-400' : 'text-stone-500'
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

                {/* Pembatas Garis Tipis menuju Area Filter */}
                <div
                    className={`mt-4 border-t pt-3.5 ${isDark ? 'border-white/8' : 'border-stone-300/70'
                        }`}
                >
                    {/* Tab Kategori */}
                    <div
                        className={`custom-scrollbar flex items-center gap-4 overflow-x-auto border-b pb-2.5 ${isDark ? 'border-white/8' : 'border-stone-300/70'
                            }`}
                    >
                        {CATEGORY_TABS.map((tab) => {
                            const active = categoryFilter === tab;
                            return (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => setCategoryFilter(tab)}
                                    className={`relative shrink-0 cursor-pointer pb-1 text-xs font-bold transition-colors ${active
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

                    {/* Input Pencarian Pendek Sebatas Placeholder + Ikon Reset Raster */}
                    <div className="mt-3 flex items-center gap-2">
                        <div className="relative w-[210px] max-w-full">
                            <Search
                                className={`pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 ${isDark
                                    ? 'text-neutral-500'
                                    : 'text-stone-400'
                                    }`}
                            />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari nama, kode, isi paket..."
                                className={`w-full rounded-full border py-1.5 pl-8 text-xs font-medium transition-colors focus:border-orange-500 focus:outline-none ${searchQuery ? 'pr-7' : 'pr-3.5'
                                    } ${isDark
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

                    {/* Filter Status Murni Ikon + Tulisan dengan Garis Batas */}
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
                                            className={`mx-2.5 h-3 w-[1px] ${isDark
                                                ? 'bg-white/15'
                                                : 'bg-stone-300'
                                                }`}
                                        />
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setStatusFilter(st)}
                                        className={`inline-flex cursor-pointer items-center gap-1.5 py-1 text-xs font-bold transition-colors ${active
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

            {/* Grid Kartu Inventaris */}
            {loading ? (
                <div className="flex flex-wrap justify-center gap-3 sm:gap-3.5">
                    {[1, 2, 3].map((n) => (
                        <div
                            key={n}
                            style={{
                                backgroundImage: matteGrain,
                                animation: `studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) ${90 + (n - 1) * 55}ms backwards`,
                            }}
                            className={`w-full max-w-[320px] animate-pulse rounded-[1.4rem] border p-3 sm:rounded-[1.65rem] sm:p-4 md:w-[calc(25%-11px)] ${cardSurface}`}
                        >
                            <div className="flex justify-between">
                                <div className="h-4 w-20 rounded bg-orange-500/15" />
                                <div className="h-4 w-24 rounded bg-emerald-500/15" />
                            </div>
                            <div
                                className={`mt-2 h-24 rounded-xl sm:mt-3 sm:h-36 sm:rounded-2xl ${isDark ? 'bg-white/5' : 'bg-stone-200/70'
                                    }`}
                            />
                            <div
                                className={`mt-2 h-3 w-24 rounded sm:mt-3 ${isDark ? 'bg-white/8' : 'bg-stone-200'
                                    }`}
                            />
                            <div
                                className={`mt-1.5 h-4 w-40 rounded ${isDark ? 'bg-white/10' : 'bg-stone-200'
                                    }`}
                            />
                        </div>
                    ))}
                </div>
            ) : (
                <AdminBoundedCardDeck
                    items={filteredCameras}
                    variant="4x3"
                    resetKey={`${categoryFilter}-${statusFilter}-${searchQuery}`}
                    isPaused={isModalOpen}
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
                                className={`mt-1 max-w-xs text-xs ${isDark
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
                        const isBorrowed = cam.status === 'Dipinjam';
                        const isMaintenance = cam.status === 'Maintenance';
                        const isConfirmingDelete = confirmDeleteId === cam.id;
                        const bundleItems = Array.isArray(cam.isi_paket)
                            ? cam.isi_paket
                            : [];
                        const bundleCount = bundleItems.length;
                        const cardIdx = cameraIndexById.get(cam.id) ?? 0;
                        const entranceDelayMs = 90 + Math.min(cardIdx, 11) * 55;

                        return (
                            <article
                                key={renderKey}
                                style={{
                                    backgroundImage: matteGrain,
                                    animation: `studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) ${entranceDelayMs}ms backwards`,
                                }}
                                className={`studio-catalog-card relative flex h-full flex-col justify-between overflow-hidden rounded-[1.4rem] border p-3 [transform:translateZ(0)] sm:rounded-[1.65rem] sm:p-4 ${isDark
                                    ? 'border-orange-500/20 bg-[#080707]/88 shadow-[0_4px_14px_-3px_rgba(249,115,22,0.22)] hover:border-orange-500/45'
                                    : 'border-stone-300/85 bg-[#f7f5f2]/88 shadow-[0_4px_14px_-3px_rgba(234,88,12,0.13)] hover:border-orange-500/60'
                                    }`}
                            >
                                {/* Kilau Diagonal Lurus Paling Depan */}
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[1.4rem] sm:rounded-[1.65rem]"
                                >
                                    <span
                                        style={{
                                            background: sweepGradient,
                                            animationDelay: syncDelay,
                                        }}
                                        className="studio-catalog-light-sweep absolute top-1/2 left-1/2 h-[580px] w-[96px]"
                                    />
                                </div>

                                <div className="relative z-10">
                                    {/* Baris Atas: Kode Unit + Stok & Status */}
                                    <div className="flex items-center justify-between gap-2">
                                        <InventoryCodeBadge
                                            code={cam.kode_inventaris}
                                            tipe={cam.tipe ?? undefined}
                                            isDark={isDark}
                                        />

                                        <div className="flex items-center gap-1.5">
                                            <span
                                                className={`font-['Space_Grotesk',sans-serif] text-[11px] font-semibold tabular-nums ${isDark
                                                    ? 'text-neutral-400'
                                                    : 'text-stone-500'
                                                    }`}
                                            >
                                                {cam.stok ?? 1} Unit
                                            </span>
                                            <span
                                                className={
                                                    isDark
                                                        ? 'text-neutral-600'
                                                        : 'text-stone-300'
                                                }
                                            >
                                                •
                                            </span>
                                            <CameraStatusBadge
                                                status={cam.status}
                                                isDark={isDark}
                                            />
                                        </div>
                                    </div>

                                    {/* Kotak Gambar Produk */}
                                    <div
                                        className={`relative mt-2 flex h-24 items-center justify-center overflow-hidden rounded-xl border p-2 sm:mt-3 sm:h-36 sm:rounded-2xl sm:p-3 ${isDark
                                            ? 'border-white/8 bg-[#050505]/90'
                                            : 'border-stone-200/90 bg-white/85'
                                            }`}
                                    >
                                        <img
                                            src={
                                                cam.image_url || '/kamera.webp'
                                            }
                                            alt={cam.nama_barang}
                                            draggable={false}
                                            loading="lazy"
                                            className="h-20 w-full object-contain sm:h-28"
                                            onError={(e) => {
                                                (
                                                    e.currentTarget as HTMLImageElement
                                                ).src = '/kamera.webp';
                                            }}
                                        />

                                        {bundleCount > 0 && (
                                            <span
                                                className={`absolute right-2 bottom-1.5 inline-flex items-center gap-1 text-[10px] font-bold sm:right-2.5 sm:bottom-2.5 sm:text-[10.5px] ${isDark
                                                    ? 'text-neutral-300'
                                                    : 'text-stone-700'
                                                    }`}
                                            >
                                                <Layers className="h-3 w-3 text-orange-500" />
                                                <span>
                                                    {bundleCount} Item Paket
                                                </span>
                                            </span>
                                        )}
                                    </div>

                                    {/* Detail Tipe, Nama & Kondisi */}
                                    <div className="mt-2 sm:mt-3">
                                        <span
                                            className={`block text-[10px] font-bold tracking-wider uppercase ${isDark
                                                ? 'text-neutral-400'
                                                : 'text-stone-500'
                                                }`}
                                        >
                                            {cam.tipe || 'PERANGKAT STUDIO'}
                                        </span>
                                        <h2 className="mt-0.5 line-clamp-1 font-['Plus_Jakarta_Sans',sans-serif] text-sm font-extrabold tracking-tight">
                                            {cam.nama_barang}
                                        </h2>
                                        <p
                                            className={`mt-0.5 truncate text-xs ${isDark
                                                ? 'text-neutral-400'
                                                : 'text-stone-500'
                                                }`}
                                        >
                                            Kondisi:{' '}
                                            <span
                                                className={
                                                    isDark
                                                        ? 'text-neutral-300'
                                                        : 'text-stone-700'
                                                }
                                            >
                                                {cam.kondisi ||
                                                    'Baik & Siap Pakai'}
                                            </span>
                                        </p>

                                        {bundleCount > 0 && (
                                            <p
                                                className={`mt-1 line-clamp-1 text-[11px] sm:mt-1.5 ${isDark
                                                    ? 'text-neutral-500'
                                                    : 'text-stone-500'
                                                    }`}
                                            >
                                                Isi: {bundleItems.join(' • ')}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Baris Tombol Aksi */}
                                <div
                                    className={`relative z-10 mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5 sm:mt-3.5 sm:pt-3 ${isDark
                                        ? 'border-white/8'
                                        : 'border-stone-300/70'
                                        }`}
                                >
                                    <button
                                        type="button"
                                        disabled={
                                            isBorrowed ||
                                            togglingId === cam.id
                                        }
                                        onClick={() => {
                                            if (consumeWasDragged()) return;
                                            void handleToggleMaintenance(cam);
                                        }}
                                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border bg-transparent px-2.5 py-1 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 sm:py-1.5 ${isMaintenance
                                            ? isDark
                                                ? 'border-emerald-500/40 text-emerald-400 hover:border-emerald-400'
                                                : 'border-emerald-500/60 text-emerald-700 hover:border-emerald-600'
                                            : isDark
                                                ? 'border-white/12 text-neutral-200 hover:border-amber-500/40 hover:text-amber-400'
                                                : 'border-stone-300 text-stone-700 hover:border-amber-400 hover:text-amber-700'
                                            }`}
                                    >
                                        <StatusMicroIcon
                                            status={
                                                isMaintenance
                                                    ? 'Tersedia'
                                                    : 'Maintenance'
                                            }
                                            className="h-3 w-3 shrink-0"
                                        />
                                        <span>
                                            {isMaintenance
                                                ? 'Set Tersedia'
                                                : 'Set Servis'}
                                        </span>
                                    </button>

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                if (consumeWasDragged()) return;
                                                handleOpenEdit(cam, e);
                                            }}
                                            aria-label={`Edit ${cam.nama_barang}`}
                                            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl border transition-colors sm:h-8 sm:w-8 ${isDark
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
                                                void handleDeleteClick(cam);
                                            }}
                                            aria-label={
                                                isConfirmingDelete
                                                    ? `Konfirmasi hapus ${cam.nama_barang}`
                                                    : `Hapus ${cam.nama_barang}`
                                            }
                                            title={
                                                isConfirmingDelete
                                                    ? 'Klik sekali lagi untuk menghapus'
                                                    : 'Hapus perangkat'
                                            }
                                            className={`flex h-7 cursor-pointer items-center justify-center rounded-xl border transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 ${isConfirmingDelete
                                                ? 'border-rose-500 bg-rose-600 px-2.5 text-[11px] font-bold text-white'
                                                : isDark
                                                    ? 'w-7 border-white/12 text-neutral-300 hover:border-rose-500/50 hover:text-rose-400 sm:w-8'
                                                    : 'w-7 border-stone-300 text-stone-600 hover:border-rose-400 hover:text-rose-600 sm:w-8'
                                                }`}
                                        >
                                            {isConfirmingDelete ? (
                                                <span className="inline-flex items-center gap-1">
                                                    <Check className="h-3 w-3" />
                                                    <span>Hapus</span>
                                                </span>
                                            ) : (
                                                <Trash2 className="h-3.5 w-3.5" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </article>
                        );
                    }}
                />
            )}

            {/* Modal Tambah / Edit Perangkat */}
            <AdminCatalogFormModal
                isOpen={isModalOpen}
                isDark={isDark}
                editingCamera={editingCamera}
                originOffset={originOffset}
                isSaving={isSaving}
                onClose={handleCloseModal}
                onSuggestCode={handleSuggestCode}
                onSubmit={handleSubmitForm}
            />
        </section>
    );
}
