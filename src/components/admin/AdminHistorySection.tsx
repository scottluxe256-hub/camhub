import { useMemo, useState, type MouseEvent } from 'react';
import {
    ArrowRight,
    FileDown,
    History,
    RotateCcw,
    Search,
    X,
} from 'lucide-react';
import {
    useAdminHistory,
    type HistoryLogEntry,
    type HistoryPeriodFilter,
    type HistoryStatusFilter,
} from '../../logics/admin/useAdminHistory';
import AdminBoundedCardDeck from './AdminBoundedCardDeck';
import { HistoryAuditMicroIcon } from './AdminHistoryDetailModal';
import AdminPdfExportModal from './AdminPdfExportModal';
import { InventoryCodeMicroIcon } from './CatalogMicroIcons';

interface AdminHistorySectionProps {
    isDark: boolean;
}

const PERIOD_TABS: HistoryPeriodFilter[] = [
    'Semua',
    'Hari Ini',
    '7 Hari',
    'Bulan Ini',
];

const STATUS_TABS: HistoryStatusFilter[] = [
    'Semua',
    'Tepat Waktu',
    'Terlambat',
    'Dibatalkan',
];

const MATTE_GRAIN_DARK = `url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.022'/%3E%3C/svg%3E")`;
const MATTE_GRAIN_LIGHT = `url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E")`;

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
            className={`relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border transition-colors active:scale-95 ${isDark
                ? 'border-orange-500/35 bg-orange-500/10 text-orange-400 hover:border-orange-500/70 hover:text-orange-300'
                : 'border-orange-500/40 bg-orange-500/10 text-orange-600 hover:border-orange-500 hover:text-orange-700'
                }`}
        >
            {/* Sapuan raster sempit terkurung di dalam ikon */}
            <span
                aria-hidden="true"
                className="studio-raster-sweep pointer-events-none absolute inset-y-0 left-1/2 w-[5px] -translate-x-1/2 bg-gradient-to-r from-transparent via-orange-300/75 to-transparent"
            />
            <RotateCcw className="studio-raster-icon relative z-10 h-3.5 w-3.5" />
        </button>
    );
}

