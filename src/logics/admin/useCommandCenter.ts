import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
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
    // 2. Sedang Dipakai
    borrowedCount: number;
    borrowedRatio: number;
    borrowedSubtitle: string;
    borrowedBadge: string;
    hasOverdue: boolean;
    // 3. Booking Hari Ini
    todayTotalCount: number;
    todayCompletedCount: number;
    todayRatio: number;
    todaySubtitle: string;
    todayBarLabel: string;
    todayBadge: string;
    // 4. Maintenance
    maintenanceCount: number;
    maintenanceRatio: number;
    maintenanceSubtitle: string;
    maintenanceBadge: string;
}

function getTodayLocalDate(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function useCommandCenter() {
    const [cameras, setCameras] = useState<CameraRow[]>([]);
    const [requests, setRequests] = useState<BorrowRequestRow[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        const todayStr = getTodayLocalDate();
        const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

        const fetchInitialData = async () => {
            const [camRes, reqRes] = await Promise.all([
                supabase
                    .from('cameras')
                    .select('*')
                    .order('kode_inventaris', { ascending: true }),
                supabase
                    .from('borrow_requests')
                    .select('*')
                    .or(`status_request.eq.Approved,tanggal_pinjam.eq.${todayStr}`),
            ]);

            if (!isMounted) return;

            if (camRes.data) setCameras(camRes.data);
            if (reqRes.data) setRequests(reqRes.data);
            setIsLoading(false);
        };

        void fetchInitialData();

        const shouldKeepRequest = (row: BorrowRequestRow) => {
            const currentToday = getTodayLocalDate();
            return row.status_request === 'Approved' || row.tanggal_pinjam === currentToday;
        };

        const channel = supabase
            .channel(`command_center_${uniqueSuffix}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'cameras' },
                (payload) => {
                    if (!isMounted) return;
                    if (payload.eventType === 'INSERT') {
                        setCameras((prev) => [...prev, payload.new as CameraRow]);
                    } else if (payload.eventType === 'UPDATE') {
                        setCameras((prev) =>
                            prev.map((c) => (c.id === payload.new.id ? (payload.new as CameraRow) : c))
                        );
                    } else if (payload.eventType === 'DELETE') {
                        setCameras((prev) => prev.filter((c) => c.id !== payload.old.id));
                    }
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'borrow_requests' },
                (payload) => {
                    if (!isMounted) return;
                    if (payload.eventType === 'INSERT') {
                        const inserted = payload.new as BorrowRequestRow;
                        if (shouldKeepRequest(inserted)) {
                            setRequests((prev) => [...prev, inserted]);
                        }
                    } else if (payload.eventType === 'UPDATE') {
                        const updated = payload.new as BorrowRequestRow;
                        setRequests((prev) => {
                            if (!shouldKeepRequest(updated)) {
                                return prev.filter((r) => r.id !== updated.id);
                            }
                            const exists = prev.some((r) => r.id === updated.id);
                            return exists
                                ? prev.map((r) => (r.id === updated.id ? updated : r))
                                : [...prev, updated];
                        });
                    } else if (payload.eventType === 'DELETE') {
                        setRequests((prev) => prev.filter((r) => r.id !== payload.old.id));
                    }
                }
            )
            .subscribe();

        return () => {
            isMounted = false;
            void supabase.removeChannel(channel);
        };
    }, []);

    const stats = useMemo<CommandCenterStats>(() => {
        const totalCameras = cameras.length;
        const safeTotal = Math.max(totalCameras, 1);
        const todayStr = getTodayLocalDate();

        // 1. UNIT SIAP
        const ready = cameras.filter((c) => c.status === 'Tersedia');
        const readyRatio = totalCameras > 0 ? Math.round((ready.length / safeTotal) * 100) : 0;

        const categoryMap = new Map<string, number>();
        ready.forEach((cam) => {
            const rawType = (cam.tipe || 'Unit').trim();
            const shortLabel = rawType.split(' ')[0];
            categoryMap.set(shortLabel, (categoryMap.get(shortLabel) ?? 0) + 1);
        });

        const topCategories = Array.from(categoryMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 2)
            .map(([label, count]) => `${count} ${label}`);

        const readyBadge =
            ready.length === 0
                ? 'Semua sedang terpakai'
                : topCategories.length > 0
                    ? topCategories.join(' • ')
                    : `${readyRatio}% kapasitas lab`;

        // 2. SEDANG DIPAKAI
        const borrowed = cameras.filter((c) => c.status === 'Dipinjam');
        const borrowedRatio = totalCameras > 0 ? Math.round((borrowed.length / safeTotal) * 100) : 0;

        const approvedReqs = requests
            .filter((r) => r.status_request === 'Approved')
            .sort((a, b) => a.jam_selesai.localeCompare(b.jam_selesai));

        const now = Date.now();
        const overdueReqs = approvedReqs.filter((r) => {
            const endTs = new Date(`${r.tanggal_pinjam}T${r.jam_selesai.slice(0, 5)}:00`).getTime();
            return !Number.isNaN(endTs) && now > endTs;
        });

        const hasOverdue = overdueReqs.length > 0;
        const borrowedBadge = hasOverdue
            ? `${overdueReqs.length} melewati jadwal`
            : approvedReqs.length > 0
                ? `Kembali ${approvedReqs[0].jam_selesai.slice(0, 5)} WIB`
                : borrowed.length > 0
                    ? `${borrowed.length} unit di luar lab`
                    : 'Semua unit di lemari';

        // 3. BOOKING HARI INI (MURNI KESELURUHAN PEMINJAMAN HARI INI)
        const todayBookings = requests
            .filter((r) => r.tanggal_pinjam === todayStr && r.status_request !== 'Rejected')
            .sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai));

        const todayTotalCount = todayBookings.length;
        const todayCompletedCount = todayBookings.filter(
            (r) => r.status_request === 'Returned'
        ).length;

        const todayRatio =
            todayTotalCount > 0 ? Math.round((todayCompletedCount / todayTotalCount) * 100) : 0;

        const todaySubtitle =
            todayTotalCount > 0 ? 'Total jadwal hari ini' : 'Belum ada jadwal hari ini';

        const todayBarLabel =
            todayTotalCount === 0
                ? 'Jadwal kosong'
                : `${todayCompletedCount} dari ${todayTotalCount} sesi selesai`;

        const todayBadge = (() => {
            if (todayTotalCount === 0) return 'Tidak ada peminjaman hari ini';
            const earliestStart = todayBookings[0].jam_mulai.slice(0, 5);
            const latestEnd =
                todayBookings
                    .map((r) => r.jam_selesai.slice(0, 5))
                    .sort()
                    .at(-1) ?? earliestStart;
            return `Jadwal ${earliestStart} – ${latestEnd} WIB`;
        })();

        // 4. MAINTENANCE
        const maintenance = cameras.filter((c) => c.status === 'Maintenance');
        const maintenanceRatio =
            totalCameras > 0 ? Math.round((maintenance.length / safeTotal) * 100) : 0;

        const maintenanceBadge = (() => {
            if (maintenance.length === 0) return 'Semua kondisi prima';
            const first = maintenance[0];
            if (maintenance.length === 1) {
                return first.kondisi && first.kondisi.toLowerCase() !== 'baik'
                    ? `${first.kode_inventaris} • ${first.kondisi}`
                    : `${first.kode_inventaris} • Perbaikan`;
            }
            return `${first.kode_inventaris} +${maintenance.length - 1} lainnya`;
        })();

        return {
            totalCameras,
            readyCount: ready.length,
            readyRatio,
            readySubtitle: `Dari ${totalCameras} inventaris`,
            readyBadge,
            borrowedCount: borrowed.length,
            borrowedRatio,
            borrowedSubtitle: `${borrowedRatio}% sedang dipakai`,
            borrowedBadge,
            hasOverdue,
            todayTotalCount,
            todayCompletedCount,
            todayRatio,
            todaySubtitle,
            todayBarLabel,
            todayBadge,
            maintenanceCount: maintenance.length,
            maintenanceRatio,
            maintenanceSubtitle:
                maintenance.length > 0 ? 'Dalam pengecekan' : '0 kendala tercatat',
            maintenanceBadge,
        };
    }, [cameras, requests]);

    return { isLoading, stats };
}