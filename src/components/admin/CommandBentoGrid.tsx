import { motion, AnimatePresence } from 'framer-motion';
import {
    Check,
    X,
    RotateCcw,
    Radio,
    Rss,
    Clock,
    CheckCircle2,
    XCircle,
    Bell,
    Camera,
    ClipboardCheck,
    ScrollText,
} from 'lucide-react';
import CommandCharts from './CommandCharts';
import { useCommandBento } from '../../logics/admin/useCommandBento';
import type { AdminTabId } from '../../logics/admin';

interface CommandBentoGridProps {
    isDark: boolean;
    onNavigateTab?: (tab: AdminTabId) => void;
}

export default function CommandBentoGrid({ isDark }: CommandBentoGridProps) {
    const {
        isLoading,
        processingId,
        notifyingId,
        notifiedIds,
        pendingQueue,
        activeLoans,
        histogramWeek,
        radarCategories,
        activityLogs,
        handleApproveRequest,
        handleRejectRequest,
        handleReturnRequest,
        handleSendOverdueNotif,
    } = useCommandBento();

    // Material Kaca Sandblasted Matte Opasitas Tinggi (Identik 4 Kartu Atas)
    const matteCardClass = isDark
        ? 'border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
        : 'border-stone-300/80 shadow-[0_6px_20px_rgba(28,25,23,0.06)]';

    const matteInnerClass = isDark ? 'bg-[#141211]/82' : 'bg-[#f6f5f3]/84';

    const grainSvg = `url("data:image/svg+xml,%3Csvg viewBox='0 0 140 140' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='${
        isDark ? '0.075' : '0.05'
    }'/%3E%3C/svg%3E")`;

    return (
        <section className="grid grid-cols-1 items-stretch gap-4 sm:gap-5 lg:grid-cols-12">
            {/* =================================================================
                BARIS 1 KIRI (7 KOLOM): KENDALI PEMINJAMAN (MURNI PERLU ACC)
               ================================================================= */}
            <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.08 }}
                className={`relative flex h-full flex-col justify-between overflow-hidden rounded-[1.85rem] border p-4 sm:p-5 lg:col-span-7 ${matteCardClass}`}
            >
                <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[1.85rem] backdrop-blur-[4px] transition-colors duration-300 ${matteInnerClass}`}
                >
                    <div style={{ backgroundImage: grainSvg }} className="h-full w-full" />
                </div>

                <div className="relative z-10 flex h-full flex-col justify-between">
                    <div>
                        {/* Header dengan Ikon Statis & Indikator Oranye */}
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <ClipboardCheck
                                    className={`h-4.5 w-4.5 shrink-0 ${
                                        isDark ? 'text-amber-400' : 'text-orange-600'
                                    }`}
                                />
                                <div>
                                    <h2
                                        className={`font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold tracking-tight sm:text-base ${
                                            isDark ? 'text-neutral-100' : 'text-[#1c1917]'
                                        }`}
                                    >
                                        Kendali Peminjaman
                                    </h2>
                                    <p
                                        className={`mt-0.5 text-[11px] font-medium ${
                                            isDark ? 'text-neutral-400' : 'text-stone-600'
                                        }`}
                                    >
                                        {pendingQueue.length} pengajuan menunggu persetujuan
                                    </p>
                                </div>
                            </div>

                            <span
                                className={`font-['Space_Grotesk',sans-serif] text-xs font-bold tabular-nums ${
                                    isDark ? 'text-amber-400' : 'text-orange-600'
                                }`}
                            >
                                {pendingQueue.length} Perlu ACC
                            </span>
                        </div>

                        {/* Daftar Antrean Perlu ACC atau Empty State Radar Berkedip */}
                        <div className="mt-4">
                            <AnimatePresence mode="wait">
                                {isLoading ? (
                                    <motion.div
                                        key="queue-loading"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="space-y-2.5"
                                    >
                                        {[1, 2, 3].map((skeleton) => (
                                            <div
                                                key={skeleton}
                                                className={`h-14 animate-pulse rounded-xl border ${
                                                    isDark
                                                        ? 'border-white/8 bg-white/[0.02]'
                                                        : 'border-stone-300/60 bg-stone-200/40'
                                                }`}
                                            />
                                        ))}
                                    </motion.div>
                                ) : pendingQueue.length === 0 ? (
                                    <motion.div
                                        key="empty-pending"
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.98 }}
                                        transition={{ duration: 0.2 }}
                                        className={`flex flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-9 text-center ${
                                            isDark
                                                ? 'border-white/10 bg-white/[0.015]'
                                                : 'border-stone-300/90 bg-white/30'
                                        }`}
                                    >
                                        {/* Ikon Radar Oranye Berkedip */}
                                        <div className="relative flex h-11 w-11 items-center justify-center">
                                            <span
                                                className={`absolute inset-0 animate-ping rounded-full opacity-25 ${
                                                    isDark ? 'bg-orange-400' : 'bg-orange-500'
                                                }`}
                                            />
                                            <span
                                                className={`relative flex h-9 w-9 items-center justify-center rounded-full border ${
                                                    isDark
                                                        ? 'border-orange-500/35 bg-orange-500/10 text-orange-400'
                                                        : 'border-orange-500/35 bg-orange-500/10 text-orange-600'
                                                }`}
                                            >
                                                <Radio className="h-4.5 w-4.5" />
                                            </span>
                                        </div>

                                        <p
                                            className={`mt-2.5 text-xs font-bold ${
                                                isDark ? 'text-neutral-200' : 'text-stone-800'
                                            }`}
                                        >
                                            Radar Antrean Bersih
                                        </p>
                                        <p
                                            className={`mt-1 max-w-xs text-[11px] ${
                                                isDark ? 'text-neutral-400' : 'text-stone-600'
                                            }`}
                                        >
                                            Semua pengajuan masuk sudah ditinjau. Pengajuan baru
                                            akan muncul otomatis di sini.
                                        </p>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="list-pending"
                                        initial={{ opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -4 }}
                                        transition={{ duration: 0.18 }}
                                        className={`divide-y ${
                                            isDark ? 'divide-white/8' : 'divide-stone-300/70'
                                        }`}
                                    >
                                        {pendingQueue.slice(0, 4).map((item) => {
                                            const isBusy = processingId === item.id;
                                            return (
                                                <div
                                                    key={item.id}
                                                    className="flex flex-col justify-between gap-2.5 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                                                >
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <span
                                                            className={`shrink-0 font-['Space_Grotesk',sans-serif] text-xs font-bold ${
                                                                isDark
                                                                    ? 'text-amber-400'
                                                                    : 'text-orange-600'
                                                            }`}
                                                        >
                                                            {item.cameraCode}
                                                        </span>

                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5">
                                                                <p
                                                                    className={`truncate text-xs font-bold ${
                                                                        isDark
                                                                            ? 'text-neutral-100'
                                                                            : 'text-stone-900'
                                                                    }`}
                                                                >
                                                                    {item.studentName}
                                                                </p>
                                                                <span
                                                                    className={`shrink-0 text-[10px] font-medium ${
                                                                        isDark
                                                                            ? 'text-neutral-400'
                                                                            : 'text-stone-500'
                                                                    }`}
                                                                >
                                                                    ({item.studentClass})
                                                                </span>
                                                            </div>

                                                            <p
                                                                className={`mt-0.5 truncate text-[11px] ${
                                                                    isDark
                                                                        ? 'text-neutral-400'
                                                                        : 'text-stone-600'
                                                                }`}
                                                            >
                                                                <span className="font-semibold">
                                                                    {item.cameraName}
                                                                </span>{' '}
                                                                • {item.timeWindowLabel}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex shrink-0 items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            disabled={isBusy}
                                                            onClick={() =>
                                                                void handleRejectRequest(item)
                                                            }
                                                            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition active:scale-95 disabled:opacity-50 ${
                                                                isDark
                                                                    ? 'border-white/12 bg-white/[0.03] text-neutral-300 hover:border-rose-500/50 hover:text-rose-400'
                                                                    : 'border-stone-300/90 bg-white/60 text-stone-700 hover:border-rose-500/50 hover:text-rose-600'
                                                            }`}
                                                        >
                                                            <X className="h-3.5 w-3.5" />
                                                            <span>Tolak</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            disabled={isBusy}
                                                            onClick={() =>
                                                                void handleApproveRequest(item)
                                                            }
                                                            className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold text-white transition active:scale-95 disabled:opacity-50 ${
                                                                isDark
                                                                    ? 'bg-orange-500 hover:bg-orange-400'
                                                                    : 'bg-orange-600 hover:bg-orange-500'
                                                            }`}
                                                        >
                                                            <Check className="h-3.5 w-3.5" />
                                                            <span>ACC</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* =================================================================
                BARIS 1 KANAN (5 KOLOM): ALAT SEDANG DIPAKAI (TIMER + KEMBALI + NOTIF TELAT)
               ================================================================= */}
            <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.12 }}
                className={`relative flex h-full flex-col justify-between overflow-hidden rounded-[1.85rem] border p-4 sm:p-5 lg:col-span-5 ${matteCardClass}`}
            >
                <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[1.85rem] backdrop-blur-[4px] transition-colors duration-300 ${matteInnerClass}`}
                >
                    <div style={{ backgroundImage: grainSvg }} className="h-full w-full" />
                </div>

                <div className="relative z-10 flex h-full flex-col justify-between">
                    <div>
                        {/* Header dengan Angka Oranye */}
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                                <Camera
                                    className={`h-4.5 w-4.5 shrink-0 ${
                                        isDark ? 'text-amber-400' : 'text-orange-600'
                                    }`}
                                />
                                <div>
                                    <h3
                                        className={`font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold tracking-tight sm:text-base ${
                                            isDark ? 'text-neutral-100' : 'text-[#1c1917]'
                                        }`}
                                    >
                                        Alat Sedang Dipakai
                                    </h3>
                                    <p
                                        className={`mt-0.5 text-[11px] font-medium ${
                                            isDark ? 'text-neutral-400' : 'text-stone-600'
                                        }`}
                                    >
                                        Daftar alat yang sedang di luar lab
                                    </p>
                                </div>
                            </div>

                            <span
                                className={`font-['Space_Grotesk',sans-serif] text-xs font-bold tabular-nums ${
                                    isDark ? 'text-amber-400' : 'text-orange-600'
                                }`}
                            >
                                {activeLoans.length} Unit
                            </span>
                        </div>

                        {/* Daftar Unit Aktif atau Empty State Hijau Berkedip */}
                        <div className="mt-4">
                            {activeLoans.length === 0 ? (
                                <div
                                    className={`flex flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-9 text-center ${
                                        isDark
                                            ? 'border-white/10 bg-white/[0.015]'
                                            : 'border-stone-300/90 bg-white/30'
                                    }`}
                                >
                                    {/* Ikon Status Studio Hijau Berkedip */}
                                    <div className="relative flex h-11 w-11 items-center justify-center">
                                        <span
                                            className={`absolute inset-0 animate-ping rounded-full opacity-25 ${
                                                isDark ? 'bg-emerald-400' : 'bg-emerald-500'
                                            }`}
                                        />
                                        <span
                                            className={`relative flex h-9 w-9 items-center justify-center rounded-full border ${
                                                isDark
                                                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'
                                                    : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600'
                                            }`}
                                        >
                                            <CheckCircle2 className="h-4.5 w-4.5" />
                                        </span>
                                    </div>

                                    <p
                                        className={`mt-2.5 text-xs font-bold ${
                                            isDark ? 'text-neutral-200' : 'text-stone-800'
                                        }`}
                                    >
                                        Semua Unit di Ruang Studio
                                    </p>
                                    <p
                                        className={`mt-1 text-[11px] ${
                                            isDark ? 'text-neutral-400' : 'text-stone-600'
                                        }`}
                                    >
                                        Belum ada perangkat yang sedang dibawa keluar lab.
                                    </p>
                                </div>
                            ) : (
                                <div
                                    className={`divide-y ${
                                        isDark ? 'divide-white/8' : 'divide-stone-300/70'
                                    }`}
                                >
                                    {activeLoans.slice(0, 4).map((item) => {
                                        const isBusy = processingId === item.id;
                                        const isSendingNotif = notifyingId === item.id;
                                        const alreadyNotified =
                                            Boolean(notifiedIds[item.id]) ||
                                            Boolean(item.notif_final_warning_sent);

                                        return (
                                            <div
                                                key={item.id}
                                                className="flex items-center justify-between gap-2.5 py-2.5 first:pt-0 last:pb-0"
                                            >
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    {item.cameraImage ? (
                                                        <img
                                                            src={item.cameraImage}
                                                            alt={item.cameraName}
                                                            className="h-9 w-9 shrink-0 rounded-lg object-cover"
                                                        />
                                                    ) : (
                                                        <div
                                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-['Space_Grotesk',sans-serif] text-[11px] font-bold ${
                                                                isDark
                                                                    ? 'border-white/10 bg-white/[0.03] text-neutral-300'
                                                                    : 'border-stone-300/80 bg-white/60 text-stone-700'
                                                            }`}
                                                        >
                                                            {item.cameraCode}
                                                        </div>
                                                    )}

                                                    <div className="min-w-0">
                                                        <p
                                                            className={`truncate text-xs font-bold ${
                                                                isDark
                                                                    ? 'text-neutral-100'
                                                                    : 'text-stone-900'
                                                            }`}
                                                        >
                                                            {item.cameraName}
                                                        </p>
                                                        <p
                                                            className={`mt-0.5 truncate text-[10.5px] ${
                                                                isDark
                                                                    ? 'text-neutral-400'
                                                                    : 'text-stone-600'
                                                            }`}
                                                        >
                                                            {item.studentName} ({item.studentClass})
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-2.5">
                                                    <div className="text-right">
                                                        <div
                                                            className={`flex items-center justify-end gap-1 font-['Space_Grotesk',sans-serif] text-xs font-bold tabular-nums ${
                                                                item.isOverdue
                                                                    ? 'text-rose-500'
                                                                    : isDark
                                                                      ? 'text-amber-400'
                                                                      : 'text-orange-600'
                                                            }`}
                                                        >
                                                            <Clock className="h-3 w-3 shrink-0" />
                                                            <span>{item.countdownText}</span>
                                                        </div>
                                                        <p
                                                            className={`text-[9.5px] font-semibold ${
                                                                item.isOverdue
                                                                    ? 'text-rose-500'
                                                                    : isDark
                                                                      ? 'text-neutral-400'
                                                                      : 'text-stone-500'
                                                            }`}
                                                        >
                                                            {item.isOverdue
                                                                ? 'Terlambat'
                                                                : 'Sisa Waktu'}
                                                        </p>
                                                    </div>

                                                    <div className="flex flex-col gap-1">
                                                        <button
                                                            type="button"
                                                            disabled={isBusy}
                                                            onClick={() =>
                                                                void handleReturnRequest(item)
                                                            }
                                                            className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition active:scale-95 disabled:opacity-50 ${
                                                                isDark
                                                                    ? 'border-white/14 bg-white/[0.04] text-neutral-100 hover:border-emerald-400/50 hover:text-emerald-300'
                                                                    : 'border-stone-300/90 bg-white/80 text-stone-800 hover:border-emerald-600/50 hover:text-emerald-700'
                                                            }`}
                                                        >
                                                            <Check className="h-3 w-3" />
                                                            <span>Kembali</span>
                                                        </button>

                                                        {item.isOverdue && (
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    isSendingNotif ||
                                                                    alreadyNotified
                                                                }
                                                                onClick={() =>
                                                                    void handleSendOverdueNotif(
                                                                        item
                                                                    )
                                                                }
                                                                className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition active:scale-95 disabled:opacity-60 ${
                                                                    alreadyNotified
                                                                        ? isDark
                                                                            ? 'border-white/10 text-neutral-400'
                                                                            : 'border-stone-300 text-stone-500'
                                                                        : isDark
                                                                          ? 'border-rose-500/40 text-rose-400 hover:bg-rose-500/10'
                                                                          : 'border-rose-500/50 text-rose-600 hover:bg-rose-500/10'
                                                                }`}
                                                            >
                                                                <Bell className="h-3 w-3" />
                                                                <span>
                                                                    {alreadyNotified
                                                                        ? 'Terkirim'
                                                                        : 'Notif'}
                                                                </span>
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* =================================================================
                BARIS 2 KIRI & TENGAH (4 + 4 KOLOM): HISTOGRAM & RADAR UTILITAS
               ================================================================= */}
            <CommandCharts
                isDark={isDark}
                histogramWeek={histogramWeek}
                radarCategories={radarCategories}
                isLoading={isLoading}
            />

            {/* =================================================================
                BARIS 2 KANAN (4 KOLOM): MURNI LIVE ACTIVITY (SEJAJAR GRAFIK)
               ================================================================= */}
            <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.22 }}
                className={`relative flex h-full flex-col justify-between overflow-hidden rounded-[1.85rem] border p-4 sm:p-5 lg:col-span-4 ${matteCardClass}`}
            >
                <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[1.85rem] backdrop-blur-[4px] transition-colors duration-300 ${matteInnerClass}`}
                >
                    <div style={{ backgroundImage: grainSvg }} className="h-full w-full" />
                </div>

                <div className="relative z-10 flex h-full flex-col justify-between">
                    <div>
                        {/* Header Live Activity dengan Ikon Sinyal & Ikon Statis */}
                        <div
                            className={`flex items-start justify-between gap-2 border-b pb-3 ${
                                isDark ? 'border-white/12' : 'border-stone-900/12'
                            }`}
                        >
                            <div className="flex items-center gap-2">
                                <Rss
                                    className={`h-4 w-4 shrink-0 ${
                                        isDark ? 'text-orange-400' : 'text-orange-600'
                                    }`}
                                />
                                <div>
                                    <h3
                                        className={`font-['Plus_Jakarta_Sans',sans-serif] text-[13px] font-bold tracking-tight sm:text-sm ${
                                            isDark ? 'text-neutral-100' : 'text-[#1c1917]'
                                        }`}
                                    >
                                        Live Activity
                                    </h3>
                                    <p
                                        className={`mt-0.5 text-[10px] font-medium sm:text-[11px] ${
                                            isDark ? 'text-neutral-400' : 'text-stone-600'
                                        }`}
                                    >
                                        Aktivitas terbaru di lab
                                    </p>
                                </div>
                            </div>

                            <ScrollText
                                className={`h-4 w-4 shrink-0 ${
                                    isDark ? 'text-neutral-500' : 'text-stone-400'
                                }`}
                            />
                        </div>

                        {/* Timeline Vertikal dengan Ikon Kondisi */}
                        <div className="mt-3.5">
                            {activityLogs.length === 0 ? (
                                <p
                                    className={`py-6 text-[11px] ${
                                        isDark ? 'text-neutral-500' : 'text-stone-500'
                                    }`}
                                >
                                    Belum ada aktivitas tercatat di lab.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {activityLogs.map((log, idx) => {
                                        const isLast = idx === activityLogs.length - 1;
                                        return (
                                            <div
                                                key={log.id}
                                                className="flex items-start gap-2.5 text-[11px]"
                                            >
                                                {/* Jam Presisi */}
                                                <span
                                                    className={`w-9 shrink-0 pt-0.5 font-['Space_Grotesk',sans-serif] text-[10.5px] font-bold tabular-nums ${
                                                        isDark
                                                            ? 'text-neutral-300'
                                                            : 'text-stone-700'
                                                    }`}
                                                >
                                                    {log.timeLabel}
                                                </span>

                                                {/* Garis Vertikal & Ikon Kondisi */}
                                                <div className="relative flex flex-col items-center pt-0.5">
                                                    {log.status === 'Pending' && (
                                                        <Clock className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                                                    )}
                                                    {log.status === 'Approved' && (
                                                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                                                    )}
                                                    {log.status === 'Returned' && (
                                                        <RotateCcw className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                                    )}
                                                    {log.status === 'Rejected' && (
                                                        <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                                                    )}

                                                    {!isLast && (
                                                        <span
                                                            className={`mt-1 h-4.5 w-px ${
                                                                isDark
                                                                    ? 'bg-white/12'
                                                                    : 'bg-stone-300'
                                                            }`}
                                                        />
                                                    )}
                                                </div>

                                                {/* Keterangan Aktivitas */}
                                                <p
                                                    className={`min-w-0 flex-1 leading-snug ${
                                                        isDark
                                                            ? 'text-neutral-300'
                                                            : 'text-stone-700'
                                                    }`}
                                                >
                                                    <span className="font-bold">
                                                        {log.actorName}
                                                    </span>{' '}
                                                    {log.actorClass && (
                                                        <span className="opacity-80">
                                                            {log.actorClass}{' '}
                                                        </span>
                                                    )}
                                                    {log.description}{' '}
                                                    <span className="font-semibold">
                                                        {log.cameraName}
                                                    </span>
                                                    {log.adminNote && (
                                                        <span
                                                            className={`block text-[10px] ${
                                                                isDark
                                                                    ? 'text-neutral-400'
                                                                    : 'text-stone-500'
                                                            }`}
                                                        >
                                                            ({log.adminNote})
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </motion.div>
        </section>
    );
}
