import { useMemo, useState, type MouseEvent } from 'react';
import {
    ArrowUpRight,
    Camera,
    FileText,
    Lock,
    MessageSquareText,
    RotateCcw,
    Search,
    ShieldAlert,
    ShieldCheck,
    Trash2,
    Unlock,
    Users,
    X,
} from 'lucide-react';
import type { ModalAnchorOffset } from '../../logics/inventory';
import {
    type MemberClearanceStatus,
    type MemberFeedbackEntry,
    type MemberGradeFilter,
    type MemberStatusFilter,
    type StudentMemberEntry,
} from '../../logics/admin/crew.helpers';
import { useAdminCrew } from '../../logics/admin/useAdminCrew';
import AdminBoundedCardDeck from './AdminBoundedCardDeck';
import AdminCrewDetailModal from './AdminCrewDetailModal';

interface AdminCrewSectionProps {
    isDark: boolean;
}

const GRADE_TABS: Array<{ id: MemberGradeFilter; label: string }> = [
    { id: 'Semua', label: 'Semua' },
    { id: 'X', label: 'Kelas X' },
    { id: 'XI', label: 'Kelas XI' },
    { id: 'XII', label: 'Kelas XII' },
];

const STATUS_TABS: MemberStatusFilter[] = [
    'Semua',
    'Lolos',
    'Bawa Gear',
    'Hold',
];

function computeCardOffset(el: HTMLElement): ModalAnchorOffset {
    if (typeof window === 'undefined') return { dx: 0, dy: 0 };
    const rect = el.getBoundingClientRect();
    return {
        dx: Math.round(rect.left + rect.width / 2 - window.innerWidth / 2),
        dy: Math.round(rect.top + rect.height / 2 - window.innerHeight / 2),
    };
}

function ClearanceStatusText({
    status,
    isDark,
}: {
    status: MemberClearanceStatus;
    isDark: boolean;
}) {
    if (status === 'Bawa Gear') {
        return (
            <span
                className={`inline-flex items-center gap-1 text-[10.5px] font-bold sm:text-[11px] ${
                    isDark ? 'text-orange-400' : 'text-orange-600'
                }`}
            >
                <Camera className="h-3 w-3 shrink-0" />
                <span>Bawa Gear</span>
            </span>
        );
    }
    if (status === 'Hold') {
        return (
            <span
                className={`inline-flex items-center gap-1 text-[10.5px] font-bold sm:text-[11px] ${
                    isDark ? 'text-rose-400' : 'text-rose-600'
                }`}
            >
                <ShieldAlert className="h-3 w-3 shrink-0" />
                <span>Hold</span>
            </span>
        );
    }
    return (
        <span
            className={`inline-flex items-center gap-1 text-[10.5px] font-bold sm:text-[11px] ${
                isDark ? 'text-emerald-400' : 'text-emerald-600'
            }`}
        >
            <ShieldCheck className="h-3 w-3 shrink-0" />
            <span>Lolos</span>
        </span>
    );
}

