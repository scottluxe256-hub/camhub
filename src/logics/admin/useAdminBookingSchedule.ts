import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import type { BlockedSlotBadge } from '../../components/admin/StudioTimePickerModal';
import {
    formatLocalISO,
    formatMinutesToHHMM,
    getTodayISO,
    parseTimeToMinutes,
    type CalendarDayCell,
    type ExistingBookingInterval,
    type LiteCamera,
    type StudioHoursConfig,
    type TimelineVisualSlot,
} from './adminBookingTypes';

interface UseAdminBookingScheduleParams {
    isOpen: boolean;
    selectedCamera: LiteCamera | null;
    studioHours: StudioHoursConfig;
}

const MAX_DAY_MINUTES = 15 * 60;

export function useAdminBookingSchedule({
    isOpen,
    selectedCamera,
    studioHours,
}: UseAdminBookingScheduleParams) {
    const [borrowDate, setBorrowDate] = useState<string>(() => getTodayISO());
    const [startTime, setStartTime] = useState<string>('07:00');
    const [endTime, setEndTime] = useState<string>('15:00');
    const [dayBookings, setDayBookings] = useState<ExistingBookingInterval[]>([]);
    const [isLoadingSlots, setIsLoadingSlots] = useState(false);

    const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });

    useEffect(() => {
        if (!isOpen) return;
        const now = new Date();
        setBorrowDate(formatLocalISO(now));
        setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
        setDayBookings([]);
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen || !selectedCamera || !borrowDate) {
            setDayBookings([]);
            return;
        }

        let active = true;
        const loadDaySlots = async () => {
            setIsLoadingSlots(true);
            try {
                const { data } = await supabase
                    .from('borrow_requests')
                    .select('jam_mulai, jam_selesai')
                    .eq('camera_id', selectedCamera.id)
                    .eq('tanggal_pinjam', borrowDate)
                    .in('status_request', ['Pending', 'Approved']);

                if (!active) return;

                const parsed: ExistingBookingInterval[] = (data || []).map((row) => {
                    const r = row as { jam_mulai: string; jam_selesai: string };
                    const startStr = String(r.jam_mulai).slice(0, 5);
                    const endStr = String(r.jam_selesai).slice(0, 5);
                    return {
                        startMin: parseTimeToMinutes(startStr),
                        endMin: parseTimeToMinutes(endStr),
                        startStr,
                        endStr,
                    };
                });

                setDayBookings(parsed);
            } finally {
                if (active) setIsLoadingSlots(false);
            }
        };

        void loadDaySlots();
        return () => {
            active = false;
        };
    }, [isOpen, selectedCamera, borrowDate]);

    const openMin = useMemo(
        () => Math.max(7 * 60, parseTimeToMinutes(studioHours.jam_buka)),
        [studioHours.jam_buka]
    );
    const closeMin = useMemo(
        () => Math.min(MAX_DAY_MINUTES, parseTimeToMinutes(studioHours.jam_tutup)),
        [studioHours.jam_tutup]
    );
    const breakStartMin = useMemo(
        () => parseTimeToMinutes(studioHours.istirahat_mulai),
        [studioHours.istirahat_mulai]
    );
    const breakEndMin = useMemo(
        () => parseTimeToMinutes(studioHours.istirahat_selesai),
        [studioHours.istirahat_selesai]
    );

    const capacity = selectedCamera ? Math.max(1, selectedCamera.stok) : 1;

    // Tabel lookup O(1): 0 = free, 1 = break, 2 = full + prefix sum slot penuh
    const { minuteStatus, fullPrefixSum } = useMemo(() => {
        const status = new Uint8Array(MAX_DAY_MINUTES + 1);
        const prefix = new Uint16Array(MAX_DAY_MINUTES + 2);
        const overlapCount = new Uint16Array(MAX_DAY_MINUTES + 1);

        if (selectedCamera && dayBookings.length > 0) {
            for (const b of dayBookings) {
                const s = Math.max(0, Math.min(MAX_DAY_MINUTES, b.startMin));
                const e = Math.max(0, Math.min(MAX_DAY_MINUTES, b.endMin));
                for (let m = s; m < e; m++) {
                    overlapCount[m]++;
                }
            }
        }

        for (let m = 0; m <= MAX_DAY_MINUTES; m++) {
            const isFull = Boolean(selectedCamera) && overlapCount[m] >= capacity;
            if (m >= breakStartMin && m < breakEndMin) {
                status[m] = 1;
            } else if (isFull) {
                status[m] = 2;
            } else {
                status[m] = 0;
            }
            prefix[m + 1] = prefix[m] + (isFull ? 1 : 0);
        }

        return { minuteStatus: status, fullPrefixSum: prefix };
    }, [selectedCamera, dayBookings, capacity, breakStartMin, breakEndMin]);

    const isStartTimeDisabled = useCallback(
        (hourStr: string, minStr: string): boolean => {
            const t = Number(hourStr) * 60 + Number(minStr);
            if (t < openMin || t >= closeMin) return true;
            return minuteStatus[t] !== 0;
        },
        [openMin, closeMin, minuteStatus]
    );

    const isEndTimeDisabled = useCallback(
        (hourStr: string, minStr: string): boolean => {
            const startM = parseTimeToMinutes(startTime);
            const endM = Number(hourStr) * 60 + Number(minStr);

            if (endM <= startM || endM > closeMin) return true;
            if (endM > breakStartMin && endM < breakEndMin) return true;

            return fullPrefixSum[endM] - fullPrefixSum[startM] > 0;
        },
        [startTime, closeMin, breakStartMin, breakEndMin, fullPrefixSum]
    );

    useEffect(() => {
        if (!isOpen) return;

        const now = new Date();
        const isToday = borrowDate === getTodayISO();
        const nowMin = now.getHours() * 60 + now.getMinutes();
        const preferredStart = isToday ? Math.max(openMin, nowMin) : openMin;

        let validStart = -1;
        for (let m = preferredStart; m < closeMin; m++) {
            if (minuteStatus[m] === 0) {
                validStart = m;
                break;
            }
        }
        if (validStart === -1) {
            for (let m = openMin; m < closeMin; m++) {
                if (minuteStatus[m] === 0) {
                    validStart = m;
                    break;
                }
            }
        }

        if (validStart !== -1) {
            setStartTime(formatMinutesToHHMM(validStart));

            let bestEnd = -1;
            const idealEnd = Math.min(closeMin, validStart + 120);
            for (let m = idealEnd; m > validStart; m--) {
                if (m > breakStartMin && m < breakEndMin) continue;
                if (fullPrefixSum[m] - fullPrefixSum[validStart] === 0) {
                    bestEnd = m;
                    break;
                }
            }
            if (bestEnd !== -1) {
                setEndTime(formatMinutesToHHMM(bestEnd));
            }
        }
    }, [
        isOpen,
        borrowDate,
        selectedCamera,
        openMin,
        closeMin,
        breakStartMin,
        breakEndMin,
        minuteStatus,
        fullPrefixSum,
    ]);

    const timelineSlots = useMemo<TimelineVisualSlot[]>(() => {
        if (!selectedCamera || openMin >= closeMin) return [];
        const slots: TimelineVisualSlot[] = [];

        const codeToType = (code: number): TimelineVisualSlot['type'] => {
            if (code === 1) return 'break';
            if (code === 2) return 'full';
            return 'free';
        };

        let cursor = openMin;
        let currentType = codeToType(minuteStatus[cursor]);

        for (let m = openMin + 1; m <= closeMin; m++) {
            const nextType = m < closeMin ? codeToType(minuteStatus[m]) : null;
            if (nextType !== currentType) {
                slots.push({
                    type: currentType,
                    start: formatMinutesToHHMM(cursor),
                    end: formatMinutesToHHMM(m),
                });
                cursor = m;
                if (nextType) currentType = nextType;
            }
        }
        return slots;
    }, [selectedCamera, openMin, closeMin, minuteStatus]);

    const blockedBadges = useMemo<BlockedSlotBadge[]>(() => {
        const list: BlockedSlotBadge[] = [
            {
                type: 'break',
                label: `Istirahat ${studioHours.istirahat_mulai}–${studioHours.istirahat_selesai}`,
            },
        ];
        for (const s of timelineSlots) {
            if (s.type === 'full') {
                list.push({
                    type: 'full',
                    label: `Penuh ${s.start}–${s.end}`,
                });
            }
        }
        return list;
    }, [studioHours.istirahat_mulai, studioHours.istirahat_selesai, timelineSlots]);

    const calendarDays = useMemo<Array<CalendarDayCell | null>>(() => {
        const year = calendarMonth.getFullYear();
        const month = calendarMonth.getMonth();
        const firstDayOfWeek = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const cells: Array<CalendarDayCell | null> = [];
        for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
        for (let d = 1; d <= daysInMonth; d++) {
            cells.push({
                iso: formatLocalISO(new Date(year, month, d)),
                day: d,
            });
        }
        return cells;
    }, [calendarMonth]);

    const goPrevMonth = useCallback(() => {
        setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    }, []);

    const goNextMonth = useCallback(() => {
        setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    }, []);

    const [sH = '07', sM = '00'] = startTime.split(':');
    const [eH = '15', eM = '00'] = endTime.split(':');
    const isScheduleSelectionValid =
        !isStartTimeDisabled(sH, sM) && !isEndTimeDisabled(eH, eM);

    return {
        borrowDate,
        setBorrowDate,
        startTime,
        setStartTime,
        endTime,
        setEndTime,
        isLoadingSlots,
        timelineSlots,
        blockedBadges,
        isStartTimeDisabled,
        isEndTimeDisabled,
        isScheduleSelectionValid,
        calendarMonth,
        calendarDays,
        goPrevMonth,
        goNextMonth,
    };
}
