import { memo, useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
    X,
    Search,
    UserCheck,
    Camera,
    Clock,
    FileText,
    CheckCircle2,
    AlertCircle,
    Loader2,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Lock,
    Coffee,
} from 'lucide-react';
import StudioTimePickerModal from './StudioTimePickerModal';
import {
    ADMIN_REASON_PRESETS,
    formatReadableDate,
    type CalendarDayCell,
    type LiteCamera,
    type LiteStudent,
    type TimelineVisualSlot,
} from '../../logics/admin/adminBookingTypes';
import { useAdminBookingModal } from '../../logics/admin/useAdminBookingModal';
import { useGenieModalOrigin } from '../../logics/admin/useGenieModalOrigin';

interface AdminBookingModalProps {
    isOpen: boolean;
    onClose: () => void;
    isDark: boolean;
}

const BOOKING_SCROLLBAR_STYLES = `
  .booking-scroll-dark {
    scrollbar-width: thin;
    scrollbar-color: rgba(249, 115, 22, 0.48) rgba(255, 255, 255, 0.04);
  }
  .booking-scroll-dark::-webkit-scrollbar {
    width: 5px;
    height: 5px;
  }
  .booking-scroll-dark::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.03);
    border-radius: 9999px;
    margin-block: 6px;
  }
  .booking-scroll-dark::-webkit-scrollbar-thumb {
    background: linear-gradient(180deg, rgba(251, 146, 60, 0.55), rgba(234, 88, 12, 0.45));
    border-radius: 9999px;
    border: 1px solid rgba(255, 255, 255, 0.06);
  }
  .booking-scroll-dark::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(180deg, rgba(251, 146, 60, 0.85), rgba(249, 115, 22, 0.8));
  }

  .booking-scroll-light {
    scrollbar-width: thin;
    scrollbar-color: rgba(234, 88, 12, 0.42) rgba(28, 25, 23, 0.06);
  }
  .booking-scroll-light::-webkit-scrollbar {
    width: 5px;
    height: 5px;
  }
  .booking-scroll-light::-webkit-scrollbar-track {
    background: rgba(28, 25, 23, 0.05);
    border-radius: 9999px;
    margin-block: 6px;
  }
  .booking-scroll-light::-webkit-scrollbar-thumb {
    background: linear-gradient(180deg, rgba(249, 115, 22, 0.5), rgba(234, 88, 12, 0.45));
    border-radius: 9999px;
    border: 1px solid rgba(255, 255, 255, 0.55);
  }
  .booking-scroll-light::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(180deg, rgba(234, 88, 12, 0.8), rgba(194, 65, 12, 0.78));
  }
`;

