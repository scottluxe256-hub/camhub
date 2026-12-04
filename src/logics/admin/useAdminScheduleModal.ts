import { useState, useCallback, useEffect } from 'react';

export type ScheduleTimeFieldKey = 'buka' | 'tutup' | 'istMulai' | 'istSelesai';

export interface StudioScheduleShape {
    jam_buka: string;
    jam_tutup: string;
    istirahat_mulai: string;
    istirahat_selesai: string;
    alasan_tutup?: string | null;
}

interface SaveSchedulePayload {
    jam_buka: string;
    jam_tutup: string;
    istirahat_mulai: string;
    istirahat_selesai: string;
    isTempClosedToday: boolean;
    alasan_tutup: string;
}

interface UseAdminScheduleModalParams {
    isOpen: boolean;
    schedule: StudioScheduleShape;
    isTempClosedToday: boolean;
    saveSchedule: (payload: SaveSchedulePayload) => Promise<void>;
    onClose: () => void;
}

export function useAdminScheduleModal({
    isOpen,
    schedule,
    isTempClosedToday,
    saveSchedule,
    onClose,
}: UseAdminScheduleModalParams) {
    const [activeTimeField, setActiveTimeField] = useState<ScheduleTimeFieldKey | null>(null);
    const [draftBuka, setDraftBuka] = useState('07:00');
    const [draftTutup, setDraftTutup] = useState('15:00');
    const [draftIstMulai, setDraftIstMulai] = useState('12:00');
    const [draftIstSelesai, setDraftIstSelesai] = useState('13:00');
    const [draftTempClosed, setDraftTempClosed] = useState(false);
    const [draftReason, setDraftReason] = useState('');

    useEffect(() => {
        if (!isOpen) return;
        setDraftBuka(schedule.jam_buka);
        setDraftTutup(schedule.jam_tutup);
        setDraftIstMulai(schedule.istirahat_mulai);
        setDraftIstSelesai(schedule.istirahat_selesai);
        setDraftTempClosed(isTempClosedToday);
        setDraftReason(schedule.alasan_tutup || '');
        setActiveTimeField(null);
    }, [isOpen, schedule, isTempClosedToday]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !activeTimeField) {
                onClose();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, activeTimeField, onClose]);

    const getTimeFieldValue = useCallback(
        (field: ScheduleTimeFieldKey | null): string => {
            if (field === 'buka') return draftBuka;
            if (field === 'tutup') return draftTutup;
            if (field === 'istMulai') return draftIstMulai;
            if (field === 'istSelesai') return draftIstSelesai;
            return '07:00';
        },
        [draftBuka, draftTutup, draftIstMulai, draftIstSelesai]
    );

    const getTimeFieldTitle = useCallback((field: ScheduleTimeFieldKey | null): string => {
        if (field === 'buka') return 'Atur Jam Buka Lab';
        if (field === 'tutup') return 'Atur Jam Tutup Lab';
        if (field === 'istMulai') return 'Atur Mulai Istirahat';
        if (field === 'istSelesai') return 'Atur Selesai Istirahat';
        return 'Atur Waktu';
    }, []);

    const setTimeFieldValue = useCallback((field: ScheduleTimeFieldKey, value: string) => {
        if (field === 'buka') setDraftBuka(value);
        else if (field === 'tutup') setDraftTutup(value);
        else if (field === 'istMulai') setDraftIstMulai(value);
        else setDraftIstSelesai(value);
    }, []);

    const handleSaveSchedule = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            await saveSchedule({
                jam_buka: draftBuka,
                jam_tutup: draftTutup,
                istirahat_mulai: draftIstMulai,
                istirahat_selesai: draftIstSelesai,
                isTempClosedToday: draftTempClosed,
                alasan_tutup: draftReason,
            });
            onClose();
        },
        [
            saveSchedule,
            draftBuka,
            draftTutup,
            draftIstMulai,
            draftIstSelesai,
            draftTempClosed,
            draftReason,
            onClose,
        ]
    );

    return {
        activeTimeField,
        setActiveTimeField,
        draftBuka,
        draftTutup,
        draftIstMulai,
        draftIstSelesai,
        draftTempClosed,
        setDraftTempClosed,
        draftReason,
        setDraftReason,
        getTimeFieldValue,
        getTimeFieldTitle,
        setTimeFieldValue,
        handleSaveSchedule,
    };
}
