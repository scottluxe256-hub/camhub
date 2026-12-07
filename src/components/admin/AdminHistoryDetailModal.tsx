import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
    Calendar,
    Clock,
    FileText,
    Printer,
    User,
    X,
} from 'lucide-react';
import type { ModalAnchorOffset } from '../../logics/inventory';
import type {
    HistoryAuditStatus,
    HistoryLogEntry,
} from '../../logics/admin/useAdminHistory';
import { InventoryCodeMicroIcon } from './CatalogMicroIcons';

interface AdminHistoryDetailModalProps {
    entry: HistoryLogEntry | null;
    isDark: boolean;
    originOffset: ModalAnchorOffset;
    onClose: () => void;
    onPrintSingle: (entry: HistoryLogEntry) => void;
}

type ModalTailStyle = CSSProperties &
    Partial<
        Record<
            | '--genie-dx'
            | '--genie-dy'
            | '--genie-ox'
            | '--genie-oy'
            | '--genie-ang'
            | '--genie-neg-ang'
            | '--genie-sx'
            | '--genie-sy',
            string
        >
    >;

function computeAngleDeg(dx: number, dy: number): number {
    if (Math.hypot(dx, dy) < 4) return 0;
    return Math.round(Math.atan2(dy, dx) * (180 / Math.PI) * 10) / 10;
}

