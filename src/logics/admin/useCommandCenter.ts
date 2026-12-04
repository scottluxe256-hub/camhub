import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import type { Database } from '../../types/database';

type CameraRow = Database['public']['Tables']['cameras']['Row'];
type BorrowRequestRow = Database['public']['Tables']['borrow_requests']['Row'];

export interface CommandCenterStats {
    totalCameras: number;
    // 1. Unit Siap
    readyCount: number;
    readyRatio: number;
    readySubtitle: string;
    readyBadge: string;
    // 2. Sedang Dipinjam
    borrowedCount: number;
    borrowedRatio: number;
    borrowedSubtitle: string;
    borrowedBadge: string;
    hasOverdue: boolean;
    // 3. Booking Mendatang (Mingguan / 7 Hari ke Depan)
    upcomingCount: number;
    upcomingApprovedCount: number;
    upcomingPendingCount: number;
    upcomingRatio: number;
    upcomingSubtitle: string;
    upcomingBarLabel: string;
    upcomingBadge: string;
    hasUpcomingPending: boolean;
    isUpcomingSoon: boolean;
    // 4. Maintenance
    maintenanceCount: number;
    maintenanceRatio: number;
    maintenanceSubtitle: string;
    maintenanceBadge: string;
}

const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;

function formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getDateRangeStrings() {
    const now = new Date();
    const todayStr = formatLocalDate(now);

    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const tomorrowStr = formatLocalDate(tomorrow);

    const next7Days = new Date(now);
    next7Days.setDate(now.getDate() + 7);
    const next7DaysStr = formatLocalDate(next7Days);

    const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
    ).padStart(2, '0')}`;

    return { todayStr, tomorrowStr, next7DaysStr, currentHHMM };
}

function formatScheduleLabel(
    tanggalPinjam: string,
    jamMulai: string,
    todayStr: string,
    tomorrowStr: string
): string {
    const jam = jamMulai.slice(0, 5);
    if (tanggalPinjam === todayStr) return `Hari ini, ${jam} WIB`;
    if (tanggalPinjam === tomorrowStr) return `Besok, ${jam} WIB`;

    const parsed = new Date(`${tanggalPinjam}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return `${tanggalPinjam} • ${jam} WIB`;

    const namaHari = HARI_ID[parsed.getDay()];
    return `${namaHari}, ${jam} WIB`;
}