const StudentSelectorSection = memo(function StudentSelectorSection({
    isDark,
    isContentReady,
    isLoadingData,
    studentQuery,
    onQueryChange,
    filteredStudents,
    selectedStudent,
    onSelectStudent,
}: {
    isDark: boolean;
    isContentReady: boolean;
    isLoadingData: boolean;
    studentQuery: string;
    onQueryChange: (val: string) => void;
    filteredStudents: LiteStudent[];
    selectedStudent: LiteStudent | null;
    onSelectStudent: (student: LiteStudent | null) => void;
}) {
    const scrollThemeClass = isDark ? 'booking-scroll-dark' : 'booking-scroll-light';

    return (
        <div>
            <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold">
                    <UserCheck
                        className={`h-4 w-4 ${isDark ? 'text-amber-400' : 'text-orange-600'}`}
                    />
                    <span>1. Pilih Akun Siswa</span>
                </label>
                {selectedStudent && (
                    <button
                        type="button"
                        onClick={() => onSelectStudent(null)}
                        className={`text-[11px] font-bold ${
                            isDark
                                ? 'text-amber-400 hover:underline'
                                : 'text-orange-600 hover:underline'
                        }`}
                    >
                        Ganti Siswa
                    </button>
                )}
            </div>

            {!selectedStudent ? (
                <div className="mt-2">
                    <div className="relative">
                        <Search
                            className={`pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${
                                isDark ? 'text-neutral-500' : 'text-stone-400'
                            }`}
                        />
                        <input
                            type="text"
                            value={studentQuery}
                            onChange={(e) => onQueryChange(e.target.value)}
                            placeholder="Cari nama siswa, NIS, atau kelas..."
                            className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs font-medium outline-none transition-colors ${
                                isDark
                                    ? 'border-white/12 bg-black/45 text-neutral-100 placeholder:text-neutral-500 focus:border-orange-500/60'
                                    : 'border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:border-orange-500'
                            }`}
                        />
                    </div>

                    {/* Tinggi dikunci agar tepat 3 akun siswa tampil penuh di layar */}
                    <div
                        className={`mt-2 h-[11.5rem] divide-y overflow-y-auto rounded-2xl border ${scrollThemeClass} ${
                            isDark
                                ? 'divide-white/8 border-white/10 bg-black/35'
                                : 'divide-stone-200 border-stone-300 bg-white'
                        }`}
                    >
                        {!isContentReady || isLoadingData ? (
                            <div className="flex h-full items-center justify-center gap-2 text-xs opacity-70">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Memuat akun siswa...</span>
                            </div>
                        ) : filteredStudents.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs opacity-60">
                                Akun siswa tidak ditemukan.
                            </div>
                        ) : (
                            filteredStudents.map((st) => (
                                <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => onSelectStudent(st)}
                                    className={`flex h-[3.75rem] w-full items-center justify-between gap-2 px-3.5 text-left transition-colors ${
                                        isDark
                                            ? 'hover:bg-white/[0.06]'
                                            : 'hover:bg-orange-50/70'
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-bold">
                                            {st.nama_lengkap || 'Tanpa Nama'}
                                        </p>
                                        <p
                                            className={`mt-0.5 text-[10.5px] ${
                                                isDark
                                                    ? 'text-neutral-400'
                                                    : 'text-stone-500'
                                            }`}
                                        >
                                            NIS: {st.nis || '-'} • {st.kelas || 'Kelas -'}
                                        </p>
                                    </div>
                                    <span
                                        className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                                            isDark
                                                ? 'bg-orange-500/15 text-amber-400'
                                                : 'bg-orange-100 text-orange-700'
                                        }`}
                                    >
                                        Pilih
                                    </span>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            ) : (
                <div
                    className={`mt-2 grid grid-cols-1 gap-2 rounded-2xl border p-3.5 sm:grid-cols-3 ${
                        isDark
                            ? 'border-orange-500/35 bg-orange-500/[0.07]'
                            : 'border-orange-500/35 bg-orange-50/70'
                    }`}
                >
                    <div>
                        <span className="block text-[9.5px] font-bold uppercase tracking-wider opacity-65">
                            Nama Lengkap
                        </span>
                        <p className="mt-0.5 truncate text-xs font-bold">
                            {selectedStudent.nama_lengkap || '-'}
                        </p>
                    </div>
                    <div>
                        <span className="block text-[9.5px] font-bold uppercase tracking-wider opacity-65">
                            NIS
                        </span>
                        <p className="mt-0.5 font-['Space_Grotesk',sans-serif] text-xs font-bold tabular-nums">
                            {selectedStudent.nis || '-'}
                        </p>
                    </div>
                    <div>
                        <span className="block text-[9.5px] font-bold uppercase tracking-wider opacity-65">
                            Kelas
                        </span>
                        <p className="mt-0.5 text-xs font-bold">
                            {selectedStudent.kelas || '-'}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
});

const CameraSelectorSection = memo(function CameraSelectorSection({
    isDark,
    isContentReady,
    cameraQuery,
    onQueryChange,
    availableCameras,
    selectedCamera,
    onSelectCamera,
}: {
    isDark: boolean;
    isContentReady: boolean;
    cameraQuery: string;
    onQueryChange: (val: string) => void;
    availableCameras: LiteCamera[];
    selectedCamera: LiteCamera | null;
    onSelectCamera: (cam: LiteCamera) => void;
}) {
    const scrollThemeClass = isDark ? 'booking-scroll-dark' : 'booking-scroll-light';

    return (
        <div>
            <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold">
                    <Camera
                        className={`h-4 w-4 ${isDark ? 'text-amber-400' : 'text-orange-600'}`}
                    />
                    <span>2. Pilih Unit Tersedia</span>
                </label>
                <span className="text-[10.5px] font-semibold opacity-65">
                    {availableCameras.length} unit siap pakai
                </span>
            </div>

            <div className="relative mt-2">
                <Search
                    className={`pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${
                        isDark ? 'text-neutral-500' : 'text-stone-400'
                    }`}
                />
                <input
                    type="text"
                    value={cameraQuery}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="Filter nama kamera atau kode inventaris..."
                    className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs font-medium outline-none transition-colors ${
                        isDark
                            ? 'border-white/12 bg-black/45 text-neutral-100 placeholder:text-neutral-500 focus:border-orange-500/60'
                            : 'border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:border-orange-500'
                    }`}
                />
            </div>

            {/* Tinggi dikunci agar tepat 3 baris unit kamera tampil penuh di layar */}
            <div
                className={`mt-2 grid h-[12rem] auto-rows-[3.65rem] grid-cols-1 gap-2 overflow-y-auto pr-1.5 sm:grid-cols-2 ${scrollThemeClass}`}
            >
                {!isContentReady ? (
                    <div className="col-span-full flex h-full items-center justify-center gap-2 text-xs opacity-70">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Menyiapkan unit...</span>
                    </div>
                ) : availableCameras.length === 0 ? (
                    <div className="col-span-full flex h-full items-center justify-center text-xs opacity-60">
                        Tidak ada unit tersedia yang cocok.
                    </div>
                ) : (
                    availableCameras.map((cam) => {
                        const isPicked = selectedCamera?.id === cam.id;
                        return (
                            <button
                                key={cam.id}
                                type="button"
                                onClick={() => onSelectCamera(cam)}
                                className={`flex h-[3.65rem] items-center justify-between gap-2 rounded-2xl border px-3 text-left transition-colors ${
                                    isPicked
                                        ? isDark
                                            ? 'border-orange-500 bg-orange-500/15'
                                            : 'border-orange-600 bg-orange-50'
                                        : isDark
                                          ? 'border-white/10 bg-black/35 hover:border-white/25'
                                          : 'border-stone-300 bg-white hover:border-stone-400'
                                }`}
                            >
                                <div className="min-w-0">
                                    <span
                                        className={`block font-['Space_Grotesk',sans-serif] text-[10.5px] font-bold ${
                                            isDark ? 'text-amber-400' : 'text-orange-600'
                                        }`}
                                    >
                                        {cam.kode_inventaris}
                                    </span>
                                    <p className="truncate text-xs font-bold">
                                        {cam.nama_barang}
                                    </p>
                                </div>
                                <span
                                    className={`shrink-0 rounded-lg px-2 py-0.5 font-['Space_Grotesk',sans-serif] text-[10px] font-bold tabular-nums ${
                                        isDark
                                            ? 'bg-emerald-500/15 text-emerald-400'
                                            : 'bg-emerald-100 text-emerald-700'
                                    }`}
                                >
                                    Stok {cam.stok}
                                </span>
                            </button>
                        );
                    })
                )}
            </div>
        </div>
    );
});

const SchedulePickerSection = memo(function SchedulePickerSection({
    isDark,
    isLoadingSlots,
    hasSelectedCamera,
    timelineSlots,
    borrowDate,
    startTime,
    endTime,
    isScheduleSelectionValid,
    onOpenDatePopup,
    onOpenTimePopup,
}: {
    isDark: boolean;
    isLoadingSlots: boolean;
    hasSelectedCamera: boolean;
    timelineSlots: TimelineVisualSlot[];
    borrowDate: string;
    startTime: string;
    endTime: string;
    isScheduleSelectionValid: boolean;
    onOpenDatePopup: () => void;
    onOpenTimePopup: (target: 'start' | 'end') => void;
}) {
    return (
        <div>
            <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold">
                    <Clock
                        className={`h-4 w-4 ${isDark ? 'text-amber-400' : 'text-orange-600'}`}
                    />
                    <span>3. Waktu Keluar & Kembali (07:00 – 15:00)</span>
                </label>
                {isLoadingSlots && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-500" />
                )}
            </div>

            {hasSelectedCamera && timelineSlots.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                    {timelineSlots.map((slot, idx) => {
                        if (slot.type === 'free') {
                            return (
                                <span
                                    key={idx}
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-['Space_Grotesk',sans-serif] text-[10.5px] font-bold ${
                                        isDark
                                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                                            : 'border-emerald-300 bg-emerald-50 text-emerald-700'
                                    }`}
                                >
                                    <CheckCircle2 className="h-3 w-3" />
                                    {slot.start}–{slot.end} Tersedia
                                </span>
                            );
                        }
                        if (slot.type === 'break') {
                            return (
                                <span
                                    key={idx}
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-['Space_Grotesk',sans-serif] text-[10.5px] font-bold ${
                                        isDark
                                            ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                                            : 'border-amber-300 bg-amber-50 text-amber-700'
                                    }`}
                                >
                                    <Coffee className="h-3 w-3" />
                                    {slot.start}–{slot.end} Istirahat
                                </span>
                            );
                        }
                        return (
                            <span
                                key={idx}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-['Space_Grotesk',sans-serif] text-[10.5px] font-bold ${
                                    isDark
                                        ? 'border-white/10 bg-white/[0.05] text-neutral-400'
                                        : 'border-stone-300 bg-stone-200/80 text-stone-600'
                                }`}
                            >
                                <Lock className="h-3 w-3" />
                                {slot.start}–{slot.end} Penuh
                            </span>
                        );
                    })}
                </div>
            )}

            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                    type="button"
                    onClick={onOpenDatePopup}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                        isDark
                            ? 'border-white/12 bg-black/40 hover:border-orange-500/50'
                            : 'border-stone-300 bg-white hover:border-orange-500'
                    }`}
                >
                    <div className="min-w-0">
                        <span className="block text-[10px] font-bold uppercase tracking-wider opacity-65">
                            Tanggal
                        </span>
                        <span className="mt-0.5 block truncate font-['Space_Grotesk',sans-serif] text-xs font-bold">
                            {formatReadableDate(borrowDate)}
                        </span>
                    </div>
                    <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border ${
                            isDark
                                ? 'border-white/12 bg-white/[0.05] text-amber-400'
                                : 'border-stone-300 bg-stone-100 text-orange-600'
                        }`}
                    >
                        <CalendarDays className="h-3.5 w-3.5" />
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => onOpenTimePopup('start')}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                        isDark
                            ? 'border-white/12 bg-black/40 hover:border-orange-500/50'
                            : 'border-stone-300 bg-white hover:border-orange-500'
                    }`}
                >
                    <div>
                        <span className="block text-[10px] font-bold uppercase tracking-wider opacity-65">
                            Jam Keluar
                        </span>
                        <span className="mt-0.5 block font-['Space_Grotesk',sans-serif] text-sm font-bold tabular-nums">
                            {startTime}{' '}
                            <span className="text-[10px] font-semibold opacity-60">WIB</span>
                        </span>
                    </div>
                    <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border ${
                            isDark
                                ? 'border-white/12 bg-white/[0.05] text-amber-400'
                                : 'border-stone-300 bg-stone-100 text-orange-600'
                        }`}
                    >
                        <Clock className="h-3.5 w-3.5" />
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => onOpenTimePopup('end')}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                        isDark
                            ? 'border-white/12 bg-black/40 hover:border-orange-500/50'
                            : 'border-stone-300 bg-white hover:border-orange-500'
                    }`}
                >
                    <div>
                        <span className="block text-[10px] font-bold uppercase tracking-wider opacity-65">
                            Jam Kembali
                        </span>
                        <span className="mt-0.5 block font-['Space_Grotesk',sans-serif] text-sm font-bold tabular-nums">
                            {endTime}{' '}
                            <span className="text-[10px] font-semibold opacity-60">WIB</span>
                        </span>
                    </div>
                    <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border ${
                            isDark
                                ? 'border-white/12 bg-white/[0.05] text-amber-400'
                                : 'border-stone-300 bg-stone-100 text-orange-600'
                        }`}
                    >
                        <Clock className="h-3.5 w-3.5" />
                    </span>
                </button>
            </div>

            {!isScheduleSelectionValid && (
                <p className="mt-1.5 text-[11px] font-bold text-rose-500">
                    Rentang jam dipilih bertabrakan dengan jadwal yang sudah ada atau melewati
                    batas 15:00 WIB.
                </p>
            )}
        </div>
    );
});

const StudioDatePopup = memo(function StudioDatePopup({
    isOpen,
    isDark,
    borrowDate,
    calendarMonth,
    calendarDays,
    onPrevMonth,
    onNextMonth,
    onSelectDate,
    onClose,
}: {
    isOpen: boolean;
    isDark: boolean;
    borrowDate: string;
    calendarMonth: Date;
    calendarDays: Array<CalendarDayCell | null>;
    onPrevMonth: () => void;
    onNextMonth: () => void;
    onSelectDate: (iso: string) => void;
    onClose: () => void;
}) {
    if (!isOpen) return null;

    return (
        <div
            data-booking-submodal="true"
            onClick={onClose}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-xs rounded-[1.75rem] border p-4 ${
                    isDark
                        ? 'border-white/12 bg-[#161312] text-neutral-100'
                        : 'border-stone-300 bg-[#f8f7f5] text-stone-900'
                }`}
            >
                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        onClick={onPrevMonth}
                        className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                            isDark ? 'border-white/12' : 'border-stone-300'
                        }`}
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>

                    <span className="font-['Plus_Jakarta_Sans',sans-serif] text-xs font-bold">
                        {calendarMonth.toLocaleDateString('id-ID', {
                            month: 'long',
                            year: 'numeric',
                        })}
                    </span>

                    <button
                        type="button"
                        onClick={onNextMonth}
                        className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                            isDark ? 'border-white/12' : 'border-stone-300'
                        }`}
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>

                <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-bold opacity-60">
                    {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
                        <span key={d}>{d}</span>
                    ))}
                </div>

                <div className="mt-1.5 grid grid-cols-7 gap-1">
                    {calendarDays.map((cell, i) => {
                        if (!cell) return <span key={`empty-${i}`} />;
                        const active = borrowDate === cell.iso;
                        return (
                            <button
                                key={cell.iso}
                                type="button"
                                onClick={() => {
                                    onSelectDate(cell.iso);
                                    onClose();
                                }}
                                className={`flex h-8 w-full items-center justify-center rounded-lg font-['Space_Grotesk',sans-serif] text-xs font-bold tabular-nums transition-colors ${
                                    active
                                        ? isDark
                                            ? 'bg-orange-500 text-white'
                                            : 'bg-orange-600 text-white'
                                        : isDark
                                          ? 'hover:bg-white/[0.08]'
                                          : 'hover:bg-stone-200/70'
                                }`}
                            >
                                {cell.day}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
});

export default function AdminBookingModal({
    isOpen,
    onClose,
    isDark,
}: AdminBookingModalProps) {
    const [isClosing, setIsClosing] = useState(false);

    useEffect(() => {
        if (isOpen) setIsClosing(false);
    }, [isOpen]);

    const requestClose = useCallback(() => {
        if (isClosing) return;
        setIsClosing(true);
        window.setTimeout(() => {
            setIsClosing(false);
            onClose();
        }, 310);
    }, [isClosing, onClose]);

    const ignoreSubmodalUntilRef = useRef<number>(0);
    const booking = useAdminBookingModal({ isOpen, onClose: requestClose });
    const genieVars = useGenieModalOrigin(isOpen, 'fab-bottom-right');

    const handleOpenDatePopup = useCallback(() => {
        ignoreSubmodalUntilRef.current = Date.now() + 500;
        booking.setIsDatePopupOpen(true);
    }, [booking]);

    const handleOpenTimePopup = useCallback(
        (target: 'start' | 'end') => {
            ignoreSubmodalUntilRef.current = Date.now() + 500;
            booking.setActiveTimeTarget(target);
        },
        [booking]
    );

    useEffect(() => {
        if (!isOpen) return;

        const forceCloseImmediately = () => {
            booking.setIsDatePopupOpen(false);
            booking.setActiveTimeTarget(null);
            setIsClosing(false);
            onClose();
        };

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') requestClose();
        };

        const onVisibilityChange = () => {
            if (document.hidden) {
                forceCloseImmediately();
            }
        };

        const isFullScreenGate = (el: HTMLElement) => {
            if (
                el.dataset.bookingSubmodal === 'true' ||
                el.classList.contains('studio-pdf-backdrop') ||
                el.classList.contains('studio-genie-backdrop') ||
                el.classList.contains('swal2-container') ||
                el.closest('.swal2-container')
            ) {
                return false;
            }
            const style = window.getComputedStyle(el);
            if (style.position !== 'fixed' || style.pointerEvents === 'none') {
                return false;
            }
            const rect = el.getBoundingClientRect();
            const coversViewport =
                rect.width >= window.innerWidth * 0.9 &&
                rect.height >= window.innerHeight * 0.9;
            const zIndex = Number.parseInt(style.zIndex || '0', 10);
            return coversViewport && (Number.isNaN(zIndex) || zIndex >= 40);
        };

        const observer = new MutationObserver((mutations) => {
            if (
                document.body.dataset.studioLocked === 'true' ||
                document.body.dataset.pinLocked === 'true' ||
                document.documentElement.dataset.studioLocked === 'true'
            ) {
                forceCloseImmediately();
                return;
            }

            if (Date.now() < ignoreSubmodalUntilRef.current) return;

            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (!(node instanceof HTMLElement)) continue;
                    const candidates = [
                        node,
                        ...Array.from(node.querySelectorAll<HTMLElement>('*')),
                    ];
                    if (candidates.some(isFullScreenGate)) {
                        forceCloseImmediately();
                        return;
                    }
                }
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['data-studio-locked', 'data-pin-locked'],
        });

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('camhub:pin-lock', forceCloseImmediately);
        window.addEventListener('studio:pin-lock', forceCloseImmediately);
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            observer.disconnect();
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('camhub:pin-lock', forceCloseImmediately);
            window.removeEventListener('studio:pin-lock', forceCloseImmediately);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [isOpen, requestClose, onClose, booking]);

    if (!isOpen || typeof document === 'undefined') return null;

    const scrollThemeClass = isDark ? 'booking-scroll-dark' : 'booking-scroll-light';

    const modalNode = (
        <>
            <style>{BOOKING_SCROLLBAR_STYLES}</style>

            <div
                onClick={requestClose}
                className={`studio-genie-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-3 sm:p-5 ${
                    isClosing ? 'is-closing' : ''
                }`}
            >
                <form
                    onSubmit={(e) => void booking.handleDirectBorrow(e)}
                    onClick={(e) => e.stopPropagation()}
                    style={genieVars}
                    className={`studio-genie-modal flex h-[93dvh] max-h-[95dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[1.85rem] border ${
                        isClosing ? 'is-closing' : ''
                    } ${
                        isDark
                            ? 'border-white/10 bg-[#141211] text-neutral-100'
                            : 'border-stone-300/90 bg-[#f6f5f3] text-stone-900'
                    }`}
                >
                    <div className="studio-genie-inner flex min-h-0 flex-1 flex-col">
                        {/* HEADER DENGAN LOGO STUDIO HUB DI TENGAH ATAS */}
                        <div
                            className={`relative flex shrink-0 flex-col items-center justify-center border-b px-5 pb-3.5 pt-3.5 text-center sm:px-6 ${
                                isDark ? 'border-white/10' : 'border-stone-300/80'
                            }`}
                        >
                            <button
                                type="button"
                                onClick={requestClose}
                                aria-label="Tutup modal"
                                className={`absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                                    isDark
                                        ? 'border-white/12 text-neutral-400 hover:text-white'
                                        : 'border-stone-300 text-stone-500 hover:text-stone-900'
                                }`}
                            >
                                <X className="h-4 w-4" />
                            </button>

                            <img
                                src="/logo.webp"
                                alt="Logo Studio Hub"
                                className="h-9 w-9 object-contain"
                            />

                            <span
                                className={`mt-1 text-[10px] font-bold uppercase tracking-[0.16em] ${
                                    isDark ? 'text-amber-400' : 'text-orange-600'
                                }`}
                            >
                                Studio Hub • Loket Langsung ACC
                            </span>
                            <h3 className="mt-0.5 font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold sm:text-lg">
                                Tambah Peminjaman Manual
                            </h3>
                        </div>

                        {/* BODY SCROLLABLE */}
                        <div
                            className={`flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 ${scrollThemeClass}`}
                        >
                            {booking.successBanner && (
                                <div
                                    className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-xs font-bold ${
                                        isDark
                                            ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300'
                                            : 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
                                    }`}
                                >
                                    <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-500" />
                                    <span>{booking.successBanner}</span>
                                </div>
                            )}

                            {booking.errorMsg && (
                                <div
                                    className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-xs font-bold ${
                                        isDark
                                            ? 'border-rose-500/40 bg-rose-500/12 text-rose-300'
                                            : 'border-rose-500/40 bg-rose-50 text-rose-700'
                                    }`}
                                >
                                    <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-500" />
                                    <span>{booking.errorMsg}</span>
                                </div>
                            )}

                            <StudentSelectorSection
                                isDark={isDark}
                                isContentReady={booking.isContentReady}
                                isLoadingData={booking.isLoadingData}
                                studentQuery={booking.studentQuery}
                                onQueryChange={booking.setStudentQuery}
                                filteredStudents={booking.filteredStudents}
                                selectedStudent={booking.selectedStudent}
                                onSelectStudent={booking.setSelectedStudent}
                            />

                            <CameraSelectorSection
                                isDark={isDark}
                                isContentReady={booking.isContentReady}
                                cameraQuery={booking.cameraQuery}
                                onQueryChange={booking.setCameraQuery}
                                availableCameras={booking.availableCameras}
                                selectedCamera={booking.selectedCamera}
                                onSelectCamera={booking.setSelectedCamera}
                            />

                            <SchedulePickerSection
                                isDark={isDark}
                                isLoadingSlots={booking.isLoadingSlots}
                                hasSelectedCamera={Boolean(booking.selectedCamera)}
                                timelineSlots={booking.timelineSlots}
                                borrowDate={booking.borrowDate}
                                startTime={booking.startTime}
                                endTime={booking.endTime}
                                isScheduleSelectionValid={booking.isScheduleSelectionValid}
                                onOpenDatePopup={handleOpenDatePopup}
                                onOpenTimePopup={handleOpenTimePopup}
                            />

                            {/* 4. ALASAN / KEPERLUAN PINJAM */}
                            <div>
                                <label className="flex items-center gap-1.5 text-xs font-bold">
                                    <FileText
                                        className={`h-4 w-4 ${
                                            isDark ? 'text-amber-400' : 'text-orange-600'
                                        }`}
                                    />
                                    <span>4. Keperluan Peminjaman</span>
                                </label>

                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    {ADMIN_REASON_PRESETS.map((preset) => {
                                        const active = booking.reason === preset;
                                        return (
                                            <button
                                                key={preset}
                                                type="button"
                                                onClick={() => booking.setReason(preset)}
                                                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                                    active
                                                        ? isDark
                                                            ? 'border-orange-500 bg-orange-500 text-white'
                                                            : 'border-orange-600 bg-orange-600 text-white'
                                                        : isDark
                                                          ? 'border-white/12 bg-white/[0.03] text-neutral-300 hover:border-white/25'
                                                          : 'border-stone-300 bg-white text-stone-700 hover:border-stone-400'
                                                }`}
                                            >
                                                {preset}
                                            </button>
                                        );
                                    })}
                                </div>

                                <input
                                    type="text"
                                    maxLength={60}
                                    value={booking.reason}
                                    onChange={(e) => booking.setReason(e.target.value)}
                                    placeholder="Keterangan peminjaman..."
                                    className={`mt-2 w-full rounded-xl border px-3.5 py-2 text-xs font-medium outline-none transition-colors ${
                                        isDark
                                            ? 'border-white/12 bg-black/45 text-neutral-100 placeholder:text-neutral-500 focus:border-orange-500/60'
                                            : 'border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:border-orange-500'
                                    }`}
                                />
                            </div>
                        </div>

                        {/* FOOTER */}
                        <div
                            className={`flex shrink-0 items-center justify-end gap-2 border-t px-5 py-3.5 sm:px-6 ${
                                isDark ? 'border-white/10' : 'border-stone-300/80'
                            }`}
                        >
                            <button
                                type="button"
                                onClick={requestClose}
                                className={`rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
                                    isDark
                                        ? 'border-white/12 text-neutral-300 hover:bg-white/[0.04]'
                                        : 'border-stone-300 text-stone-700 hover:bg-stone-200/60'
                                }`}
                            >
                                Batal
                            </button>

                            <button
                                type="submit"
                                disabled={!booking.canSubmit}
                                className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                                    isDark
                                        ? 'bg-orange-500 hover:bg-orange-400'
                                        : 'bg-orange-600 hover:bg-orange-500'
                                }`}
                            >
                                {booking.isSubmitting ? (
                                    <>
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        <span>Memproses...</span>
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        <span>Serahkan Unit Sekarang</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </div>

            <StudioDatePopup
                isOpen={booking.isDatePopupOpen}
                isDark={isDark}
                borrowDate={booking.borrowDate}
                calendarMonth={booking.calendarMonth}
                calendarDays={booking.calendarDays}
                onPrevMonth={booking.goPrevMonth}
                onNextMonth={booking.goNextMonth}
                onSelectDate={booking.setBorrowDate}
                onClose={() => booking.setIsDatePopupOpen(false)}
            />

            <StudioTimePickerModal
                isOpen={booking.activeTimeTarget !== null}
                title={
                    booking.activeTimeTarget === 'start'
                        ? 'Atur Jam Keluar'
                        : 'Atur Jam Kembali'
                }
                value={
                    booking.activeTimeTarget === 'start'
                        ? booking.startTime
                        : booking.endTime
                }
                isDark={isDark}
                minHour={7}
                maxHour={15}
                isTimeDisabled={
                    booking.activeTimeTarget === 'start'
                        ? booking.isStartTimeDisabled
                        : booking.isEndTimeDisabled
                }
                blockedBadges={booking.blockedBadges}
                onClose={() => booking.setActiveTimeTarget(null)}
                onConfirm={booking.handleConfirmTime}
            />
        </>
    );

    return createPortal(modalNode, document.body);
}
