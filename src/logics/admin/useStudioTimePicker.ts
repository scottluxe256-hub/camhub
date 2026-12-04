import { useState, useEffect, useMemo, useRef, useCallback } from 'react';

export interface BlockedSlotBadge {
    label: string;
    type: 'break' | 'full';
}

export interface DialHourNode {
    value: string;
    x: number;
    y: number;
    isInner: boolean;
}

export interface DialMinuteNode {
    value: string;
    x: number;
    y: number;
}

export interface UseStudioTimePickerParams {
    isOpen: boolean;
    value: string;
    minHour?: number;
    maxHour?: number;
    isTimeDisabled?: (hour: string, minute: string) => boolean;
    onClose: () => void;
    onConfirm: (nextValue: string) => void;
}

export const DIAL_SIZE = 244; // px
const OUTER_RADIUS = 92; // px
const INNER_RADIUS = 58; // px (mode 24 jam penuh 00-23)

const ALL_MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const DIAL_FIVE_MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

export function useStudioTimePicker({
    isOpen,
    value,
    minHour = 0,
    maxHour = 23,
    isTimeDisabled,
    onClose,
    onConfirm,
}: UseStudioTimePickerParams) {
    const dialRef = useRef<HTMLDivElement | null>(null);
    const isDraggingRef = useRef(false);
    const modeSwitchTimerRef = useRef<number | null>(null);

    const [dialMode, setDialMode] = useState<'hour' | 'minute'>('hour');
    const [selectedHour, setSelectedHour] = useState('07');
    const [selectedMinute, setSelectedMinute] = useState('00');

    const hoursList = useMemo(() => {
        const start = Math.max(0, Math.min(23, minHour));
        const end = Math.max(start, Math.min(23, maxHour));
        const arr: string[] = [];
        for (let h = start; h <= end; h++) {
            arr.push(String(h).padStart(2, '0'));
        }
        return arr;
    }, [minHour, maxHour]);

    const isDualRing24 = hoursList.length > 12;

    // Pre-compute koordinat (x, y) angka jam sekali saja agar tidak dihitung ulang saat drag
    const hourDialNodes = useMemo<DialHourNode[]>(() => {
        const count = Math.max(1, hoursList.length);
        return hoursList.map((hStr, idx) => {
            const hNum = Number(hStr);
            const isInner = isDualRing24 && hNum >= 12;
            const radius = isInner ? INNER_RADIUS : OUTER_RADIUS;
            const deg = isDualRing24 ? (hNum % 12) * 30 : idx * (360 / count);
            const rad = ((deg - 90) * Math.PI) / 180;
            return {
                value: hStr,
                x: Math.cos(rad) * radius,
                y: Math.sin(rad) * radius,
                isInner,
            };
        });
    }, [hoursList, isDualRing24]);

    // Pre-compute koordinat (x, y) angka menit kelipatan 5
    const minuteDialNodes = useMemo<DialMinuteNode[]>(() => {
        return DIAL_FIVE_MINUTES.map((mStr, idx) => {
            const deg = idx * 30;
            const rad = ((deg - 90) * Math.PI) / 180;
            return {
                value: mStr,
                x: Math.cos(rad) * OUTER_RADIUS,
                y: Math.sin(rad) * OUTER_RADIUS,
            };
        });
    }, []);

    // Daftar jam yang seluruh menitnya (00..59) terkunci
    const disabledHoursSet = useMemo(() => {
        const set = new Set<string>();
        if (!isTimeDisabled) return set;

        for (const h of hoursList) {
            const hasValidMin = ALL_MINUTES.some((m) => !isTimeDisabled(h, m));
            if (!hasValidMin) {
                set.add(h);
            }
        }
        return set;
    }, [hoursList, isTimeDisabled]);

    const findNearestValidMinute = useCallback(
        (hourStr: string, targetMin: number): string | null => {
            const normalized = ((targetMin % 60) + 60) % 60;
            const exactStr = String(normalized).padStart(2, '0');
            if (!isTimeDisabled || !isTimeDisabled(hourStr, exactStr)) {
                return exactStr;
            }
            for (let offset = 1; offset <= 30; offset++) {
                const fwd = String((normalized + offset) % 60).padStart(2, '0');
                if (!isTimeDisabled(hourStr, fwd)) return fwd;

                const bwd = String((normalized - offset + 60) % 60).padStart(2, '0');
                if (!isTimeDisabled(hourStr, bwd)) return bwd;
            }
            return null;
        },
        [isTimeDisabled]
    );

    useEffect(() => {
        if (!isOpen) return;

        setDialMode('hour');
        const [rawH = '07', rawM = '00'] = (value || '07:00').split(':');
        const clampedHNum = Math.max(minHour, Math.min(maxHour, Number(rawH) || minHour));
        let nextH = String(clampedHNum).padStart(2, '0');
        let nextM = String(Math.max(0, Math.min(59, Number(rawM) || 0))).padStart(2, '0');

        if (isTimeDisabled) {
            if (disabledHoursSet.has(nextH)) {
                const firstOpenHour = hoursList.find((h) => !disabledHoursSet.has(h));
                if (firstOpenHour) nextH = firstOpenHour;
            }
            const validM = findNearestValidMinute(nextH, Number(nextM));
            if (validM) nextM = validM;
        }

        setSelectedHour(nextH);
        setSelectedMinute(nextM);

        return () => {
            if (modeSwitchTimerRef.current !== null) {
                window.clearTimeout(modeSwitchTimerRef.current);
                modeSwitchTimerRef.current = null;
            }
        };
    }, [
        isOpen,
        value,
        minHour,
        maxHour,
        hoursList,
        disabledHoursSet,
        isTimeDisabled,
        findNearestValidMinute,
    ]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                onClose();
            }
        };
        window.addEventListener('keydown', handleKey, true);
        return () => window.removeEventListener('keydown', handleKey, true);
    }, [isOpen, onClose]);

    const applyHourSelection = useCallback(
        (hourStr: string, autoAdvanceToMinute: boolean) => {
            if (disabledHoursSet.has(hourStr)) return;
            setSelectedHour(hourStr);

            if (isTimeDisabled && isTimeDisabled(hourStr, selectedMinute)) {
                const validM = findNearestValidMinute(hourStr, Number(selectedMinute));
                if (validM) setSelectedMinute(validM);
            }

            if (autoAdvanceToMinute) {
                if (modeSwitchTimerRef.current !== null) {
                    window.clearTimeout(modeSwitchTimerRef.current);
                }
                modeSwitchTimerRef.current = window.setTimeout(() => {
                    setDialMode('minute');
                    modeSwitchTimerRef.current = null;
                }, 160);
            }
        },
        [disabledHoursSet, isTimeDisabled, selectedMinute, findNearestValidMinute]
    );

    const updateFromPointer = useCallback(
        (clientX: number, clientY: number, isFinalTap: boolean) => {
            const el = dialRef.current;
            if (!el) return;

            const rect = el.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dx = clientX - cx;
            const dy = clientY - cy;
            const dist = Math.hypot(dx, dy);

            let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
            if (deg < 0) deg += 360;

            if (dialMode === 'hour') {
                if (isDualRing24) {
                    const sector = Math.round(deg / 30) % 12;
                    const isInner = dist < 74;
                    const hourNum = isInner ? sector + 12 : sector;
                    const hourStr = String(hourNum).padStart(2, '0');
                    if (hoursList.includes(hourStr)) {
                        applyHourSelection(hourStr, isFinalTap);
                    }
                } else {
                    const count = Math.max(1, hoursList.length);
                    const step = 360 / count;
                    const idx = Math.round(deg / step) % count;
                    const hourStr = hoursList[idx];
                    if (hourStr) {
                        applyHourSelection(hourStr, isFinalTap);
                    }
                }
            } else {
                const rawMin = Math.round(deg / 6) % 60;
                const validMinStr = findNearestValidMinute(selectedHour, rawMin);
                if (validMinStr) {
                    setSelectedMinute(validMinStr);
                }
            }
        },
        [
            dialMode,
            isDualRing24,
            hoursList,
            applyHourSelection,
            findNearestValidMinute,
            selectedHour,
        ]
    );

    const onPointerDown = useCallback(
        (e: React.PointerEvent<HTMLDivElement>) => {
            isDraggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromPointer(e.clientX, e.clientY, false);
        },
        [updateFromPointer]
    );

    const onPointerMove = useCallback(
        (e: React.PointerEvent<HTMLDivElement>) => {
            if (!isDraggingRef.current) return;
            updateFromPointer(e.clientX, e.clientY, false);
        },
        [updateFromPointer]
    );

    const onPointerUp = useCallback(
        (e: React.PointerEvent<HTMLDivElement>) => {
            if (!isDraggingRef.current) return;
            isDraggingRef.current = false;
            updateFromPointer(e.clientX, e.clientY, true);
        },
        [updateFromPointer]
    );

    const onPointerCancel = useCallback(() => {
        isDraggingRef.current = false;
    }, []);

    const { handAngle, handLength, isInnerHand } = useMemo(() => {
        if (dialMode === 'hour') {
            if (isDualRing24) {
                const hNum = Number(selectedHour) || 0;
                const inner = hNum >= 12;
                const posIndex = hNum % 12;
                return {
                    handAngle: posIndex * 30,
                    handLength: inner ? INNER_RADIUS : OUTER_RADIUS,
                    isInnerHand: inner,
                };
            }
            const idx = Math.max(0, hoursList.indexOf(selectedHour));
            const step = 360 / Math.max(1, hoursList.length);
            return {
                handAngle: idx * step,
                handLength: OUTER_RADIUS,
                isInnerHand: false,
            };
        }

        const mNum = Number(selectedMinute) || 0;
        return {
            handAngle: mNum * 6,
            handLength: OUTER_RADIUS,
            isInnerHand: false,
        };
    }, [dialMode, isDualRing24, selectedHour, selectedMinute, hoursList]);

    const nudgeMinute = useCallback(
        (delta: number) => {
            setDialMode('minute');
            const cur = Number(selectedMinute) || 0;
            for (let step = 1; step <= 60; step++) {
                const candidate = (cur + delta * step + 60) % 60;
                const candStr = String(candidate).padStart(2, '0');
                if (!isTimeDisabled || !isTimeDisabled(selectedHour, candStr)) {
                    setSelectedMinute(candStr);
                    return;
                }
            }
        },
        [selectedMinute, selectedHour, isTimeDisabled]
    );

    const formattedTime = `${selectedHour}:${selectedMinute}`;
    const isCurrentSelectionInvalid = isTimeDisabled
        ? isTimeDisabled(selectedHour, selectedMinute)
        : false;
    const isExactFiveMinute = Number(selectedMinute) % 5 === 0;

    const handleApply = useCallback(() => {
        if (isCurrentSelectionInvalid) return;
        onConfirm(formattedTime);
        onClose();
    }, [isCurrentSelectionInvalid, onConfirm, formattedTime, onClose]);

    const isMinuteNodeDisabled = useCallback(
        (mStr: string) => (isTimeDisabled ? isTimeDisabled(selectedHour, mStr) : false),
        [isTimeDisabled, selectedHour]
    );

    return {
        dialRef,
        dialMode,
        setDialMode,
        selectedHour,
        selectedMinute,
        hourDialNodes,
        minuteDialNodes,
        disabledHoursSet,
        isMinuteNodeDisabled,
        handAngle,
        handLength,
        isInnerHand,
        formattedTime,
        isCurrentSelectionInvalid,
        isExactFiveMinute,
        nudgeMinute,
        handleApply,
        dialPointerHandlers: {
            onPointerDown,
            onPointerMove,
            onPointerUp,
            onPointerCancel,
        },
    };
}
