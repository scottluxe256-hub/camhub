import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import {
    AlertTriangle,
    Camera,
    Check,
    Clock,
    History,
    MessageSquareText,
    ShieldAlert,
    ShieldCheck,
    X,
} from 'lucide-react';
import type { ModalAnchorOffset } from '../../logics/inventory';
import type { StudentMemberEntry } from '../../logics/admin/crew.helpers';

interface AdminCrewDetailModalProps {
    member: StudentMemberEntry | null;
    isDark: boolean;
    originOffset: ModalAnchorOffset;
    onClose: () => void;
    onSaveClearance: (userId: string, isHold: boolean, note: string) => void;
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

export default function AdminCrewDetailModal({
    member,
    isDark,
    originOffset,
    onClose,
    onSaveClearance,
}: AdminCrewDetailModalProps) {
    const [isClosing, setIsClosing] = useState(false);
    const [isArmed, setIsArmed] = useState(false);
    const [tailVars, setTailVars] = useState<ModalTailStyle>({});
    const [draftHold, setDraftHold] = useState(false);
    const [draftNote, setDraftNote] = useState('');
    const [savedFeedback, setSavedFeedback] = useState(false);

    const modalRef = useRef<HTMLDivElement | null>(null);
    const isOpen = Boolean(member);

    useEffect(() => {
        if (!member) return;
        setDraftHold(member.isManualHold);
        setDraftNote(member.adminNote);
        setSavedFeedback(false);
    }, [member]);

    // Tutup seketika saat AdminPinGate mengunci layar atau tab ditinggalkan
    useEffect(() => {
        if (!isOpen) return;

        const handleImmediateLock = () => {
            setIsClosing(false);
            setIsArmed(false);
            delete document.body.dataset.studioModalOpen;
            onClose();
        };

        const handleVisibility = () => {
            if (document.visibilityState === 'hidden') {
                handleImmediateLock();
            }
        };

        window.addEventListener('camhub:admin-locked', handleImmediateLock);
        window.addEventListener('camhub:lock-admin', handleImmediateLock);
        window.addEventListener('pagehide', handleImmediateLock);
        document.addEventListener('visibilitychange', handleVisibility);

        return () => {
            window.removeEventListener('camhub:admin-locked', handleImmediateLock);
            window.removeEventListener('camhub:lock-admin', handleImmediateLock);
            window.removeEventListener('pagehide', handleImmediateLock);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [isOpen, onClose]);

    useLayoutEffect(() => {
        if (!isOpen) {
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
            rect && rect.width > 0 ? rect.width : Math.min(vw * 0.92, 540);
        const height =
            rect && rect.height > 0 ? rect.height : vh * (isPortrait ? 0.78 : 0.8);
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
            nextVars['--genie-ox'] = `${Math.round(
                vw / 2 + originOffset.dx - rect.left
            )}px`;
            nextVars['--genie-oy'] = `${Math.round(
                vh / 2 + originOffset.dy - rect.top
            )}px`;
        }

        setTailVars(nextVars);
        setIsArmed(true);

        return () => {
            delete document.body.dataset.studioModalOpen;
        };
    }, [isOpen, originOffset]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') triggerClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    });

    if (
        !member ||
        typeof document === 'undefined' ||
        document.body.dataset.adminLocked === 'true'
    ) {
        return null;
    }

    const triggerClose = () => {
        if (isClosing) return;
        setIsClosing(true);
        window.setTimeout(() => {
            setIsClosing(false);
            onClose();
        }, 225);
    };

    const handleSave = () => {
        onSaveClearance(member.id, draftHold, draftNote);
        setSavedFeedback(true);
        window.setTimeout(() => setSavedFeedback(false), 1800);
    };

    const appliedVars: ModalTailStyle = {
        ...tailVars,
        ...(!isArmed
            ? { opacity: 0, transform: 'none', animation: 'none' }
            : {}),
    };

    return createPortal(
        <div
            onClick={triggerClose}
            className={`studio-genie-backdrop fixed inset-0 z-[45] flex items-center justify-center bg-black/60 p-3.5 sm:p-5 ${
                isClosing ? 'is-closing' : ''
            }`}
        >
            <div
                ref={modalRef}
                onClick={(e) => e.stopPropagation()}
                style={appliedVars}
                className={`studio-genie-modal relative flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-[1.75rem] border ${
                    isClosing ? 'is-closing' : ''
                } ${
                    isDark
                        ? 'border-white/12 bg-[#080707] text-neutral-100'
                        : 'border-stone-300 bg-[#f7f5f2] text-stone-900'
                }`}
            >
                {/* Header Dossier Siswa */}
                <div
                    className={`flex items-start justify-between gap-3 border-b px-5 py-4 ${
                        isDark ? 'border-white/10' : 'border-stone-300/80'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-orange-500/35 bg-orange-500/12 font-['Plus_Jakarta_Sans',sans-serif] text-base font-extrabold text-orange-500 uppercase">
                            <span>{member.fullName.charAt(0)}</span>
                            {member.photoUrl && (
                                <img
                                    src={member.photoUrl}
                                    alt={member.fullName}
                                    referrerPolicy="no-referrer"
                                    className="absolute inset-0 h-full w-full object-cover"
                                    onError={(e) => {
                                        (
                                            e.currentTarget as HTMLImageElement
                                        ).style.display = 'none';
                                    }}
                                />
                            )}
                        </div>
                        <div>
                            <div className="flex items-center gap-2 font-['Space_Grotesk',sans-serif] text-[10.5px] font-bold tracking-wider uppercase">
                                <span className="text-orange-500">
                                    MEMBER DOSSIER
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
                                    className={
                                        isDark
                                            ? 'text-neutral-400'
                                            : 'text-stone-500'
                                    }
                                >
                                    NIS {member.nis}
                                </span>
                            </div>
                            <h2 className="mt-0.5 font-['Plus_Jakarta_Sans',sans-serif] text-sm font-extrabold sm:text-base">
                                {member.fullName}
                            </h2>
                            <p
                                className={`text-[11px] font-medium ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                {member.kelas} • Disiplin{' '}
                                <strong className="text-emerald-500">
                                    {member.disciplineScore}%
                                </strong>{' '}
                                ({member.totalBorrows}x Pinjam)
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={triggerClose}
                        aria-label="Tutup detail member"
                        className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                            isDark
                                ? 'border-white/10 text-neutral-400 hover:text-white'
                                : 'border-stone-300 text-stone-500 hover:text-stone-900'
                        }`}
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Isi Scrollable */}
                <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                    {/* Gear yang Sedang Dipegang */}
                    <div>
                        <span
                            className={`flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider uppercase ${
                                isDark ? 'text-neutral-400' : 'text-stone-500'
                            }`}
                        >
                            <Camera className="h-3 w-3 text-orange-500" />
                            <span>Perangkat Aktif di Tangan Siswa</span>
                        </span>

                        {member.activeGears.length === 0 ? (
                            <p
                                className={`mt-1.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                                    isDark
                                        ? 'border-white/8 bg-[#050505] text-neutral-400'
                                        : 'border-stone-200 bg-white text-stone-500'
                                }`}
                            >
                                Tidak sedang membawa peralatan studio.
                            </p>
                        ) : (
                            <div
                                className={`mt-1.5 divide-y rounded-xl border ${
                                    isDark
                                        ? 'divide-white/8 border-white/10 bg-[#050505]'
                                        : 'divide-stone-200 border-stone-300 bg-white'
                                }`}
                            >
                                {member.activeGears.map((g) => (
                                    <div
                                        key={g.requestId}
                                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                                    >
                                        <div>
                                            <span className="font-['Space_Grotesk',sans-serif] font-bold text-orange-500">
                                                [{g.gearCode}]
                                            </span>{' '}
                                            <span className="font-bold">
                                                {g.gearName}
                                            </span>
                                        </div>
                                        <span
                                            className={`inline-flex items-center gap-1 font-['Space_Grotesk',sans-serif] text-[11px] font-bold ${
                                                g.isOverdue
                                                    ? 'text-rose-500'
                                                    : 'text-amber-500'
                                            }`}
                                        >
                                            <Clock className="h-3 w-3" />
                                            <span>
                                                {g.isOverdue
                                                    ? `Lewat ${g.dueTime}`
                                                    : `Batas ${g.dueTime}`}
                                            </span>
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Kontrol Izin Pinjam & Catatan Admin */}
                    <div
                        className={`rounded-2xl border p-3.5 ${
                            isDark
                                ? 'border-white/10 bg-[#050505]'
                                : 'border-stone-300/80 bg-white'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold">
                                Status Kelayakan Pinjam
                            </span>

                            <button
                                type="button"
                                onClick={() => setDraftHold((h) => !h)}
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                                    draftHold
                                        ? 'border-rose-500/50 bg-rose-500/12 text-rose-500'
                                        : 'border-emerald-500/50 bg-emerald-500/12 text-emerald-500'
                                }`}
                            >
                                {draftHold ? (
                                    <>
                                        <ShieldAlert className="h-3.5 w-3.5" />
                                        <span>Hold / Ditangguhkan</span>
                                    </>
                                ) : (
                                    <>
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                        <span>Lolos Pinjam</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {member.hasOverdueGear && !draftHold && (
                            <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-amber-500">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                <span>
                                    Otomatis Hold selama masih ada unit terlambat
                                    dikembalikan.
                                </span>
                            </p>
                        )}

                        <div className="mt-3">
                            <label
                                className={`block text-[10.5px] font-bold uppercase ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                Catatan Evaluasi Admin (Opsional)
                            </label>
                            <input
                                type="text"
                                value={draftNote}
                                onChange={(e) => setDraftNote(e.target.value)}
                                placeholder="Misal: Wajib cek kelengkapan baterai & lensa sebelum keluar..."
                                className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs font-medium focus:border-orange-500 focus:outline-none ${
                                    isDark
                                        ? 'border-white/10 bg-[#0d0c0b] text-neutral-100 placeholder:text-neutral-500'
                                        : 'border-stone-300 bg-[#f7f5f2] text-stone-900 placeholder:text-stone-400'
                                }`}
                            />
                        </div>

                        <div className="mt-3 flex justify-end">
                            <button
                                type="button"
                                onClick={handleSave}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-orange-500 active:scale-95"
                            >
                                {savedFeedback ? (
                                    <>
                                        <Check className="h-3.5 w-3.5" />
                                        <span>Tersimpan</span>
                                    </>
                                ) : (
                                    <span>Simpan Pengaturan</span>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Aspirasi / Feedback yang Pernah Dikirim Siswa */}
                    {member.feedbacks.length > 0 && (
                        <div>
                            <span
                                className={`flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider uppercase ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                <MessageSquareText className="h-3 w-3 text-orange-500" />
                                <span>
                                    Masukan & Aspirasi Siswa (
                                    {member.feedbacks.length})
                                </span>
                            </span>

                            <div
                                className={`mt-1.5 divide-y rounded-xl border ${
                                    isDark
                                        ? 'divide-white/8 border-white/10 bg-[#050505]'
                                        : 'divide-stone-200 border-stone-300 bg-white'
                                }`}
                            >
                                {member.feedbacks.map((fb) => (
                                    <div key={fb.id} className="px-3.5 py-2.5">
                                        <p className="text-xs leading-relaxed">
                                            "{fb.message}"
                                        </p>
                                        <span
                                            className={`mt-1 block font-['Space_Grotesk',sans-serif] text-[10px] font-bold ${
                                                isDark
                                                    ? 'text-neutral-500'
                                                    : 'text-stone-400'
                                            }`}
                                        >
                                            {fb.createdAtLabel}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Riwayat Peminjaman Pribadi */}
                    <div>
                        <span
                            className={`flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider uppercase ${
                                isDark ? 'text-neutral-400' : 'text-stone-500'
                            }`}
                        >
                            <History className="h-3 w-3 text-orange-500" />
                            <span>
                                Log Peminjaman Pribadi (
                                {member.recentHistory.length})
                            </span>
                        </span>

                        {member.recentHistory.length === 0 ? (
                            <p
                                className={`mt-1.5 rounded-xl border px-3.5 py-3 text-xs ${
                                    isDark
                                        ? 'border-white/8 bg-[#050505] text-neutral-400'
                                        : 'border-stone-200 bg-white text-stone-500'
                                }`}
                            >
                                Belum pernah melakukan peminjaman alat.
                            </p>
                        ) : (
                            <div
                                className={`mt-1.5 divide-y rounded-xl border ${
                                    isDark
                                        ? 'divide-white/8 border-white/10 bg-[#050505]'
                                        : 'divide-stone-200 border-stone-300 bg-white'
                                }`}
                            >
                                {member.recentHistory.slice(0, 6).map((h) => (
                                    <div
                                        key={h.id}
                                        className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate font-bold">
                                                <span className="font-['Space_Grotesk',sans-serif] text-orange-500">
                                                    [{h.gearCode}]
                                                </span>{' '}
                                                {h.gearName}
                                            </p>
                                            <p
                                                className={`text-[10.5px] ${
                                                    isDark
                                                        ? 'text-neutral-400'
                                                        : 'text-stone-500'
                                                }`}
                                            >
                                                {h.borrowDate} • {h.timeRange}
                                            </p>
                                        </div>

                                        <span
                                            className={`shrink-0 text-[11px] font-bold ${
                                                h.statusLabel === 'Tepat Waktu'
                                                    ? 'text-emerald-500'
                                                    : h.statusLabel ===
                                                        'Terlambat'
                                                      ? 'text-amber-500'
                                                      : h.statusLabel ===
                                                          'Sedang Dipinjam'
                                                        ? 'text-orange-500'
                                                        : 'text-neutral-400'
                                            }`}
                                        >
                                            {h.statusLabel}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