export default function AdminHistorySection({
    isDark,
}: AdminHistorySectionProps) {
    const historyState = useAdminHistory();
    const logs = Array.isArray(historyState?.logs) ? historyState.logs : [];
    const stats =
        historyState?.stats && typeof historyState.stats === 'object'
            ? historyState.stats
            : { total: 0, onTime: 0, late: 0, cancelled: 0 };
    const loading = Boolean(historyState?.loading);
    const periodFilter = historyState?.periodFilter ?? 'Semua';
    const setPeriodFilter = historyState?.setPeriodFilter ?? (() => { });
    const statusFilter = historyState?.statusFilter ?? 'Semua';
    const setStatusFilter = historyState?.setStatusFilter ?? (() => { });
    const searchQuery = historyState?.searchQuery ?? '';
    const setSearchQuery = historyState?.setSearchQuery ?? (() => { });
    const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

    const [selectedEntry, setSelectedEntry] = useState<HistoryLogEntry | null>(
        null
    );

    const hasActiveFilter =
        periodFilter !== 'Semua' ||
        statusFilter !== 'Semua' ||
        searchQuery.trim().length > 0;

    const handleResetFilters = () => {
        setPeriodFilter('Semua');
        setStatusFilter('Semua');
        setSearchQuery('');
    };

    const handleSelectCard = (
        entry: HistoryLogEntry,
        _e: MouseEvent<HTMLElement>,
        consumeWasDragged?: () => boolean
    ) => {
        if (consumeWasDragged?.()) return;
        setSelectedEntry(entry);
    };

    const matteGrain = isDark ? MATTE_GRAIN_DARK : MATTE_GRAIN_LIGHT;

    // Matte hitam pekat 88% opacity + tipis orange rim GPU
    const cardSurface = isDark
        ? 'border-orange-500/20 bg-[#080707]/88 text-neutral-100 shadow-[0_4px_14px_-3px_rgba(249,115,22,0.22)] [transform:translateZ(0)]'
        : 'border-stone-300/85 bg-[#f7f5f2]/88 text-stone-900 shadow-[0_4px_14px_-3px_rgba(234,88,12,0.13)] [transform:translateZ(0)]';

    const logIndexById = useMemo(
        () => new Map(logs.map((item, idx) => [item.id, idx])),
        [logs]
    );

    return (
        <>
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

            <section className="space-y-1.5 sm:space-y-3">
                {/* Kartu Gabungan: Header, Statistik Audit & Kontrol Filter */}
                <div
                    style={{
                        backgroundImage: matteGrain,
                        animation:
                            'studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) 0ms backwards',
                    }}
                    className={`rounded-[1.35rem] border p-2.5 sm:rounded-[1.65rem] sm:p-4.5 ${cardSurface}`}
                >

                {/* Baris Judul & Tombol Export PDF */}
                <div className="flex items-start justify-between gap-2 sm:gap-3">
                    <div className="flex min-w-0 items-start gap-2 sm:gap-2.5">
                        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-xl border border-orange-500/25 bg-orange-500/12 text-orange-500 sm:h-7 sm:w-7">
                            <History className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="truncate font-['Plus_Jakarta_Sans',sans-serif] text-xs font-extrabold tracking-tight sm:text-lg">
                                Riwayat & Audit Peminjaman
                            </h1>
                            <p
                                className={`mt-0.5 hidden text-xs leading-relaxed sm:block ${isDark
                                    ? 'text-neutral-400'
                                    : 'text-stone-500'
                                    }`}
                            >
                                Arsip pengembalian perangkat, ketepatan waktu
                                kru, dan rekap laporan lab studio.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsPdfModalOpen(true)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-orange-600 px-2.5 py-1.5 text-[10.5px] font-bold text-white transition-colors hover:bg-orange-500 active:scale-[0.99] sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs"
                    >
                        <FileDown className="h-3 w-3 stroke-[2.2] sm:h-3.5 sm:w-3.5" />
                        <span>Export PDF</span>
                    </button>
                </div>

                {/* Baris Statistik 4 Kolom dengan Garis Batas Tipis */}
                    <div
                        className={`mt-2.5 grid grid-cols-4 divide-x border-t pt-2.5 sm:mt-3.5 sm:pt-3 ${isDark
                            ? 'divide-white/10 border-white/8'
                            : 'divide-stone-300/80 border-stone-300/70'
                            }`}
                    >
                        <div className="pr-2">
                            <span
                                className={`block text-[10px] font-bold tracking-wider uppercase ${isDark ? 'text-neutral-400' : 'text-stone-500'
                                    }`}
                            >
                                TOTAL LOG
                            </span>
                            <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                                {stats.total} Log
                            </p>
                        </div>

                        <div className="px-2.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-emerald-500 uppercase">
                                <HistoryAuditMicroIcon
                                    status="Tepat Waktu"
                                    className="h-2.5 w-2.5 shrink-0"
                                />
                                <span>TEPAT</span>
                            </span>
                            <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                                {stats.onTime}
                            </p>
                        </div>

                        <div className="px-2.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-amber-500 uppercase">
                                <HistoryAuditMicroIcon
                                    status="Terlambat"
                                    className="h-2.5 w-2.5 shrink-0"
                                />
                                <span>TELAT</span>
                            </span>
                            <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                                {stats.late}
                            </p>
                        </div>

                        <div className="pl-2.5">
                            <span
                                className={`inline-flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase ${isDark ? 'text-neutral-400' : 'text-stone-500'
                                    }`}
                            >
                                <HistoryAuditMicroIcon
                                    status="Dibatalkan"
                                    className="h-2.5 w-2.5 shrink-0"
                                />
                                <span>BATAL</span>
                            </span>
                            <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                                {stats.cancelled}
                            </p>
                        </div>
                    </div>

                    {/* Pembatas Garis Tipis menuju Area Filter */}
                    <div
                        className={`mt-2.5 border-t pt-2.5 sm:mt-3.5 sm:pt-3 ${isDark ? 'border-white/8' : 'border-stone-300/70'
                            }`}
                    >
                        {/* Tab Periode */}
                        <div
                            className={`custom-scrollbar flex items-center gap-4 overflow-x-auto border-b pb-2 ${isDark ? 'border-white/8' : 'border-stone-300/70'
                                }`}
                        >
                            {PERIOD_TABS.map((tab) => {
                                const active = periodFilter === tab;
                                const label =
                                    tab === 'Semua' ? 'Semua Waktu' : tab;
                                return (
                                    <button
                                        key={tab}
                                        type="button"
                                        onClick={() => setPeriodFilter(tab)}
                                        className={`relative shrink-0 cursor-pointer pb-0.5 text-xs font-bold transition-colors ${active
                                            ? 'text-orange-500'
                                            : isDark
                                                ? 'text-neutral-400 hover:text-neutral-200'
                                                : 'text-stone-500 hover:text-stone-900'
                                            }`}
                                    >
                                        <span>{label}</span>
                                        {active && (
                                            <span className="absolute right-0 -bottom-[9px] left-0 h-[2px] rounded-full bg-orange-500" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Input Pencarian + Ikon Reset Raster */}
                        <div className="mt-2.5 flex items-center gap-2">
                            <div className="relative w-[215px] max-w-full">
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
                                    placeholder="Cari nama, kelas, atau kode..."
                                    className={`w-full rounded-full border py-1 pl-8 text-xs font-medium transition-colors focus:border-orange-500 focus:outline-none ${searchQuery ? 'pr-7' : 'pr-3.5'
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
                        <div className="mt-2 flex flex-wrap items-center gap-y-0.5">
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
                                            <HistoryAuditMicroIcon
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

            {/* Daftar Kartu Strip Audit Horizontal */}
            {loading ? (
                <div className="flex flex-wrap justify-center gap-3.5">
                    {[1, 2, 3].map((n) => (
                        <div
                            key={n}
                            style={{
                                backgroundImage: matteGrain,
                                animation: `studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) ${90 + (n - 1) * 55}ms backwards`,
                            }}
                            className={`w-full max-w-[400px] animate-pulse rounded-[1.45rem] border p-3.5 sm:w-[calc(50%-7px)] md:w-[calc(33.333%-10px)] ${cardSurface}`}
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className={`h-11 w-11 shrink-0 rounded-xl ${isDark ? 'bg-white/6' : 'bg-stone-200/80'
                                        }`}
                                />
                                <div className="flex-1 space-y-2">
                                    <div className="h-3 w-28 rounded bg-orange-500/15" />
                                    <div
                                        className={`h-3.5 w-44 rounded ${isDark
                                            ? 'bg-white/10'
                                            : 'bg-stone-300/70'
                                            }`}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <AdminBoundedCardDeck
                    items={logs}
                    variant="3x3"
                    resetKey={`${periodFilter}-${statusFilter}-${searchQuery}`}
                    isPaused={Boolean(selectedEntry) || isPdfModalOpen}
                    isDark={isDark}
                    getItemKey={(item) => item.id}
                    emptyState={
                        <div
                            style={{
                                backgroundImage: matteGrain,
                                animation:
                                    'studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) 90ms backwards',
                            }}
                            className={`flex flex-col items-center justify-center rounded-[1.65rem] border px-5 py-10 text-center ${cardSurface}`}
                        >
                            <History className="h-7 w-7 text-orange-500/75" />
                            <p className="mt-2 text-sm font-bold">
                                Belum ada log riwayat
                            </p>
                            <p
                                className={`mt-1 max-w-xs text-xs ${isDark
                                    ? 'text-neutral-400'
                                    : 'text-stone-500'
                                    }`}
                            >
                                Transaksi yang telah dikembalikan atau
                                dibatalkan akan tercatat otomatis di sini.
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
                    renderItem={(item, renderKey, consumeWasDragged) => {
                        const statusColor =
                            item.auditStatus === 'Tepat Waktu'
                                ? isDark
                                    ? 'text-emerald-400'
                                    : 'text-emerald-600'
                                : item.auditStatus === 'Terlambat'
                                    ? isDark
                                        ? 'text-amber-400'
                                        : 'text-amber-600'
                                    : isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500';

                        const logIdx = logIndexById.get(item.id) ?? 0;
                        const entranceDelayMs = 90 + Math.min(logIdx, 11) * 55;

                        return (
                            <article
                                key={renderKey}
                                onClick={(e) =>
                                    handleSelectCard(item, e, consumeWasDragged)
                                }
                                style={{
                                    backgroundImage: matteGrain,
                                    animation: `studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) ${entranceDelayMs}ms backwards`,
                                }}
                                className={`flex h-full cursor-pointer flex-col justify-between rounded-[1.35rem] border p-2.5 transition-colors [transform:translateZ(0)] sm:rounded-[1.5rem] sm:p-4 ${isDark
                                    ? 'border-orange-500/20 bg-[#080707]/88 shadow-[0_4px_14px_-3px_rgba(249,115,22,0.22)] hover:border-orange-500/45'
                                    : 'border-stone-300/85 bg-[#f7f5f2]/88 shadow-[0_4px_14px_-3px_rgba(234,88,12,0.13)] hover:border-orange-500/65'
                                    }`}
                            >
                                {/* Baris Atas: Avatar Siswa, Nama, Kelas & NIS */}
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-orange-500/30 bg-orange-500/12 font-['Plus_Jakarta_Sans',sans-serif] text-xs font-extrabold text-orange-500 uppercase sm:h-10 sm:w-10">
                                            <span>
                                                {item.borrowerName.charAt(0)}
                                            </span>
                                            {item.borrowerPhoto && (
                                                <img
                                                    src={item.borrowerPhoto}
                                                    alt={item.borrowerName}
                                                    draggable={false}
                                                    loading="lazy"
                                                    className="absolute inset-0 h-full w-full object-cover"
                                                    onError={(e) => {
                                                        (
                                                            e.currentTarget as HTMLImageElement
                                                        ).style.display =
                                                            'none';
                                                    }}
                                                />
                                            )}
                                        </div>

                                        <div className="min-w-0">
                                            <h2 className="truncate font-['Plus_Jakarta_Sans',sans-serif] text-xs font-extrabold tracking-tight sm:text-sm">
                                                {item.borrowerName}
                                            </h2>
                                            <p
                                                className={`truncate text-[10.5px] font-semibold sm:text-[11px] ${isDark
                                                    ? 'text-neutral-400'
                                                    : 'text-stone-500'
                                                    }`}
                                            >
                                                {item.borrowerClass}
                                            </p>
                                        </div>
                                    </div>

                                    <span
                                        className={`shrink-0 font-['Space_Grotesk',sans-serif] text-[10px] font-bold tracking-wider uppercase sm:text-[10.5px] ${isDark
                                            ? 'text-neutral-400'
                                            : 'text-stone-500'
                                            }`}
                                    >
                                        #{item.borrowerNis}
                                    </span>
                                </div>

                                {/* Baris Tengah: Unit Perangkat & Status Audit */}
                                <div
                                    className={`mt-2 flex items-center justify-between gap-2 border-t pt-2 sm:mt-3 sm:pt-2.5 ${isDark
                                        ? 'border-white/8'
                                        : 'border-stone-300/70'
                                        }`}
                                >

                                    <div className="flex min-w-0 items-center gap-1.5 text-xs">
                                        <span className="inline-flex shrink-0 items-center gap-1 font-['Space_Grotesk',sans-serif] text-[11px] font-bold text-orange-500">
                                            <InventoryCodeMicroIcon
                                                code={item.gearCode}
                                                tipe={item.gearType}
                                                className="h-3 w-3 shrink-0"
                                            />
                                            <span>{item.gearCode}</span>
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
                                        <span
                                            className={`truncate font-semibold ${isDark
                                                ? 'text-neutral-200'
                                                : 'text-stone-800'
                                                }`}
                                        >
                                            {item.gearName}
                                        </span>
                                    </div>

                                    <span
                                        className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-bold ${statusColor}`}
                                    >
                                        <HistoryAuditMicroIcon
                                            status={item.auditStatus}
                                            className="h-3 w-3 shrink-0"
                                        />
                                        <span>
                                            {item.lateLabel || item.auditStatus}
                                        </span>
                                    </span>
                                </div>

                                {/* Baris Bawah: Kode Log, Tanggal & Jam Pinjam -> Kembali */}
                                <div
                                    className={`mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5 font-['Space_Grotesk',sans-serif] text-[11px] font-bold tabular-nums ${isDark
                                        ? 'border-white/8 text-neutral-400'
                                        : 'border-stone-300/70 text-stone-500'
                                        }`}
                                >
                                    <span>
                                        {item.bookingCode} •{' '}
                                        {item.formattedBorrowDate}
                                    </span>

                                    <div className="inline-flex items-center gap-1">
                                        <span>
                                            {item.jam_mulai.slice(0, 5)}
                                        </span>
                                        <ArrowRight className="h-2.5 w-2.5 text-orange-500" />
                                        <span className={statusColor}>
                                            {item.formattedReturnedTime}
                                        </span>
                                    </div>
                                </div>

                                {item.catatan_admin && (
                                    <p
                                        className={`mt-2 truncate border-t pt-2 text-[10.5px] ${isDark
                                            ? 'border-white/8 text-neutral-400'
                                            : 'border-stone-300/70 text-stone-500'
                                            }`}
                                    >
                                        Catatan: {item.catatan_admin}
                                    </p>
                                )}
                            </article>
                        );
                    }}
                />
            )}

            {/* Modal Ekspor PDF Terpusat */}
            <AdminPdfExportModal
                isOpen={isPdfModalOpen}
                onClose={() => setIsPdfModalOpen(false)}
                isDark={isDark}
            />
            </section>
        </>
    );
}
