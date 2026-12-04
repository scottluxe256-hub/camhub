import { createPortal } from 'react-dom';
import { Clock, Check, X, Lock, Minus, Plus } from 'lucide-react';
import {
    DIAL_SIZE,
    useStudioTimePicker,
    type BlockedSlotBadge,
} from '../../logics/admin/useStudioTimePicker';

export type { BlockedSlotBadge };

interface StudioTimePickerModalProps {
    isOpen: boolean;
    title: string;
    value: string; // format "HH:MM"
    isDark: boolean;
    minHour?: number;
    maxHour?: number;
    isTimeDisabled?: (hour: string, minute: string) => boolean;
    blockedBadges?: BlockedSlotBadge[];
    onClose: () => void;
    onConfirm: (nextValue: string) => void;
}

export default function StudioTimePickerModal({
    isOpen,
    title,
    value,
    isDark,
    minHour = 0,
    maxHour = 23,
    isTimeDisabled,
    blockedBadges = [],
    onClose,
    onConfirm,
}: StudioTimePickerModalProps) {
    const picker = useStudioTimePicker({
        isOpen,
        value,
        minHour,
        maxHour,
        isTimeDisabled,
        onClose,
        onConfirm,
    });

    if (!isOpen || typeof document === 'undefined') return null;

    const pickerNode = (
        <div
            onClick={onClose}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-[340px] overflow-hidden rounded-[1.85rem] border p-5 select-none ${
                    isDark
                        ? 'border-white/12 bg-[#161312] text-neutral-100 shadow-[0_18px_42px_rgba(0,0,0,0.75)]'
                        : 'border-stone-300 bg-[#f8f7f5] text-stone-900 shadow-[0_18px_42px_rgba(28,25,23,0.18)]'
                }`}
            >
                {/* Header */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span
                            className={`flex h-8 w-8 items-center justify-center rounded-xl border ${
                                isDark
                                    ? 'border-orange-500/35 bg-orange-500/12 text-amber-400'
                                    : 'border-orange-500/30 bg-orange-500/10 text-orange-600'
                            }`}
                        >
                            <Clock className="h-4 w-4" />
                        </span>
                        <div>
                            <span
                                className={`block text-[9.5px] font-bold uppercase tracking-[0.14em] ${
                                    isDark ? 'text-amber-400' : 'text-orange-600'
                                }`}
                            >
                                {maxHour === 15
                                    ? 'Waktu Studio (Maks 15:00)'
                                    : 'Pemilih Waktu Studio'}
                            </span>
                            <h4 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold">
                                {title}
                            </h4>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                            isDark
                                ? 'border-white/12 text-neutral-400 hover:text-white'
                                : 'border-stone-300 text-stone-500 hover:text-stone-900'
                        }`}
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Display Digital Interaktif [ HH ] : [ MM ] */}
                <div
                    className={`mt-3.5 flex items-center justify-between rounded-2xl border px-3.5 py-2.5 ${
                        isDark
                            ? 'border-white/10 bg-black/45'
                            : 'border-stone-300/90 bg-white'
                    }`}
                >
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => picker.setDialMode('hour')}
                            className={`rounded-xl px-2.5 py-1 font-['Space_Grotesk',sans-serif] text-2xl font-bold tabular-nums transition-colors ${
                                picker.dialMode === 'hour'
                                    ? isDark
                                        ? 'bg-orange-500/20 text-amber-400 ring-1 ring-orange-500/50'
                                        : 'bg-orange-500/15 text-orange-600 ring-1 ring-orange-500/50'
                                    : isDark
                                      ? 'text-neutral-400 hover:text-neutral-200'
                                      : 'text-stone-500 hover:text-stone-900'
                            }`}
                        >
                            {picker.selectedHour}
                        </button>

                        <span className="font-['Space_Grotesk',sans-serif] text-xl font-bold opacity-45">
                            :
                        </span>

                        <button
                            type="button"
                            onClick={() => picker.setDialMode('minute')}
                            className={`rounded-xl px-2.5 py-1 font-['Space_Grotesk',sans-serif] text-2xl font-bold tabular-nums transition-colors ${
                                picker.dialMode === 'minute'
                                    ? isDark
                                        ? 'bg-orange-500/20 text-amber-400 ring-1 ring-orange-500/50'
                                        : 'bg-orange-500/15 text-orange-600 ring-1 ring-orange-500/50'
                                    : isDark
                                      ? 'text-neutral-400 hover:text-neutral-200'
                                      : 'text-stone-500 hover:text-stone-900'
                            }`}
                        >
                            {picker.selectedMinute}
                        </button>

                        <span className="ml-1 rounded-md bg-orange-500/12 px-1.5 py-0.5 font-['Space_Grotesk',sans-serif] text-[10px] font-bold text-orange-500">
                            WIB
                        </span>
                    </div>

                    {/* Tombol Halus -1 / +1 Menit */}
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            title="Kurangi 1 menit"
                            onClick={() => picker.nudgeMinute(-1)}
                            className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors active:scale-90 ${
                                isDark
                                    ? 'border-white/12 bg-white/[0.04] text-neutral-300 hover:border-orange-500/50'
                                    : 'border-stone-300 bg-stone-100 text-stone-700 hover:border-orange-500'
                            }`}
                        >
                            <Minus className="h-3.5 w-3.5" />
                        </button>
                        <button
                            type="button"
                            title="Tambah 1 menit"
                            onClick={() => picker.nudgeMinute(1)}
                            className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors active:scale-90 ${
                                isDark
                                    ? 'border-white/12 bg-white/[0.04] text-neutral-300 hover:border-orange-500/50'
                                    : 'border-stone-300 bg-stone-100 text-stone-700 hover:border-orange-500'
                            }`}
                        >
                            <Plus className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>

                {/* Info Slot Istirahat / Penuh jika ada */}
                {blockedBadges.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1">
                        {blockedBadges.map((badge, i) => (
                            <span
                                key={i}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${
                                    badge.type === 'break'
                                        ? isDark
                                            ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                                            : 'border-amber-300 bg-amber-50 text-amber-700'
                                        : isDark
                                          ? 'border-white/10 bg-white/[0.05] text-neutral-400'
                                          : 'border-stone-300 bg-stone-200/70 text-stone-600'
                                }`}
                            >
                                <Lock className="h-2.5 w-2.5" />
                                {badge.label}
                            </span>
                        ))}
                    </div>
                )}

                {/* PIRINGAN JAM ANALOG BULAT */}
                <div className="mt-4 flex flex-col items-center justify-center">
                    <div
                        ref={picker.dialRef}
                        {...picker.dialPointerHandlers}
                        style={{ width: DIAL_SIZE, height: DIAL_SIZE }}
                        className={`relative flex cursor-pointer touch-none items-center justify-center rounded-full border ${
                            isDark
                                ? 'border-white/10 bg-[#1e1a18] shadow-[inset_0_2px_10px_rgba(0,0,0,0.55)]'
                                : 'border-stone-300/90 bg-white shadow-[inset_0_2px_8px_rgba(28,25,23,0.06)]'
                        }`}
                    >
                        {/* Titik Poros Tengah */}
                        <span
                            className={`pointer-events-none relative z-20 h-2.5 w-2.5 rounded-full ${
                                isDark ? 'bg-orange-400' : 'bg-orange-600'
                            }`}
                        />

                        {/* Jarum Jam Oranye + Lingkaran Selektor di Ujung */}
                        <div
                            style={{
                                height: picker.handLength,
                                transform: `translateX(-50%) rotate(${picker.handAngle}deg)`,
                                transformOrigin: '50% 100%',
                            }}
                            className={`pointer-events-none absolute bottom-1/2 left-1/2 z-10 w-[2px] ${
                                isDark ? 'bg-orange-500' : 'bg-orange-600'
                            }`}
                        >
                            <span
                                className={`absolute left-1/2 top-0 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full ${
                                    picker.isInnerHand ? 'h-7 w-7' : 'h-9 w-9'
                                } ${
                                    isDark
                                        ? 'bg-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.45)]'
                                        : 'bg-orange-600 shadow-[0_2px_8px_rgba(234,88,12,0.35)]'
                                }`}
                            >
                                {picker.dialMode === 'minute' && !picker.isExactFiveMinute && (
                                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                )}
                            </span>
                        </div>

                        {/* Angka-Angka Melingkar */}
                        {picker.dialMode === 'hour'
                            ? picker.hourDialNodes.map((node) => {
                                  const disabled = picker.disabledHoursSet.has(node.value);
                                  const isSelected =
                                      picker.selectedHour === node.value && !disabled;

                                  return (
                                      <span
                                          key={node.value}
                                          style={{
                                              left: `calc(50% + ${node.x}px)`,
                                              top: `calc(50% + ${node.y}px)`,
                                          }}
                                          className={`pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-['Space_Grotesk',sans-serif] tabular-nums transition-colors ${
                                              node.isInner
                                                  ? 'h-7 w-7 text-[11px]'
                                                  : 'h-9 w-9 text-xs'
                                          } font-bold ${
                                              disabled
                                                  ? isDark
                                                      ? 'text-neutral-600 line-through opacity-40'
                                                      : 'text-stone-400 line-through opacity-50'
                                                  : isSelected
                                                    ? 'text-white'
                                                    : isDark
                                                      ? 'text-neutral-200'
                                                      : 'text-stone-800'
                                          }`}
                                      >
                                          {node.value}
                                      </span>
                                  );
                              })
                            : picker.minuteDialNodes.map((node) => {
                                  const disabled = picker.isMinuteNodeDisabled(node.value);
                                  const isSelected =
                                      picker.selectedMinute === node.value && !disabled;

                                  return (
                                      <span
                                          key={node.value}
                                          style={{
                                              left: `calc(50% + ${node.x}px)`,
                                              top: `calc(50% + ${node.y}px)`,
                                          }}
                                          className={`pointer-events-none absolute z-20 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-['Space_Grotesk',sans-serif] text-xs font-bold tabular-nums transition-colors ${
                                              disabled
                                                  ? isDark
                                                      ? 'text-neutral-600 line-through opacity-40'
                                                      : 'text-stone-400 line-through opacity-50'
                                                  : isSelected
                                                    ? 'text-white'
                                                    : isDark
                                                      ? 'text-neutral-200'
                                                      : 'text-stone-800'
                                          }`}
                                      >
                                          {node.value}
                                      </span>
                                  );
                              })}
                    </div>

                    <p className="mt-2 text-[10.5px] font-medium opacity-60">
                        {picker.dialMode === 'hour'
                            ? 'Ketuk atau geser jarum untuk memilih Jam'
                            : 'Geser memutar (00–59) atau gunakan tombol -/+ untuk Menit'}
                    </p>
                </div>

                {/* Tombol Aksi */}
                <div className="mt-4 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                            isDark
                                ? 'border-white/12 text-neutral-300 hover:bg-white/[0.05]'
                                : 'border-stone-300 text-stone-700 hover:bg-stone-200/60'
                        }`}
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        disabled={picker.isCurrentSelectionInvalid}
                        onClick={picker.handleApply}
                        className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${
                            isDark
                                ? 'bg-orange-500 hover:bg-orange-400'
                                : 'bg-orange-600 hover:bg-orange-500'
                        }`}
                    >
                        <Check className="h-3.5 w-3.5" />
                        <span>Pakai {picker.formattedTime}</span>
                    </button>
                </div>
            </div>
        </div>
    );

    return createPortal(pickerNode, document.body);
}
