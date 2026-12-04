import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import type { Database } from '../../types/database';
import type { LiteCamera, LiteStudent } from './adminBookingTypes';
import { useAdminBookingMasterData } from './useAdminBookingMasterData';
import { useAdminBookingSchedule } from './useAdminBookingSchedule';

interface UseAdminBookingModalParams {
    isOpen: boolean;
    onClose: () => void;
}

export function useAdminBookingModal({ isOpen, onClose }: UseAdminBookingModalParams) {
    const [selectedStudent, setSelectedStudent] = useState<LiteStudent | null>(null);
    const [selectedCamera, setSelectedCamera] = useState<LiteCamera | null>(null);
    const [reason, setReason] = useState<string>('Pengganti Unit Bermasalah');

    const [activeTimeTarget, setActiveTimeTarget] = useState<'start' | 'end' | null>(null);
    const [isDatePopupOpen, setIsDatePopupOpen] = useState(false);
    const [isContentReady, setIsContentReady] = useState(false);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [successBanner, setSuccessBanner] = useState<string | null>(null);

    const closeTimerRef = useRef<number | null>(null);

    const master = useAdminBookingMasterData(isOpen);
    const schedule = useAdminBookingSchedule({
        isOpen,
        selectedCamera,
        studioHours: master.studioHours,
    });

    // 2-Stage Mount: biarkan animasi pop-out GPU berjalan dulu ~120ms baru render daftar panjang
    useEffect(() => {
        if (!isOpen) {
            setIsContentReady(false);
            return;
        }

        setReason('Pengganti Unit Bermasalah');
        setSelectedStudent(null);
        setSelectedCamera(null);
        setActiveTimeTarget(null);
        setIsDatePopupOpen(false);
        setErrorMsg(null);
        setSuccessBanner(null);
        setIsSubmitting(false);
        setIsContentReady(false);

        const readyTimer = window.setTimeout(() => {
            setIsContentReady(true);
        }, 120);

        return () => {
            window.clearTimeout(readyTimer);
            if (closeTimerRef.current !== null) {
                window.clearTimeout(closeTimerRef.current);
                closeTimerRef.current = null;
            }
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !activeTimeTarget && !isDatePopupOpen) {
                onClose();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose, activeTimeTarget, isDatePopupOpen]);

    const canSubmit =
        Boolean(selectedStudent) &&
        Boolean(selectedCamera) &&
        Boolean(schedule.borrowDate) &&
        schedule.isScheduleSelectionValid &&
        reason.trim().length > 0 &&
        !isSubmitting;

    const handleDirectBorrow = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            if (!selectedStudent || !selectedCamera) return;
            if (!schedule.isScheduleSelectionValid) {
                setErrorMsg(
                    'Rentang jam bentrok atau di luar jam operasional (07:00 – 15:00).'
                );
                return;
            }

            setIsSubmitting(true);
            setErrorMsg(null);

            try {
                const { data: latestCam, error: camErr } = await supabase
                    .from('cameras')
                    .select('id, stok, status')
                    .eq('id', selectedCamera.id)
                    .single();

                if (camErr || !latestCam || latestCam.stok <= 0) {
                    setErrorMsg('Stok unit ini baru saja habis. Silakan pilih unit lain.');
                    setIsSubmitting(false);
                    return;
                }

                const insertPayload: Database['public']['Tables']['borrow_requests']['Insert'] =
                    {
                        user_id: selectedStudent.id,
                        camera_id: selectedCamera.id,
                        tanggal_pinjam: schedule.borrowDate,
                        jam_mulai: `${schedule.startTime}:00`,
                        jam_selesai: `${schedule.endTime}:00`,
                        rencana_kembali: `${schedule.borrowDate}T${schedule.endTime}:00`,
                        alasan_pinjam: reason.trim(),
                        status_request: 'Approved',
                        catatan_admin: 'Input manual loket oleh admin',
                    };

                const { error: reqErr } = await supabase
                    .from('borrow_requests')
                    .insert(insertPayload as never);

                if (reqErr) {
                    setErrorMsg(reqErr.message || 'Gagal mencatat peminjaman manual.');
                    setIsSubmitting(false);
                    return;
                }

                const nextStock = Math.max(0, latestCam.stok - 1);
                await supabase
                    .from('cameras')
                    .update({
                        stok: nextStock,
                        status: nextStock === 0 ? 'Dipinjam' : 'Tersedia',
                    } as never)
                    .eq('id', selectedCamera.id);

                master.syncLocalCameraStock(selectedCamera.id, nextStock);

                setSuccessBanner(
                    `${selectedCamera.nama_barang} (${selectedCamera.kode_inventaris}) diserahkan ke ${
                        selectedStudent.nama_lengkap || 'Siswa'
                    }.`
                );

                closeTimerRef.current = window.setTimeout(() => {
                    onClose();
                }, 850);
            } catch {
                setErrorMsg('Terjadi kesalahan jaringan saat menyimpan peminjaman.');
                setIsSubmitting(false);
            }
        },
        [selectedStudent, selectedCamera, schedule, reason, master, onClose]
    );

    const handleConfirmTime = useCallback(
        (val: string) => {
            if (activeTimeTarget === 'start') {
                schedule.setStartTime(val);
            } else {
                schedule.setEndTime(val);
            }
        },
        [activeTimeTarget, schedule]
    );

    return {
        ...master,
        ...schedule,
        isContentReady,
        selectedStudent,
        setSelectedStudent,
        selectedCamera,
        setSelectedCamera,
        reason,
        setReason,
        activeTimeTarget,
        setActiveTimeTarget,
        isDatePopupOpen,
        setIsDatePopupOpen,
        isSubmitting,
        errorMsg,
        successBanner,
        canSubmit,
        handleDirectBorrow,
        handleConfirmTime,
    };
}
