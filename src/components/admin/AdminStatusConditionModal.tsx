import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type CSSProperties,
    type FormEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import type {
    CameraRow,
    CameraStatus,
    ModalAnchorOffset,
} from '../../logics/inventory';
import {
    AVAILABLE_CONDITION_PRESETS,
    MAINTENANCE_CONDITION_PRESETS,
} from '../../logics/inventory/catalogSection.helpers';
import { StatusMicroIcon } from './CatalogMicroIcons';

interface AdminStatusConditionModalProps {
    camera: CameraRow | null;
    isDark: boolean;
    originOffset: ModalAnchorOffset;
    isSubmitting: boolean;
    onClose: () => void;
    onConfirm: (
        camera: CameraRow,
        nextStatus: CameraStatus,
        nextCondition: string
    ) => Promise<boolean>;
}

type StatusModalTailStyle = CSSProperties &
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

export default function AdminStatusConditionModal({
    camera,
    isDark,
    originOffset,
    isSubmitting,
    onClose,
    onConfirm,
}: AdminStatusConditionModalProps) {
    const [isClosing, setIsClosing] = useState(false);
    const [isArmed, setIsArmed] = useState(false);
    const [tailVars, setTailVars] = useState<StatusModalTailStyle>({});
    const [conditionText, setConditionText] = useState('');
    const modalRef = useRef<HTMLDivElement | null>(null);

    const isOpen = Boolean(camera);
    const nextStatus: CameraStatus =
        camera?.status === 'Maintenance' ? 'Tersedia' : 'Maintenance';
    const isSettingMaintenance = nextStatus === 'Maintenance';
    const presets = isSettingMaintenance
        ? MAINTENANCE_CONDITION_PRESETS
        : AVAILABLE_CONDITION_PRESETS;

    useEffect(() => {
        if (!camera) return;
        setConditionText(
            isSettingMaintenance
                ? 'Dalam pengecekan & servis'
                : 'Mulus & Siap Pakai'
        );
    }, [camera, isSettingMaintenance]);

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
        const dx = Math.round(originOffset.dx);
        const dy = Math.round(originOffset.dy);
        const ang =
            Math.hypot(dx, dy) < 4
                ? 0
                : Math.round(Math.atan2(dy, dx) * (180 / Math.PI) * 10) / 10;

        const rect = modalRef.current?.getBoundingClientRect();
        const width =
            rect && rect.width > 0 ? rect.width : Math.min(vw * 0.9, 420);
        const height = rect && rect.height > 0 ? rect.height : 280;
        const diag = Math.max(1, Math.hypot(width, height));
        const minSide = Math.max(1, Math.min(width, height));

        const nextVars: StatusModalTailStyle = {
            '--genie-dx': `${dx}px`,
            '--genie-dy': `${dy}px`,
            '--genie-ang': `${ang}deg`,
            '--genie-neg-ang': `${-ang}deg`,
            '--genie-sx': `${Math.max(0.08, Math.min(0.2, +(64 / diag).toFixed(3)))}`,
            '--genie-sy': `${Math.max(0.016, Math.min(0.055, +(12 / minSide).toFixed(3)))}`,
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
    }, [isOpen, originOffset]);

    if (
        !camera ||
        typeof document === 'undefined' ||
        document.body.dataset.adminLocked === 'true'
    ) {
        return null;
    }

    const triggerAnimatedClose = () => {
        if (isSubmitting || isClosing) return;
        setIsClosing(true);
        window.setTimeout(() => {
            setIsClosing(false);
            onClose();
        }, 215);
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const ok = await onConfirm(camera, nextStatus, conditionText);
        if (ok) {
            setIsClosing(false);
        }
    };

    const appliedVars: StatusModalTailStyle = {
        ...tailVars,
        ...(!isArmed
            ? { opacity: 0, transform: 'none', animation: 'none' }
            : {}),
    };

    return createPortal(
        <div
            onClick={triggerAnimatedClose}
            className={`studio-genie-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 ${
                isClosing ? 'is-closing' : ''
            }`}
        >
            <div
                ref={modalRef}
                onClick={(e) => e.stopPropagation()}
                style={appliedVars}
                className={`studio-genie-modal relative w-full max-w-md overflow-hidden rounded-[1.75rem] border p-5 ${
                    isClosing ? 'is-closing' : ''
                } ${
                    isDark
                        ? 'border-white/12 bg-[#141211] text-neutral-100'
                        : 'border-stone-300 bg-[#fafaf9] text-stone-900'
                }`}
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                                isSettingMaintenance
                                    ? 'border-amber-500/30 bg-amber-500/15 text-amber-500'
                                    : 'border-emerald-500/30 bg-emerald-500/15 text-emerald-500'
                            }`}
                        >
                            <StatusMicroIcon
                                status={nextStatus}
                                className="h-4 w-4"
                            />
                        </div>
                        <div>
                            <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-extrabold tracking-tight">
                                {isSettingMaintenance
                                    ? 'Tandai Perangkat Servis'
                                    : 'Aktifkan Unit Tersedia'}
                            </h3>
                            <p
                                className={`mt-0.5 text-[11px] font-medium ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                {camera.nama_barang} •{' '}
                                <span className="font-['Space_Grotesk',sans-serif] font-bold text-orange-500">
                                    {camera.kode_inventaris}
                                </span>
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={triggerAnimatedClose}
                        disabled={isSubmitting}
                        aria-label="Tutup pop-up"
                        className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                            isDark
                                ? 'border-white/10 text-neutral-400 hover:border-white/25 hover:text-white'
                                : 'border-stone-300 text-stone-500 hover:border-stone-400 hover:text-stone-900'
                        }`}
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <label
                                className={`text-[11px] font-bold tracking-wide ${
                                    isDark
                                        ? 'text-neutral-300'
                                        : 'text-stone-700'
                                }`}
                            >
                                Keterangan Kondisi Fisik
                            </label>
                            <span
                                className={`truncate text-[10px] ${
                                    isDark
                                        ? 'text-neutral-500'
                                        : 'text-stone-400'
                                }`}
                            >
                                Sebelumnya: {camera.kondisi || 'Baik'}
                            </span>
                        </div>

                        <input
                            type="text"
                            required
                            maxLength={80}
                            autoFocus
                            value={conditionText}
                            onChange={(e) => setConditionText(e.target.value)}
                            placeholder={
                                isSettingMaintenance
                                    ? 'Tulis kendala atau status servis alat...'
                                    : 'Tulis kondisi fisik alat saat ini...'
                            }
                            className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-xs font-medium focus:outline-none ${
                                isDark
                                    ? 'border-white/12 bg-[#1c1917] text-neutral-100 placeholder:text-neutral-500 focus:border-orange-500'
                                    : 'border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:border-orange-600'
                            }`}
                        />

                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {presets.map((preset) => {
                                const active =
                                    conditionText.trim().toLowerCase() ===
                                    preset.toLowerCase();
                                return (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => setConditionText(preset)}
                                        className={`cursor-pointer rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
                                            active
                                                ? isSettingMaintenance
                                                    ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                                                    : 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                                                : isDark
                                                  ? 'border-white/10 text-neutral-400 hover:border-white/25 hover:text-neutral-200'
                                                  : 'border-stone-200 text-stone-600 hover:border-stone-400'
                                        }`}
                                    >
                                        {preset}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div
                        className={`flex items-center justify-end gap-2 border-t pt-3 ${
                            isDark ? 'border-white/10' : 'border-stone-200'
                        }`}
                    >
                        <button
                            type="button"
                            onClick={triggerAnimatedClose}
                            disabled={isSubmitting}
                            className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                                isDark
                                    ? 'border-white/12 text-neutral-300 hover:bg-white/5'
                                    : 'border-stone-300 text-stone-700 hover:bg-stone-100'
                            }`}
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !conditionText.trim()}
                            className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors disabled:opacity-55 ${
                                isSettingMaintenance
                                    ? 'bg-amber-600 hover:bg-amber-500'
                                    : 'bg-emerald-600 hover:bg-emerald-500'
                            }`}
                        >
                            {isSubmitting && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            )}
                            <span>
                                {isSettingMaintenance
                                    ? 'Simpan & Set Servis'
                                    : 'Simpan & Set Tersedia'}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}
