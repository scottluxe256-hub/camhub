import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import type {
    BorrowRequestItem,
    CameraItem,
    Database,
    ProfileItem,
} from '../../types/database';
import type { LiteCamera, LiteStudent } from './adminBookingTypes';
import {
    evaluateStudentClearance,
    type StudentClearanceCheckResult,
} from './crew.helpers';
import { useAdminBookingMasterData } from './useAdminBookingMasterData';
import { useAdminBookingSchedule } from './useAdminBookingSchedule';

interface UseAdminBookingModalParams {
    isOpen: boolean;
    onClose: () => void;
}

export function useAdminBookingModal({
    isOpen,
    onClose,
}: UseAdminBookingModalParams) {
    const [selectedStudent, setSelectedStudent] = useState<LiteStudent | null>(
        null
    );
    const [selectedCamera, setSelectedCamera] = useState<LiteCamera | null>(
        null
    );
    const [reason, setReason] = useState<string>('Pengganti Unit Bermasalah');

    const [activeTimeTarget, setActiveTimeTarget] = useState<
        'start' | 'end' | null
    >(null);
    const [isDatePopupOpen, setIsDatePopupOpen] = useState(false);
    const [isContentReady, setIsContentReady] = useState(false);

    const [studentClearance, setStudentClearance] =
        useState<StudentClearanceCheckResult | null>(null);
    const [isCheckingClearance, setIsCheckingClearance] = useState(false);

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

    const verifyStudentClearance = useCallback(
        async (studentId: string): Promise<StudentClearanceCheckResult> => {
            const [profRes, reqRes] = await Promise.all([
                supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', studentId)
                    .maybeSingle(),
                supabase
                    .from('borrow_requests')
                    .select('*')
                    .eq('user_id', studentId)
                    .eq('status_request', 'Approved'),
            ]);

            const approvedReqs = Array.isArray(reqRes.data)
                ? (reqRes.data as BorrowRequestItem[])
                : [];

            const camMap = new Map<string, CameraItem>();
            if (approvedReqs.length > 0) {
                const camIds = Array.from(
                    new Set(
                        approvedReqs
                            .map((r) => r.camera_id)
                            .filter((id): id is string => Boolean(id))
                    )
                );
                if (camIds.length > 0) {
                    const { data: camsData } = await supabase
                        .from('cameras')
                        .select('*')
                        .in('id', camIds);

                    if (Array.isArray(camsData)) {
                        for (const c of camsData as CameraItem[]) {
                            if (c?.id) camMap.set(c.id, c);
                        }
                    }
                }
            }

            return evaluateStudentClearance(
                (profRes.data as ProfileItem | null) ?? null,
                approvedReqs,
                camMap
            );
        },
        []
    );

    // 2-Stage Mount: biarkan animasi pop-out GPU berjalan dulu ~120ms baru render daftar panjang
    useEffect(() => {
        if (!isOpen) {
            setIsContentReady(false);
            return;
        }

        setReason('Pengganti Unit Bermasalah');
        setSelectedStudent(null);
        setSelectedCamera(null);
        setStudentClearance(null);
        setIsCheckingClearance(false);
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

    // Cek otomatis kelayakan akun setiap kali admin memilih siswa
    useEffect(() => {
        if (!isOpen || !selectedStudent) {
            setStudentClearance(null);
            setIsCheckingClearance(false);
            return;
        }

        let isCancelled = false;
        setIsCheckingClearance(true);
        setStudentClearance(null);
        setErrorMsg(null);

        void verifyStudentClearance(selectedStudent.id)
            .then((result) => {
                if (isCancelled) return;
                setStudentClearance(result);
                if (!result.canBorrow) {
                    setErrorMsg(
                        result.blockReason ||
                            'Akun siswa sedang dalam status Hold dan tidak dapat meminjam unit.'
                    );
                }
            })
            .catch(() => {
                if (isCancelled) return;
                setStudentClearance(null);
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsCheckingClearance(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [isOpen, selectedStudent, verifyStudentClearance]);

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

    const isStudentCleared = studentClearance ? studentClearance.canBorrow : true;

    const canSubmit =
        Boolean(selectedStudent) &&
        Boolean(selectedCamera) &&
        Boolean(schedule.borrowDate) &&
        schedule.isScheduleSelectionValid &&
        reason.trim().length > 0 &&
        !isCheckingClearance &&
        isStudentCleared &&
        !isSubmitting;

    const handleDirectBorrow = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            if (!selectedStudent || !selectedCamera || isCheckingClearance) {
                return;
            }
            if (!schedule.isScheduleSelectionValid) {
                setErrorMsg(
                    'Rentang jam bentrok atau di luar jam operasional (07:00 – 15:00).'
                );
                return;
            }

            setIsSubmitting(true);
            setErrorMsg(null);

            try {
                // Re-verifikasi kelayakan siswa sesaat sebelum serah terima unit
                const latestClearance = await verifyStudentClearance(
                    selectedStudent.id
                );
                setStudentClearance(latestClearance);

                if (!latestClearance.canBorrow) {
                    setErrorMsg(
                        latestClearance.blockReason ||
                            'Akun siswa sedang dalam status Hold dan tidak dapat meminjam unit.'
                    );
                    setIsSubmitting(false);
                    return;
                }

                const { data: latestCam, error: camErr } = await supabase
                    .from('cameras')
                    .select('id, stok, status')
                    .eq('id', selectedCamera.id)
                    .single();

                if (camErr || !latestCam || latestCam.stok <= 0) {
                    setErrorMsg(
                        'Stok unit ini baru saja habis. Silakan pilih unit lain.'
                    );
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
                    const cleanMsg = (
                        reqErr.message || 'Gagal mencatat peminjaman manual.'
                    ).replace(/^AKUN_HOLD(?:_OVERDUE)?:\s*/i, '');
                    setErrorMsg(cleanMsg);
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
                setErrorMsg(
                    'Terjadi kesalahan jaringan saat menyimpan peminjaman.'
                );
                setIsSubmitting(false);
            }
        },
        [
            selectedStudent,
            selectedCamera,
            isCheckingClearance,
            schedule,
            verifyStudentClearance,
            reason,
            master,
            onClose,
        ]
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
        studentClearance,
        isCheckingClearance,
        isSubmitting,
        errorMsg,
        successBanner,
        canSubmit,
        handleDirectBorrow,
        handleConfirmTime,
    };
}