export default function AdminCrewSection({ isDark }: AdminCrewSectionProps) {
    const {
        members,
        feedbacks,
        stats,
        loading,
        viewMode,
        setViewMode,
        gradeFilter,
        setGradeFilter,
        statusFilter,
        setStatusFilter,
        searchQuery,
        setSearchQuery,
        toggleManualHold,
        saveMemberClearance,
        deleteFeedback,
    } = useAdminCrew();

    const [selectedMemberId, setSelectedMemberId] = useState<string | null>(
        null
    );
    const [detailOrigin, setDetailOrigin] = useState<ModalAnchorOffset>({
        dx: 0,
        dy: 0,
    });

    const selectedMember =
        members.find((m) => m.id === selectedMemberId) ?? null;

    const hasActiveFilter =
        gradeFilter !== 'Semua' ||
        statusFilter !== 'Semua' ||
        searchQuery.trim().length > 0;

    const handleReset = () => {
        setGradeFilter('Semua');
        setStatusFilter('Semua');
        setSearchQuery('');
    };

    const handleOpenDetail = (
        member: StudentMemberEntry,
        e: MouseEvent<HTMLElement>,
        consumeWasDragged: () => boolean
    ) => {
        if (consumeWasDragged()) return;
        setDetailOrigin(computeCardOffset(e.currentTarget));
        setSelectedMemberId(member.id);
    };

    const handleDeleteFeedbackClick = async (
        fb: MemberFeedbackEntry,
        consumeWasDragged: () => boolean
    ) => {
        if (consumeWasDragged()) return;
        await deleteFeedback(fb);
    };

    const cardSurface = isDark
        ? 'border-orange-500/20 bg-[#080707]/88 text-neutral-100 shadow-[0_4px_14px_-3px_rgba(249,115,22,0.22)] [transform:translateZ(0)]'
        : 'border-stone-300/85 bg-[#f7f5f2]/88 text-stone-900 shadow-[0_4px_14px_-3px_rgba(234,88,12,0.13)] [transform:translateZ(0)]';

    const dividerClass = isDark ? 'border-white/8' : 'border-stone-300/75';

    const memberIndexById = useMemo(
        () => new Map(members.map((m, idx) => [m.id, idx])),
        [members]
    );

    const feedbackIndexById = useMemo(
        () => new Map(feedbacks.map((fb, idx) => [fb.id, idx])),
        [feedbacks]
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
                {/* HEADER SPLIT 2 BLOK */}
                <div className="grid grid-cols-1 gap-1.5 sm:gap-3.5 lg:grid-cols-12">
                    {/* Blok Kiri */}
                    <div
                        style={{
                            animation:
                                'studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) 0ms backwards',
                        }}
                        className={`rounded-[1.35rem] border p-2.5 sm:rounded-[1.65rem] sm:p-5 lg:col-span-8 ${cardSurface}`}
                    >
                      
                    <div className="flex items-start justify-between gap-2 sm:gap-3">
                        <div className="flex min-w-0 items-start gap-2 sm:gap-2.5">
                            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-xl border border-orange-500/25 bg-orange-500/12 text-orange-500 sm:h-7 sm:w-7">
                                <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="truncate font-['Plus_Jakarta_Sans',sans-serif] text-xs font-extrabold tracking-tight sm:text-lg">
                                    Member & Aspirasi Studio
                                </h1>
                                <p
                                    className={`mt-0.5 hidden text-xs leading-relaxed sm:block ${
                                        isDark
                                            ? 'text-neutral-400'
                                            : 'text-stone-500'
                                    }`}
                                >
                                    Direktori siswa peminjam, indeks kedisiplinan
                                    alat, serta kotak masukan fasilitas lab.
                                </p>
                            </div>
                        </div>

                        <div
                            className={`inline-flex shrink-0 rounded-xl border p-0.5 sm:p-1 ${
                                isDark
                                    ? 'border-white/10 bg-[#050505]/90'
                                    : 'border-stone-300/80 bg-white/85'
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() => setViewMode('directory')}
                                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition-colors sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                                    viewMode === 'directory'
                                        ? 'bg-orange-600 text-white'
                                        : isDark
                                          ? 'text-neutral-400 hover:text-neutral-200'
                                          : 'text-stone-600 hover:text-stone-900'
                                }`}
                            >
                                <Users className="h-3 w-3" />
                                <span>Siswa ({stats.totalStudents})</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setViewMode('feedbacks')}
                                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition-colors sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                                    viewMode === 'feedbacks'
                                        ? 'bg-orange-600 text-white'
                                        : isDark
                                          ? 'text-neutral-400 hover:text-neutral-200'
                                          : 'text-stone-600 hover:text-stone-900'
                                }`}
                            >
                                <MessageSquareText className="h-3 w-3" />
                                <span>Feedback ({stats.feedbackCount})</span>
                            </button>
                        </div>
                    </div>

                    {/* Area Kontrol Filter */}
                    <div
                        className={`mt-2.5 border-t pt-2.5 sm:mt-4 sm:pt-3.5 ${dividerClass}`}
                    >
                        {viewMode === 'directory' && (
                            <div
                                className={`custom-scrollbar mb-2 flex items-center gap-4 overflow-x-auto border-b pb-2 sm:mb-3 sm:pb-2.5 ${dividerClass}`}
                            >
                                {GRADE_TABS.map((tab) => {
                                    const active = gradeFilter === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() =>
                                                setGradeFilter(tab.id)
                                            }
                                            className={`relative shrink-0 cursor-pointer pb-0.5 text-xs font-bold transition-colors sm:pb-1 ${
                                                active
                                                    ? 'text-orange-500'
                                                    : isDark
                                                      ? 'text-neutral-400 hover:text-neutral-200'
                                                      : 'text-stone-500 hover:text-stone-900'
                                            }`}
                                        >
                                            <span>{tab.label}</span>
                                            {active && (
                                                <span className="absolute right-0 -bottom-[9px] left-0 h-[2px] rounded-full bg-orange-500 sm:-bottom-[11px]" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <div className="relative w-[205px] max-w-full sm:w-[215px]">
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
                                        onChange={(e) =>
                                            setSearchQuery(e.target.value)
                                        }
                                        placeholder={
                                            viewMode === 'directory'
                                                ? 'Cari nama, NIS, atau kelas...'
                                                : 'Cari pengirim atau isi pesan...'
                                        }
                                        className={`w-full rounded-full border py-1 pl-8 text-xs font-medium transition-colors focus:border-orange-500 focus:outline-none sm:py-1.5 ${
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
                                    <button
                                        type="button"
                                        onClick={handleReset}
                                        title="Reset filter"
                                        aria-label="Reset filter"
                                        className={`relative flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-colors active:scale-95 sm:h-8 sm:w-8 ${
                                            isDark
                                                ? 'border-orange-500/35 bg-orange-500/10 text-orange-400 hover:border-orange-500/70'
                                                : 'border-orange-500/40 bg-orange-500/10 text-orange-600 hover:border-orange-500'
                                        }`}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className="studio-raster-sweep pointer-events-none absolute inset-y-0 left-1/2 w-[5px] -translate-x-1/2 bg-gradient-to-r from-transparent via-orange-300/75 to-transparent"
                                        />
                                        <RotateCcw className="studio-raster-icon relative z-10 h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>

                            {viewMode === 'directory' && (
                                <div className="flex flex-wrap items-center gap-y-0.5">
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
                                                        className={`mx-2 h-3 w-[1px] sm:mx-2.5 ${
                                                            isDark
                                                                ? 'bg-white/15'
                                                                : 'bg-stone-300'
                                                        }`}
                                                    />
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setStatusFilter(st)
                                                    }
                                                    className={`inline-flex cursor-pointer items-center gap-1 py-0.5 text-[11px] font-bold transition-colors sm:gap-1.5 sm:py-1 sm:text-xs ${
                                                        active
                                                            ? 'text-orange-500'
                                                            : isDark
                                                              ? 'text-neutral-400 hover:text-neutral-200'
                                                              : 'text-stone-500 hover:text-stone-900'
                                                    }`}
                                                >
                                                    {st === 'Lolos' && (
                                                        <ShieldCheck className="h-3 w-3 text-emerald-500" />
                                                    )}
                                                    {st === 'Bawa Gear' && (
                                                        <Camera className="h-3 w-3 text-orange-500" />
                                                    )}
                                                    {st === 'Hold' && (
                                                        <ShieldAlert className="h-3 w-3 text-rose-500" />
                                                    )}
                                                    <span>{st}</span>
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Blok Kanan */}
                <div
                    style={{
                        animation:
                            'studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) 65ms backwards',
                    }}
                    className={`flex flex-col justify-between rounded-[1.45rem] border p-3.5 sm:rounded-[1.65rem] sm:p-5 lg:col-span-4 ${cardSurface}`}
                >
                    <div>
                        <div className="flex items-center justify-between">
                            <span
                                className={`text-[10px] font-bold tracking-wider uppercase ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                INDEKS KEDISIPLINAN SISWA
                            </span>
                            <span className="font-['Space_Grotesk',sans-serif] text-sm font-extrabold text-emerald-500 tabular-nums sm:text-base">
                                {stats.avgDiscipline}%
                            </span>
                        </div>

                        <div
                            className={`mt-1.5 h-1.5 w-full overflow-hidden rounded-full sm:mt-2 ${
                                isDark ? 'bg-white/10' : 'bg-stone-300/80'
                            }`}
                        >
                            <div
                                style={{ width: `${stats.avgDiscipline}%` }}
                                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                            />
                        </div>
                    </div>

                    <div
                        className={`mt-2.5 grid grid-cols-4 divide-x border-t pt-2.5 sm:mt-4 sm:pt-3.5 ${
                            isDark
                                ? 'divide-white/10 border-white/8'
                                : 'divide-stone-300/80 border-stone-300/70'
                        }`}
                    >
                        <div className="pr-2">
                            <span className="block text-[9.5px] font-bold tracking-wider text-emerald-500 uppercase">
                                LOLOS
                            </span>
                            <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                                {stats.clearedCount}
                            </p>
                        </div>

                        <div className="px-2">
                            <span className="block text-[9.5px] font-bold tracking-wider text-orange-500 uppercase">
                                AKTIF
                            </span>
                            <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                                {stats.activeGearCount}
                            </p>
                        </div>

                        <div className="px-2">
                            <span className="block text-[9.5px] font-bold tracking-wider text-rose-500 uppercase">
                                HOLD
                            </span>
                            <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                                {stats.holdCount}
                            </p>
                        </div>

                        <div className="pl-2">
                            <span
                                className={`block text-[9.5px] font-bold tracking-wider uppercase ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                PESAN
                            </span>
                            <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums sm:text-sm">
                                {stats.feedbackCount}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* AREA KONTEN 3x3 */}
            {loading ? (
                <div className="flex flex-wrap justify-center gap-3.5">
                    {[1, 2, 3].map((n) => (
                        <div
                            key={n}
                            style={{
                                animation: `studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) ${120 + (n - 1) * 55}ms backwards`,
                            }}
                            className={`w-full animate-pulse rounded-[1.4rem] border p-3 sm:w-[calc(50%-7px)] sm:rounded-[1.5rem] sm:p-4 md:w-[calc(33.333%-10px)] ${cardSurface}`}
                        >
                            <div className="flex gap-3">
                                <div
                                    className={`h-16 w-14 rounded-xl sm:h-20 sm:w-16 sm:rounded-2xl ${
                                        isDark ? 'bg-white/8' : 'bg-stone-200'
                                    }`}
                                />
                                <div className="flex-1 space-y-2">
                                    <div
                                        className={`h-4 w-32 rounded ${
                                            isDark
                                                ? 'bg-white/10'
                                                : 'bg-stone-200'
                                        }`}
                                    />
                                    <div className="h-3 w-24 rounded bg-orange-500/15" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : viewMode === 'feedbacks' ? (
                <AdminBoundedCardDeck
                    items={feedbacks}
                    variant="3x3"
                    resetKey={`fb-${searchQuery}`}
                    isPaused={Boolean(selectedMemberId)}
                    isDark={isDark}
                    getItemKey={(fb) => fb.id}
                    emptyState={
                        <div
                            style={{
                                animation:
                                    'studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) 120ms backwards',
                            }}
                            className={`flex flex-col items-center justify-center rounded-[1.65rem] border px-5 py-8 text-center sm:py-10 ${cardSurface}`}
                        >
                            <MessageSquareText className="h-7 w-7 text-orange-500/75" />
                            <p className="mt-2 text-sm font-bold">
                                Belum ada masukan siswa
                            </p>
                            <p
                                className={`mt-1 max-w-xs text-xs ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                Aspirasi, laporan kendala kamera, atau saran
                                dari siswa akan muncul di sini.
                            </p>
                        </div>
                    }
                    renderItem={(fb, renderKey, consumeWasDragged) => {
                        const fbIdx = feedbackIndexById.get(fb.id) ?? 0;
                        const entranceDelayMs = 120 + Math.min(fbIdx, 11) * 55;
                        return (
                            <article
                                key={renderKey}
                                style={{
                                    animation: `studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) ${entranceDelayMs}ms backwards`,
                                }}
                                className={`flex h-full flex-col justify-between rounded-[1.4rem] border p-3 sm:rounded-[1.5rem] sm:p-4 ${cardSurface}`}
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-orange-500/30 bg-orange-500/12 font-['Plus_Jakarta_Sans',sans-serif] text-xs font-extrabold text-orange-500 uppercase sm:h-9 sm:w-9">
                                                <span>
                                                    {fb.senderName.charAt(0)}
                                                </span>
                                                {fb.senderPhoto && (
                                                    <img
                                                        src={fb.senderPhoto}
                                                        alt={fb.senderName}
                                                        referrerPolicy="no-referrer"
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
                                                <h2 className="truncate font-['Plus_Jakarta_Sans',sans-serif] text-xs font-extrabold sm:text-sm">
                                                    {fb.senderName}
                                                </h2>
                                                <p
                                                    className={`truncate font-['Space_Grotesk',sans-serif] text-[10px] font-semibold sm:text-[10.5px] ${
                                                        isDark
                                                            ? 'text-neutral-400'
                                                            : 'text-stone-500'
                                                    }`}
                                                >
                                                    {fb.senderClass} • #
                                                    {fb.senderNis}
                                                </p>
                                            </div>
                                        </div>

                                        <span
                                            className={`shrink-0 font-['Space_Grotesk',sans-serif] text-[10px] font-bold ${
                                                isDark
                                                    ? 'text-neutral-400'
                                                    : 'text-stone-500'
                                            }`}
                                        >
                                            {fb.createdAtLabel}
                                        </span>
                                    </div>

                                    <p
                                        className={`mt-2 line-clamp-3 border-t pt-2 text-xs leading-relaxed sm:mt-3 sm:pt-3 ${dividerClass}`}
                                    >
                                        {`"${fb.message}"`}
                                    </p>
                                </div>

                                <div
                                    className={`mt-2 flex justify-end border-t pt-2 sm:mt-3 sm:pt-2.5 ${dividerClass}`}
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void handleDeleteFeedbackClick(
                                                fb,
                                                consumeWasDragged
                                            )
                                        }
                                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                            isDark
                                                ? 'border-white/12 text-neutral-300 hover:border-rose-500/50 hover:text-rose-400'
                                                : 'border-stone-300 text-stone-700 hover:border-rose-400 hover:text-rose-600'
                                        }`}
                                    >
                                        <Trash2 className="h-3 w-3" />
                                        <span>Hapus Masukan</span>
                                    </button>
                                </div>
                            </article>
                        );
                    }}
                />
            ) : (
                <AdminBoundedCardDeck
                    items={members}
                    variant="3x3"
                    resetKey={`mem-${gradeFilter}-${statusFilter}-${searchQuery}`}
                    isPaused={Boolean(selectedMemberId)}
                    isDark={isDark}
                    getItemKey={(m) => m.id}
                    emptyState={
                        <div
                            style={{
                                animation:
                                    'studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) 120ms backwards',
                            }}
                            className={`flex flex-col items-center justify-center rounded-[1.65rem] border px-5 py-8 text-center sm:py-10 ${cardSurface}`}
                        >
                            <Users className="h-7 w-7 text-orange-500/75" />
                            <p className="mt-2 text-sm font-bold">
                                Data siswa tidak ditemukan
                            </p>
                            <p
                                className={`mt-1 max-w-xs text-xs ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                Tidak ada siswa yang sesuai dengan filter kelas
                                atau kata kunci pencarian.
                            </p>
                        </div>
                    }
                    renderItem={(member, renderKey, consumeWasDragged) => {
                        const memberIdx = memberIndexById.get(member.id) ?? 0;
                        const entranceDelayMs =
                            120 + Math.min(memberIdx, 11) * 55;
                        return (
                            <article
                                key={renderKey}
                                onClick={(e) =>
                                    handleOpenDetail(member, e, consumeWasDragged)
                                }
                                style={{
                                    animation: `studioSectionEnter 0.38s cubic-bezier(0.22, 1, 0.36, 1) ${entranceDelayMs}ms backwards`,
                                }}
                                                                className={`flex h-full cursor-pointer gap-2 rounded-[1.35rem] border p-2 transition-colors [transform:translateZ(0)] sm:gap-3.5 sm:rounded-[1.55rem] sm:p-4 ${
                                    isDark
                                        ? 'border-orange-500/20 bg-[#080707]/88 shadow-[0_4px_14px_-3px_rgba(249,115,22,0.22)] hover:border-orange-500/45'
                                        : 'border-stone-300/85 bg-[#f7f5f2]/88 shadow-[0_4px_14px_-3px_rgba(234,88,12,0.13)] hover:border-orange-500/65'
                                }`}
                            >
                                {/* SISI KIRI: Bingkai Foto Vertikal + NIS */}
                                <div className="flex w-[48px] shrink-0 flex-col items-center sm:w-[68px]">
                                    <div className="relative flex h-[56px] w-full items-center justify-center overflow-hidden rounded-xl border border-orange-500/30 bg-orange-500/12 font-['Plus_Jakarta_Sans',sans-serif] text-base font-extrabold text-orange-500 uppercase sm:h-[84px] sm:rounded-2xl sm:text-xl">
                                        <span>{member.fullName.charAt(0)}</span>
                                        {member.photoUrl && (
                                            <img
                                                src={member.photoUrl}
                                                alt={member.fullName}
                                                referrerPolicy="no-referrer"
                                                loading="lazy"
                                                className="absolute inset-0 h-full w-full object-cover"
                                                onError={(e) => {
                                                    (
                                                        e.currentTarget as HTMLImageElement
                                                    ).style.display = 'none';
                                                }}
                                            />
                                        )}
                                    </div>

                                    <span
                                        className={`mt-1 w-full truncate text-center font-['Space_Grotesk',sans-serif] text-[9px] font-bold tracking-wider uppercase sm:mt-1.5 sm:text-[10px] ${
                                            isDark
                                                ? 'text-neutral-400'
                                                : 'text-stone-500'
                                        }`}
                                    >
                                        #{member.nis}
                                    </span>
                                </div>

                                {/* SISI KANAN: Identitas, Statistik Disiplin & Kontrol */}
                                <div className="flex min-w-0 flex-1 flex-col justify-between">
                                    <div>
                                        <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1">
                                                    <h2 className="truncate font-['Plus_Jakarta_Sans',sans-serif] text-xs font-extrabold tracking-tight sm:text-sm">
                                                        {member.fullName}
                                                    </h2>
                                                    {member.adminNote && (
                                                        <FileText
                                                            className="h-3 w-3 shrink-0 text-orange-500"
                                                            aria-label="Memiliki catatan admin"
                                                        />
                                                    )}
                                                </div>
                                                <p
                                                    className={`truncate text-[10.5px] font-semibold sm:text-[11px] ${
                                                        isDark
                                                            ? 'text-neutral-400'
                                                            : 'text-stone-500'
                                                    }`}
                                                >
                                                    {member.kelas}
                                                </p>
                                            </div>

                                            <div className="shrink-0">
                                                <ClearanceStatusText
                                                    status={member.clearanceStatus}
                                                    isDark={isDark}
                                                />
                                            </div>
                                        </div>

                                        {/* Baris Tengah */}
                                        <div
                                            className={`mt-1.5 grid grid-cols-2 divide-x border-t pt-1.5 sm:mt-2.5 sm:pt-2 ${
                                                isDark
                                                    ? 'divide-white/10 border-white/8'
                                                    : 'divide-stone-300/80 border-stone-300/70'
                                            }`}
                                        >
                                            <div className="pr-2">
                                                <span
                                                    className={`block text-[9px] font-bold uppercase sm:text-[9.5px] ${
                                                        isDark
                                                            ? 'text-neutral-400'
                                                            : 'text-stone-500'
                                                    }`}
                                                >
                                                    PINJAM
                                                </span>
                                                <span className="font-['Space_Grotesk',sans-serif] text-xs font-extrabold tabular-nums">
                                                    {member.totalBorrows}x
                                                </span>
                                            </div>

                                            <div className="pl-2.5">
                                                <span
                                                    className={`block text-[9px] font-bold uppercase sm:text-[9.5px] ${
                                                        isDark
                                                            ? 'text-neutral-400'
                                                            : 'text-stone-500'
                                                    }`}
                                                >
                                                    DISIPLIN
                                                </span>
                                                <span className="font-['Space_Grotesk',sans-serif] text-xs font-extrabold text-emerald-500 tabular-nums">
                                                    {member.disciplineScore}%
                                                </span>
                                            </div>
                                        </div>

                                        {member.activeGears.length > 0 && (
                                            <p
                                                className={`mt-1 truncate text-[10px] font-semibold sm:mt-1.5 sm:text-[10.5px] ${
                                                    member.hasOverdueGear
                                                        ? 'text-rose-400'
                                                        : isDark
                                                          ? 'text-amber-300/90'
                                                          : 'text-orange-700'
                                                }`}
                                            >
                                                Unit: [
                                                {member.activeGears[0].gearCode}]{' '}
                                                {member.activeGears[0].gearName}
                                            </p>
                                        )}
                                    </div>

                                    {/* Baris Bawah */}
                                    <div
                                        className={`mt-1.5 flex items-center justify-between border-t pt-1.5 sm:mt-2.5 sm:pt-2 ${dividerClass}`}
                                    >
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (consumeWasDragged()) return;
                                                toggleManualHold(member.id);
                                            }}
                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2 py-0.5 text-[10px] font-bold transition-colors sm:px-2.5 sm:py-1 sm:text-[10.5px] ${
                                                member.isManualHold
                                                    ? isDark
                                                        ? 'border-emerald-500/40 text-emerald-400 hover:border-emerald-400'
                                                        : 'border-emerald-500/60 text-emerald-700'
                                                    : isDark
                                                      ? 'border-white/12 text-neutral-300 hover:border-rose-500/45 hover:text-rose-400'
                                                      : 'border-stone-300 text-stone-700 hover:border-rose-400 hover:text-rose-600'
                                            }`}
                                        >
                                            {member.isManualHold ? (
                                                <>
                                                    <Unlock className="h-3 w-3" />
                                                    <span>Lepas Hold</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Lock className="h-3 w-3" />
                                                    <span>Set Hold</span>
                                                </>
                                            )}
                                        </button>

                                        <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-orange-500 sm:text-[11px]">
                                            <span>Detail</span>
                                            <ArrowUpRight className="h-3 w-3" />
                                        </span>
                                    </div>
                                </div>
                            </article>
                        );
                    }}
                />
            )}

            <AdminCrewDetailModal
                member={selectedMember}
                isDark={isDark}
                originOffset={detailOrigin}
                onClose={() => setSelectedMemberId(null)}
                onSaveClearance={saveMemberClearance}
            />
            </section>
        </>
    );
}