export function HistoryAuditMicroIcon({
    status,
    className = 'h-3 w-3 shrink-0',
}: {
    status: HistoryAuditStatus;
    className?: string;
}) {
    if (status === 'Terlambat') {
        return (
            <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <circle
                    cx="8"
                    cy="8"
                    r="5.8"
                    fill="currentColor"
                    fillOpacity="0.2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
                <path
                    d="M8 4.8V8.2L10.3 9.6"
                    stroke="currentColor"
                    strokeWidth="1.55"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        );
    }

    if (status === 'Dibatalkan') {
        return (
            <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <circle
                    cx="8"
                    cy="8"
                    r="5.8"
                    fill="currentColor"
                    fillOpacity="0.18"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
                <path
                    d="M5.8 5.8L10.2 10.2M10.2 5.8L5.8 10.2"
                    stroke="currentColor"
                    strokeWidth="1.55"
                    strokeLinecap="round"
                />
            </svg>
        );
    }

    // Tepat Waktu
    return (
        <svg
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <circle
                cx="8"
                cy="8"
                r="5.8"
                fill="currentColor"
                fillOpacity="0.2"
                stroke="currentColor"
                strokeWidth="1.5"
            />
            <path
                d="M5.3 8.1L7.1 9.9L10.8 6.1"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export default function AdminHistoryDetailModal({
    entry,
    isDark,
    originOffset,
    onClose,
    onPrintSingle,
}: AdminHistoryDetailModalProps) {
    const [isClosing, setIsClosing] = useState(false);
    const [isArmed, setIsArmed] = useState(false);
    const [tailVars, setTailVars] = useState<ModalTailStyle>({});
    const modalRef = useRef<HTMLDivElement | null>(null);

    useLayoutEffect(() => {
        if (!entry) {
            setIsArmed(false);
            setIsClosing(false);
            return;
        }
        document.body.dataset.studioModalOpen = 'true';

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const isPortrait = vh > vw;
        const dx = Math.round(originOffset.dx);
        const dy = Math.round(originOffset.dy);
        const ang = computeAngleDeg(dx, dy);

        const rect = modalRef.current?.getBoundingClientRect();
        const width =
            rect && rect.width > 0 ? rect.width : Math.min(vw * 0.92, 520);
        const height =
            rect && rect.height > 0
                ? rect.height
                : isPortrait
                  ? vh * 0.72
                  : vh * 0.74;
        const diag = Math.max(1, Math.hypot(width, height));
        const minSide = Math.max(1, Math.min(width, height));

        const sx = Math.max(
            0.08,
            Math.min(0.2, +((isPortrait ? 62 : 74) / diag).toFixed(3))
        );
        const sy = Math.max(
            0.016,
            Math.min(0.055, +((isPortrait ? 14 : 11) / minSide).toFixed(3))
        );

        const nextVars: ModalTailStyle = {
            '--genie-dx': `${dx}px`,
            '--genie-dy': `${dy}px`,
            '--genie-ang': `${ang}deg`,
            '--genie-neg-ang': `${-ang}deg`,
            '--genie-sx': `${sx}`,
            '--genie-sy': `${sy}`,
        };

        if (rect && rect.width > 0 && rect.height > 0) {
            const triggerX = vw / 2 + originOffset.dx;
            const triggerY = vh / 2 + originOffset.dy;
            nextVars['--genie-ox'] = `${Math.round(triggerX - rect.left)}px`;
            nextVars['--genie-oy'] = `${Math.round(triggerY - rect.top)}px`;
        }

        setTailVars(nextVars);
        setIsArmed(true);

        return () => {
            delete document.body.dataset.studioModalOpen;
        };
    }, [entry, originOffset]);

    if (!entry || typeof document === 'undefined') return null;

    const triggerAnimatedClose = () => {
        if (isClosing) return;
        setIsClosing(true);
        window.setTimeout(() => {
            setIsClosing(false);
            onClose();
        }, 225);
    };

    const appliedVars: ModalTailStyle = {
        ...tailVars,
        ...(!isArmed
            ? { opacity: 0, transform: 'none', animation: 'none' }
            : {}),
    };

    const statusColor =
        entry.auditStatus === 'Tepat Waktu'
            ? isDark
                ? 'text-emerald-400'
                : 'text-emerald-600'
            : entry.auditStatus === 'Terlambat'
              ? isDark
                  ? 'text-amber-400'
                  : 'text-amber-600'
              : isDark
                ? 'text-neutral-400'
                : 'text-stone-500';

    const boxClass = isDark
        ? 'rounded-2xl border border-white/10 bg-[#1a1715] p-3.5'
        : 'rounded-2xl border border-stone-200 bg-white p-3.5';

    return createPortal(
        <div
            onClick={triggerAnimatedClose}
            className={`studio-genie-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5 ${
                isClosing ? 'is-closing' : ''
            }`}
        >
            <div
                ref={modalRef}
                onClick={(e) => e.stopPropagation()}
                style={appliedVars}
                className={`studio-genie-modal relative flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-[1.85rem] border ${
                    isClosing ? 'is-closing' : ''
                } ${
                    isDark
                        ? 'border-white/12 bg-[#141211] text-neutral-100'
                        : 'border-stone-300 bg-[#fafaf9] text-stone-900'
                }`}
            >
                {/* Header Modal */}
                <div
                    className={`flex items-center justify-between border-b px-5 py-4 ${
                        isDark ? 'border-white/10' : 'border-stone-200'
                    }`}
                >
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-['Space_Grotesk',sans-serif] text-xs font-bold tracking-wider text-orange-500 uppercase">
                                {entry.bookingCode}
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
                                className={`inline-flex items-center gap-1 text-xs font-bold ${statusColor}`}
                            >
                                <HistoryAuditMicroIcon
                                    status={entry.auditStatus}
                                    className="h-3 w-3"
                                />
                                <span>{entry.auditStatus}</span>
                            </span>
                        </div>
                        <h2 className="mt-0.5 font-['Plus_Jakarta_Sans',sans-serif] text-sm font-extrabold tracking-tight sm:text-base">
                            Detail Log Audit Peminjaman
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={triggerAnimatedClose}
                        aria-label="Tutup detail"
                        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                            isDark
                                ? 'border-white/10 text-neutral-400 hover:border-white/25 hover:text-white'
                                : 'border-stone-300 text-stone-500 hover:border-stone-400 hover:text-stone-900'
                        }`}
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
                    {/* Info Perangkat */}
                    <div className={`flex items-center gap-3.5 ${boxClass}`}>
                        <div
                            className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border p-2 ${
                                isDark
                                    ? 'border-white/8 bg-[#0d0c0b]'
                                    : 'border-stone-200 bg-stone-100'
                            }`}
                        >
                            <img
                                src={entry.gearImage || '/kamera.webp'}
                                alt={entry.gearName}
                                className="h-12 w-12 object-contain"
                                onError={(e) => {
                                    (
                                        e.currentTarget as HTMLImageElement
                                    ).src = '/kamera.webp';
                                }}
                            />
                        </div>
                        <div className="min-w-0 flex-1">
                            <span className="inline-flex items-center gap-1 font-['Space_Grotesk',sans-serif] text-[11px] font-bold text-orange-500 uppercase">
                                <InventoryCodeMicroIcon
                                    code={entry.gearCode}
                                    tipe={entry.gearType}
                                    className="h-3 w-3"
                                />
                                <span>{entry.gearCode}</span>
                            </span>
                            <p className="truncate text-sm font-extrabold">
                                {entry.gearName}
                            </p>
                            <p
                                className={`text-[11px] ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                {entry.gearType}
                            </p>
                        </div>
                    </div>

                    {/* Info Kru Peminjam */}
                    <div className={boxClass}>
                        <div className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-orange-500 uppercase">
                            <User className="h-3 w-3" />
                            <span>Identitas Peminjam</span>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                            <div>
                                <span
                                    className={`block text-[10px] ${
                                        isDark
                                            ? 'text-neutral-400'
                                            : 'text-stone-500'
                                    }`}
                                >
                                    Nama Lengkap
                                </span>
                                <span className="font-bold">
                                    {entry.borrowerName}
                                </span>
                            </div>
                            <div>
                                <span
                                    className={`block text-[10px] ${
                                        isDark
                                            ? 'text-neutral-400'
                                            : 'text-stone-500'
                                    }`}
                                >
                                    Kelas / NIS
                                </span>
                                <span className="font-bold">
                                    {entry.borrowerClass} ({entry.borrowerNis})
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Linimasa Waktu */}
                    <div className={boxClass}>
                        <div className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-orange-500 uppercase">
                            <Clock className="h-3 w-3" />
                            <span>Linimasa Pemakaian</span>
                        </div>

                        <div
                            className={`mt-2.5 grid grid-cols-3 divide-x text-xs ${
                                isDark ? 'divide-white/10' : 'divide-stone-200'
                            }`}
                        >
                            <div className="pr-2">
                                <span
                                    className={`block text-[10px] ${
                                        isDark
                                            ? 'text-neutral-400'
                                            : 'text-stone-500'
                                    }`}
                                >
                                    Jam Ambil
                                </span>
                                <span className="font-['Space_Grotesk',sans-serif] font-bold tabular-nums">
                                    {entry.jam_mulai.slice(0, 5)} WIB
                                </span>
                            </div>
                            <div className="px-2.5">
                                <span
                                    className={`block text-[10px] ${
                                        isDark
                                            ? 'text-neutral-400'
                                            : 'text-stone-500'
                                    }`}
                                >
                                    Batas Kembali
                                </span>
                                <span className="font-['Space_Grotesk',sans-serif] font-bold tabular-nums">
                                    {entry.formattedDueTime} WIB
                                </span>
                            </div>
                            <div className="pl-2.5">
                                <span
                                    className={`block text-[10px] ${
                                        isDark
                                            ? 'text-neutral-400'
                                            : 'text-stone-500'
                                    }`}
                                >
                                    Aktual Kembali
                                </span>
                                <span
                                    className={`font-['Space_Grotesk',sans-serif] font-bold tabular-nums ${statusColor}`}
                                >
                                    {entry.formattedReturnedTime}
                                    {entry.auditStatus !== 'Dibatalkan'
                                        ? ' WIB'
                                        : ''}
                                </span>
                            </div>
                        </div>

                        <div
                            className={`mt-2.5 flex items-center justify-between border-t pt-2 text-[11px] ${
                                isDark
                                    ? 'border-white/8 text-neutral-400'
                                    : 'border-stone-200 text-stone-500'
                            }`}
                        >
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-orange-500" />
                                <span>{entry.formattedBorrowDate}</span>
                            </span>
                            <span>
                                Durasi: <strong>{entry.durationLabel}</strong>
                                {entry.lateLabel ? ` (${entry.lateLabel})` : ''}
                            </span>
                        </div>
                    </div>

                    {/* Keperluan & Catatan Admin */}
                    <div className={boxClass}>
                        <div className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider text-orange-500 uppercase">
                            <FileText className="h-3 w-3" />
                            <span>Keperluan & Catatan Verifikasi</span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed">
                            <span
                                className={
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }
                            >
                                Keperluan:{' '}
                            </span>
                            {entry.alasan_pinjam || '-'}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed">
                            <span
                                className={
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }
                            >
                                Catatan Admin:{' '}
                            </span>
                            <span className="font-semibold">
                                {entry.catatan_admin ||
                                    'Tidak ada catatan tambahan.'}
                            </span>
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <div
                    className={`flex items-center justify-between gap-2.5 border-t px-5 py-3.5 ${
                        isDark ? 'border-white/10' : 'border-stone-200'
                    }`}
                >
                    <button
                        type="button"
                        onClick={() => onPrintSingle(entry)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border bg-transparent px-3.5 py-2 text-xs font-bold transition-colors ${
                            isDark
                                ? 'border-white/14 text-neutral-200 hover:border-orange-500/50 hover:text-orange-400'
                                : 'border-stone-300 text-stone-700 hover:border-orange-500 hover:text-orange-600'
                        }`}
                    >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Cetak Bukti</span>
                    </button>

                    <button
                        type="button"
                        onClick={triggerAnimatedClose}
                        className="cursor-pointer rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-500"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