export function useCommandCenter() {
    const { session, loadingAuth } = useAuth();
    const accessToken = session?.access_token ?? null;

    const [cameras, setCameras] = useState<CameraRow[]>([]);
    const [requests, setRequests] = useState<BorrowRequestRow[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [clockTick, setClockTick] = useState(0);
    const syncTimerRef = useRef<number | null>(null);

    const fetchLatestData = useCallback(async (isInitial = false) => {
        const { todayStr, next7DaysStr } = getDateRangeStrings();

        const [camRes, reqRes] = await Promise.all([
            supabase
                .from('cameras')
                .select('*')
                .order('kode_inventaris', { ascending: true }),
            supabase
                .from('borrow_requests')
                .select('*')
                .in('status_request', ['Pending', 'Approved'])
                .lte('tanggal_pinjam', next7DaysStr),
        ]);

        if (camRes.data) {
            setCameras(camRes.data);
        }

        if (reqRes.data) {
            const filtered = reqRes.data.filter(
                (r) =>
                    r.status_request === 'Approved' ||
                    (r.tanggal_pinjam >= todayStr && r.tanggal_pinjam <= next7DaysStr)
            );
            setRequests(filtered);
        }

        if (isInitial) {
            setIsLoading(false);
        }
    }, []);

    const scheduleSilentSync = useCallback(() => {
        if (syncTimerRef.current) {
            window.clearTimeout(syncTimerRef.current);
        }
        syncTimerRef.current = window.setTimeout(() => {
            void fetchLatestData(false);
        }, 200);
    }, [fetchLatestData]);

    // Update jam lokal tiap 30 detik agar status overdue / jadwal berjalan tetap akurat
    useEffect(() => {
        const interval = window.setInterval(() => {
            setClockTick((prev) => prev + 1);
        }, 30_000);
        return () => window.clearInterval(interval);
    }, []);

    // Tunggu AuthContext selesai agar WebSocket membawa JWT Admin (lolos RLS)
    useEffect(() => {
        if (loadingAuth) return;

        let isMounted = true;
        let activeChannel: ReturnType<typeof supabase.channel> | null = null;
        let reconnectTimer: number | null = null;

        void fetchLatestData(true);

        const subscribeRealtime = () => {
            if (!isMounted) return;

            if (activeChannel) {
                void supabase.removeChannel(activeChannel);
                activeChannel = null;
            }

            if (accessToken) {
                void supabase.realtime.setAuth(accessToken);
            }

            const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

            activeChannel = supabase
                .channel(`command_center_rt_${uniqueSuffix}`)
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'cameras' },
                    (payload) => {
                        if (!isMounted) return;

                        if (payload.eventType === 'INSERT' && payload.new) {
                            const inserted = payload.new as CameraRow;
                            setCameras((prev) =>
                                prev.some((c) => c.id === inserted.id) ? prev : [...prev, inserted]
                            );
                        } else if (payload.eventType === 'UPDATE' && payload.new) {
                            const updated = payload.new as CameraRow;
                            setCameras((prev) =>
                                prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c))
                            );
                        } else if (payload.eventType === 'DELETE' && payload.old) {
                            const deletedId = (payload.old as Partial<CameraRow>).id;
                            if (deletedId) {
                                setCameras((prev) => prev.filter((c) => c.id !== deletedId));
                            }
                        }

                        scheduleSilentSync();
                    }
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'borrow_requests' },
                    (payload) => {
                        if (!isMounted) return;

                        if (payload.eventType === 'INSERT' && payload.new) {
                            const inserted = payload.new as BorrowRequestRow;
                            if (
                                inserted.status_request === 'Pending' ||
                                inserted.status_request === 'Approved'
                            ) {
                                setRequests((prev) =>
                                    prev.some((r) => r.id === inserted.id) ? prev : [...prev, inserted]
                                );
                            }
                        } else if (payload.eventType === 'UPDATE' && payload.new) {
                            const updated = payload.new as BorrowRequestRow;
                            setRequests((prev) => {
                                const isRelevant =
                                    updated.status_request === 'Pending' ||
                                    updated.status_request === 'Approved';
                                if (!isRelevant) {
                                    return prev.filter((r) => r.id !== updated.id);
                                }
                                const exists = prev.some((r) => r.id === updated.id);
                                return exists
                                    ? prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r))
                                    : [...prev, updated];
                            });
                        } else if (payload.eventType === 'DELETE' && payload.old) {
                            const deletedId = (payload.old as Partial<BorrowRequestRow>).id;
                            if (deletedId) {
                                setRequests((prev) => prev.filter((r) => r.id !== deletedId));
                            }
                        }

                        scheduleSilentSync();
                    }
                )
                .subscribe((status) => {
                    if (!isMounted) return;
                    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                        if (reconnectTimer) window.clearTimeout(reconnectTimer);
                        reconnectTimer = window.setTimeout(() => {
                            subscribeRealtime();
                            void fetchLatestData(false);
                        }, 2000);
                    }
                });
        };

        subscribeRealtime();

        // Sinkronisasi ulang saat tab aktif & polling cadangan tiap 15 detik jika Wi-Fi menahan WebSocket
        const handleVisibilityOrFocus = () => {
            if (document.visibilityState === 'visible') {
                void fetchLatestData(false);
            }
        };

        const fallbackPoller = window.setInterval(() => {
            if (document.visibilityState === 'visible') {
                void fetchLatestData(false);
            }
        }, 15_000);

        document.addEventListener('visibilitychange', handleVisibilityOrFocus);
        window.addEventListener('focus', handleVisibilityOrFocus);

        return () => {
            isMounted = false;
            if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
            if (reconnectTimer) window.clearTimeout(reconnectTimer);
            window.clearInterval(fallbackPoller);
            document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
            window.removeEventListener('focus', handleVisibilityOrFocus);
            if (activeChannel) {
                void supabase.removeChannel(activeChannel);
            }
        };
    }, [loadingAuth, accessToken, fetchLatestData, scheduleSilentSync]);

    const stats = useMemo<CommandCenterStats>(() => {
        void clockTick;
        const totalCameras = cameras.length;
        const safeTotal = Math.max(totalCameras, 1);
        const { todayStr, tomorrowStr, next7DaysStr, currentHHMM } = getDateRangeStrings();

        // 1. UNIT SIAP (Pengelompokan: Kamera, Lensa, Aksesoris)
        const ready = cameras.filter((c) => c.status === 'Tersedia');
        const readyRatio = totalCameras > 0 ? Math.round((ready.length / safeTotal) * 100) : 0;

        let kameraCount = 0;
        let lensaCount = 0;
        let aksesorisCount = 0;

        ready.forEach((cam) => {
            const rawType = (cam.tipe || '').toLowerCase();
            if (
                rawType.includes('kamera') ||
                rawType.includes('camera') ||
                rawType.includes('body')
            ) {
                kameraCount += 1;
            } else if (rawType.includes('lensa') || rawType.includes('lens')) {
                lensaCount += 1;
            } else {
                aksesorisCount += 1;
            }
        });

        const categoryParts: string[] = [];
        if (kameraCount > 0) categoryParts.push(`${kameraCount} Kamera`);
        if (lensaCount > 0) categoryParts.push(`${lensaCount} Lensa`);
        if (aksesorisCount > 0) categoryParts.push(`${aksesorisCount} Aksesoris`);

        const readyBadge =
            ready.length === 0
                ? 'Semua sedang dipinjam'
                : categoryParts.length > 0
                    ? categoryParts.join(' • ')
                    : `${readyRatio}% kapasitas lab`;

        // 2. SEDANG DIPINJAM (Unit fisik sedang di luar lab)
        const borrowed = cameras.filter((c) => c.status === 'Dipinjam');
        const borrowedRatio = totalCameras > 0 ? Math.round((borrowed.length / safeTotal) * 100) : 0;

        const activeBorrowedReqs = requests
            .filter((r) => {
                if (r.status_request !== 'Approved') return false;
                return (
                    r.tanggal_pinjam < todayStr ||
                    (r.tanggal_pinjam === todayStr && r.jam_mulai.slice(0, 5) <= currentHHMM)
                );
            })
            .sort((a, b) =>
                `${a.tanggal_pinjam}T${a.jam_selesai}`.localeCompare(
                    `${b.tanggal_pinjam}T${b.jam_selesai}`
                )
            );

        const nowTs = Date.now();
        const overdueReqs = activeBorrowedReqs.filter((r) => {
            const endTs = new Date(`${r.tanggal_pinjam}T${r.jam_selesai.slice(0, 5)}:00`).getTime();
            return !Number.isNaN(endTs) && nowTs > endTs;
        });

        const hasOverdue = overdueReqs.length > 0;
        const borrowedBadge = hasOverdue
            ? `${overdueReqs.length} melewati jadwal`
            : activeBorrowedReqs.length > 0
                ? `Kembali ${activeBorrowedReqs[0].jam_selesai.slice(0, 5)} WIB`
                : borrowed.length > 0
                    ? `${borrowed.length} unit di luar lab`
                    : 'Semua unit di lemari';

        // 3. BOOKING MENDATANG (Rentang Mingguan: Hari ini s/d 7 hari ke depan)
        const upcomingReqs = requests
            .filter((r) => {
                if (r.status_request !== 'Pending' && r.status_request !== 'Approved') {
                    return false;
                }
                if (r.tanggal_pinjam < todayStr || r.tanggal_pinjam > next7DaysStr) {
                    return false;
                }
                if (
                    r.tanggal_pinjam === todayStr &&
                    r.status_request === 'Approved' &&
                    r.jam_mulai.slice(0, 5) <= currentHHMM
                ) {
                    return false;
                }
                return true;
            })
            .sort((a, b) =>
                `${a.tanggal_pinjam}T${a.jam_mulai}`.localeCompare(
                    `${b.tanggal_pinjam}T${b.jam_mulai}`
                )
            );

        const upcomingCount = upcomingReqs.length;
        const upcomingApprovedCount = upcomingReqs.filter(
            (r) => r.status_request === 'Approved'
        ).length;
        const upcomingPendingCount = upcomingReqs.filter(
            (r) => r.status_request === 'Pending'
        ).length;

        const upcomingTodayCount = upcomingReqs.filter(
            (r) => r.tanggal_pinjam === todayStr
        ).length;
        const upcomingLaterCount = upcomingCount - upcomingTodayCount;

        const upcomingRatio =
            upcomingCount === 0
                ? 0
                : upcomingTodayCount > 0
                    ? Math.round((upcomingTodayCount / upcomingCount) * 100)
                    : Math.min(100, Math.round((upcomingCount / safeTotal) * 100));

        const upcomingSubtitle =
            upcomingCount === 0
                ? '7 hari ke depan kosong'
                : upcomingPendingCount > 0
                    ? `${upcomingPendingCount} menunggu ACC`
                    : 'Semua jadwal terkonfirmasi';

        const upcomingBadge =
            upcomingCount === 0
                ? 'Tidak ada jadwal minggu ini'
                : upcomingTodayCount > 0 && upcomingLaterCount > 0
                    ? `${upcomingTodayCount} hari ini • ${upcomingLaterCount} terjadwal`
                    : upcomingTodayCount > 0
                        ? `${upcomingTodayCount} hari ini`
                        : `${upcomingLaterCount} terjadwal`;

        const firstUpcoming = upcomingReqs[0];
        const firstUpcomingCam = firstUpcoming
            ? cameras.find((c) => c.id === firstUpcoming.camera_id)
            : undefined;

        const isUpcomingSoon = (() => {
            if (!firstUpcoming || firstUpcoming.tanggal_pinjam !== todayStr) return false;
            const startTs = new Date(
                `${firstUpcoming.tanggal_pinjam}T${firstUpcoming.jam_mulai.slice(0, 5)}:00`
            ).getTime();
            const diffMs = startTs - nowTs;
            return !Number.isNaN(diffMs) && diffMs >= 0 && diffMs <= 60 * 60 * 1000;
        })();

        const upcomingBarLabel = !firstUpcoming
            ? 'Belum ada reservasi'
            : `${firstUpcomingCam?.kode_inventaris ?? 'UNIT'} • ${formatScheduleLabel(
                firstUpcoming.tanggal_pinjam,
                firstUpcoming.jam_mulai,
                todayStr,
                tomorrowStr
            ).replace(' WIB', '')}`;

        // 4. MAINTENANCE (Opsi B: Sampel kode inventaris + sisa unitnya)
        const maintenance = cameras.filter((c) => c.status === 'Maintenance');
        const maintenanceRatio =
            totalCameras > 0 ? Math.round((maintenance.length / safeTotal) * 100) : 0;

        const maintenanceSubtitle =
            maintenance.length === 0
                ? '0 kendala tercatat'
                : maintenance.length === 1
                    ? '1 unit dalam perbaikan'
                    : 'Dalam antrean perbaikan';

        const maintenanceBadge = (() => {
            if (maintenance.length === 0) return 'Semua kondisi prima';
            const first = maintenance[0];
            if (maintenance.length === 1) {
                return `${first.kode_inventaris} • Dalam perbaikan`;
            }
            return `${first.kode_inventaris} & ${maintenance.length - 1} unit lainnya`;
        })();

        return {
            totalCameras,
            readyCount: ready.length,
            readyRatio,
            readySubtitle: `Dari ${totalCameras} inventaris`,
            readyBadge,
            borrowedCount: borrowed.length,
            borrowedRatio,
            borrowedSubtitle: `${borrowedRatio}% sedang dipinjam`,
            borrowedBadge,
            hasOverdue,
            upcomingCount,
            upcomingApprovedCount,
            upcomingPendingCount,
            upcomingRatio,
            upcomingSubtitle,
            upcomingBarLabel,
            upcomingBadge,
            hasUpcomingPending: upcomingPendingCount > 0,
            isUpcomingSoon,
            maintenanceCount: maintenance.length,
            maintenanceRatio,
            maintenanceSubtitle,
            maintenanceBadge,
        };
    }, [cameras, requests, clockTick]);

    return { isLoading, stats };
}
