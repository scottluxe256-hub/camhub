import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, SlidersHorizontal, Check, Clock } from 'lucide-react';
import StudioTimePickerModal from './StudioTimePickerModal';
import type { StudioScheduleConfig } from '../../logics/admin/useAdminNavigation';
import { useAdminScheduleModal } from '../../logics/admin/useAdminScheduleModal';
import {
    useGenieModalOrigin,
    type GenieAnchorTarget,
} from '../../logics/admin/useGenieModalOrigin';

interface AdminScheduleQuickModalProps {
    isOpen: boolean;
    isDark: boolean;
    originAnchor?: GenieAnchorTarget;
    schedule: StudioScheduleConfig;
    isTempClosedToday: boolean;
    isSaving: boolean;
    saveSchedule: (payload: {
        jam_buka: string;
        jam_tutup: string;
        istirahat_mulai: string;
        istirahat_selesai: string;
        isTempClosedToday: boolean;
        alasan_tutup: string;
    }) => Promise<void>;
    onClose: () => void;
}

export default function AdminScheduleQuickModal({
    isOpen,
    isDark,
    originAnchor = 'schedule-top-left',
    schedule,
    isTempClosedToday,
    isSaving,
    saveSchedule,
    onClose,
}: AdminScheduleQuickModalProps) {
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

    const modal = useAdminScheduleModal({
        isOpen,
        schedule,
        isTempClosedToday,
        saveSchedule,
        onClose: requestClose,
    });
    const { setActiveTimeField } = modal;
    const genieVars = useGenieModalOrigin(isOpen, originAnchor);

    const handleOpenTimeField = useCallback(
        (field: 'buka' | 'tutup' | 'istMulai' | 'istSelesai') => {
            ignoreSubmodalUntilRef.current = Date.now() + 500;
            setActiveTimeField(field);
        },
        [setActiveTimeField]
    );

    useEffect(() => {
        if (!isOpen) return;

        const forceCloseImmediately = () => {
            setActiveTimeField(null);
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
                el.classList.contains('studio-sched-backdrop') ||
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
    }, [isOpen, requestClose, onClose, setActiveTimeField]);

    if (!isOpen || typeof document === 'undefined') return null;

    const modalNode = (
        <>
            <div
                onClick={requestClose}
                className={`studio-sched-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 ${
                    isClosing ? 'is-closing' : ''
                }`}
            >
                <div
                    onClick={(e) => e.stopPropagation()}
                    style={genieVars}
                    className={`studio-sched-modal w-full max-w-md ${
                        isClosing ? 'is-closing' : ''
                    }`}
                >
                    <form
                        onSubmit={(e) => void modal.handleSaveSchedule(e)}
                        className={`max-h-[88dvh] w-full overflow-y-auto rounded-3xl border p-5 ${
                            isDark
                                ? 'border-white/12 bg-[#141211] text-neutral-100'
                                : 'border-stone-300/90 bg-[#f6f5f3] text-stone-900'
                        }`}
                    >
                    <div
                        className={`studio-sched-inner ${
                            isClosing ? 'is-closing' : ''
                        }`}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <SlidersHorizontal
                                    className={`h-4.5 w-4.5 shrink-0 ${
                                        isDark ? 'text-amber-400' : 'text-orange-600'
                                    }`}
                                />
                                <div>
                                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold sm:text-base">
                                        Jadwal Operasional Lab
                                    </h3>
                                    <p
                                        className={`mt-0.5 text-[11px] ${
                                            isDark ? 'text-neutral-400' : 'text-stone-600'
                                        }`}
                                    >
                                        Sinkron langsung ke panel admin & halaman peminjaman siswa
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={requestClose}
                                className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
                                    isDark
                                        ? 'border-white/10 text-neutral-400 hover:text-white'
                                        : 'border-stone-300 text-stone-500 hover:text-stone-900'
                                }`}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Sakelar Tutup Sementara */}
                        <div
                            className={`mt-4 rounded-2xl border p-3.5 ${
                                isDark
                                    ? 'border-white/10 bg-white/[0.02]'
                                    : 'border-stone-300/80 bg-white/80'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs font-bold">
                                        Tutup Sementara (Khusus Hari Ini)
                                    </p>
                                    <p
                                        className={`mt-0.5 text-[10.5px] leading-snug ${
                                            isDark ? 'text-neutral-400' : 'text-stone-600'
                                        }`}
                                    >
                                        Membekukan peminjaman untuk hari ini. Reservasi untuk besok
                                        tetap bisa diajukan dan otomatis pulih esok hari.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={modal.draftTempClosed}
                                    onClick={() => modal.setDraftTempClosed((prev) => !prev)}
                                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                                        modal.draftTempClosed
                                            ? 'bg-rose-600'
                                            : isDark
                                              ? 'bg-neutral-700'
                                              : 'bg-stone-300'
                                    }`}
                                >
                                    <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                            modal.draftTempClosed ? 'translate-x-6' : 'translate-x-1'
                                        }`}
                                    />
                                </button>
                            </div>

                            {modal.draftTempClosed && (
                                <div className="mt-3">
                                    <input
                                        type="text"
                                        value={modal.draftReason}
                                        onChange={(e) => modal.setDraftReason(e.target.value)}
                                        placeholder="Alasan tutup (misal: Rapat Guru / Uji Kompetensi)"
                                        className={`w-full rounded-xl border px-3 py-2 text-xs outline-none transition-colors ${
                                            isDark
                                                ? 'border-white/12 bg-black/40 text-neutral-100 placeholder:text-neutral-500 focus:border-rose-500/60'
                                                : 'border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:border-rose-500'
                                        }`}
                                    />
                                </div>
                            )}
                        </div>

                        {/* 4 Slot Jam Operasional */}
                        <div className="mt-4 grid grid-cols-2 gap-2.5">
                            {(
                                [
                                    { key: 'buka', label: 'Jam Buka', value: modal.draftBuka },
                                    { key: 'tutup', label: 'Jam Tutup', value: modal.draftTutup },
                                    {
                                        key: 'istMulai',
                                        label: 'Mulai Istirahat',
                                        value: modal.draftIstMulai,
                                    },
                                    {
                                        key: 'istSelesai',
                                        label: 'Selesai Istirahat',
                                        value: modal.draftIstSelesai,
                                    },
                                ] as const
                            ).map((slot) => (
                                <button
                                    key={slot.key}
                                    type="button"
                                    onClick={() => handleOpenTimeField(slot.key)}
                                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                                        isDark
                                            ? 'border-white/12 bg-black/40 hover:border-orange-500/60'
                                            : 'border-stone-300 bg-white hover:border-orange-500'
                                    }`}
                                >
                                    <div>
                                        <span
                                            className={`block text-[10px] font-bold uppercase tracking-wider ${
                                                isDark ? 'text-neutral-400' : 'text-stone-600'
                                            }`}
                                        >
                                            {slot.label}
                                        </span>
                                        <span
                                            className={`mt-0.5 block font-['Space_Grotesk',sans-serif] text-sm font-bold tabular-nums ${
                                                isDark ? 'text-neutral-100' : 'text-stone-900'
                                            }`}
                                        >
                                            {slot.value}{' '}
                                            <span className="text-[10px] font-semibold opacity-60">
                                                WIB
                                            </span>
                                        </span>
                                    </div>

                                    <span
                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                                            isDark
                                                ? 'border-white/12 bg-white/[0.06] text-amber-400'
                                                : 'border-stone-300/90 bg-stone-100 text-orange-600'
                                        }`}
                                    >
                                        <Clock className="h-4 w-4" />
                                    </span>
                                </button>
                            ))}
                        </div>

                        {/* Tombol Aksi */}
                        <div className="mt-5 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={requestClose}
                                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                                    isDark
                                        ? 'border-white/12 text-neutral-300 hover:bg-white/[0.04]'
                                        : 'border-stone-300 text-stone-700 hover:bg-stone-200/60'
                                }`}
                            >
                                Batal
                            </button>

                            <button
                                type="submit"
                                disabled={isSaving}
                                className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors active:scale-95 disabled:opacity-50 ${
                                    isDark
                                        ? 'bg-orange-500 hover:bg-orange-400'
                                        : 'bg-orange-600 hover:bg-orange-500'
                                }`}
                            >
                                <Check className="h-3.5 w-3.5" />
                                <span>{isSaving ? 'Menyimpan...' : 'Simpan Jadwal'}</span>
                            </button>
                        </div>
                    </div>
                </form>
             </div>
         </div>

            <StudioTimePickerModal
                isOpen={modal.activeTimeField !== null}
                title={modal.getTimeFieldTitle(modal.activeTimeField)}
                value={modal.getTimeFieldValue(modal.activeTimeField)}
                isDark={isDark}
                onClose={() => modal.setActiveTimeField(null)}
                onConfirm={(val) => {
                    if (modal.activeTimeField) modal.setTimeFieldValue(modal.activeTimeField, val);
                }}
            />
        </>
    );

    return createPortal(modalNode, document.body);
}
