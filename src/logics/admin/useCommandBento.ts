import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import type { Database, ProfileItem } from '../../types/database';

type CameraRow = Database['public']['Tables']['cameras']['Row'];
type BorrowRequestRow = Database['public']['Tables']['borrow_requests']['Row'];
type StudioSettingsRow = Database['public']['Tables']['studio_settings']['Row'];

export interface EnrichedBorrowItem extends BorrowRequestRow {
    studentName: string;
    studentClass: string;
    studentAvatar: string | null;
    cameraName: string;
    cameraCode: string;
    cameraType: string;
    cameraImage: string | null;
    isOverdue: boolean;
    countdownText: string;
    timeWindowLabel: string;
}

export interface HistogramDayPoint {
    dayShort: string;
    dayFull: string;
    dateStr: string;
    count: number;
    isToday: boolean;
}

export interface RadarCategoryPoint {
    category: 'Kamera' | 'Lensa' | 'Audio' | 'Lighting' | 'Aksesoris';
    loanCount: number;
    unitCount: number;
    score: number;
}

export interface ActivityLogItem {
    id: string;
    timeLabel: string;
    actorName: string;
    actorClass: string;
    cameraName: string;
    cameraCode: string;
    status: BorrowRequestRow['status_request'];
    description: string;
    adminNote: string | null;
}

const DAY_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;
const DAY_FULL_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
const RADAR_CATEGORIES = ['Kamera', 'Lensa', 'Audio', 'Lighting', 'Aksesoris'] as const;

function formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatClockHHMM(isoString: string): string {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '--:--';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatDurationHMS(diffMs: number): string {
    const totalSeconds = Math.max(0, Math.floor(Math.abs(diffMs) / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(
        2,
        '0'
    )}:${String(seconds).padStart(2, '0')}`;
    return diffMs < 0 ? `+${formatted}` : formatted;
}

function classifyGearCategory(
    tipe: string | null,
    namaBarang: string
): RadarCategoryPoint['category'] {
    const raw = `${tipe ?? ''} ${namaBarang}`.toLowerCase();
    if (raw.includes('lensa') || raw.includes('lens')) return 'Lensa';
    if (
        raw.includes('audio') ||
        raw.includes('mic') ||
        raw.includes('sound') ||
        raw.includes('recorder')
    ) {
        return 'Audio';
    }
    if (
        raw.includes('light') ||
        raw.includes('lampu') ||
        raw.includes('flash') ||
        raw.includes('led') ||
        raw.includes('softbox')
    ) {
        return 'Lighting';
    }
    if (
        raw.includes('kamera') ||
        raw.includes('camera') ||
        raw.includes('body') ||
        raw.includes('sony') ||
        raw.includes('canon') ||
        raw.includes('fujifilm')
    ) {
        return 'Kamera';
    }
    return 'Aksesoris';
}

export function useCommandBento() {
    const { session, loadingAuth } = useAuth();
    const accessToken = session?.access_token ?? null;

    const [cameras, setCameras] = useState<CameraRow[]>([]);
    const [profiles, setProfiles] = useState<ProfileItem[]>([]);
    const [requests, setRequests] = useState<BorrowRequestRow[]>([]);
    const [, setStudioSettings] = useState<StudioSettingsRow | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [notifyingId, setNotifyingId] = useState<string | null>(null);
    const [notifiedIds, setNotifiedIds] = useState<Record<string, boolean>>({});
    const [nowTimestamp, setNowTimestamp] = useState<number>(() => Date.now());
    const syncTimerRef = useRef<number | null>(null);

    const fetchAllData = useCallback(async (isInitial = false) => {
        const past30Days = new Date();
        past30Days.setDate(past30Days.getDate() - 30);
        const past30Str = formatLocalDate(past30Days);

        const [camRes, profRes, reqRes, settingsRes] = await Promise.all([
            supabase
                .from('cameras')
                .select('*')
                .order('kode_inventaris', { ascending: true }),
            supabase.from('profiles').select('*'),
            supabase
                .from('borrow_requests')
                .select('*')
                .gte('tanggal_pinjam', past30Str)
                .order('created_at', { ascending: false })
                .limit(120),
            supabase
                .from('studio_settings')
                .select('*')
                .order('id', { ascending: true })
                .limit(1)
                .maybeSingle(),
        ]);

        if (camRes.data) setCameras(camRes.data);
        if (profRes.data) setProfiles(profRes.data);
        if (reqRes.data) setRequests(reqRes.data);
        if (settingsRes.data) setStudioSettings(settingsRes.data);

        if (isInitial) {
            setIsLoading(false);
        }
    }, []);

    const scheduleSilentSync = useCallback(() => {
        if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = window.setTimeout(() => {
            void fetchAllData(false);
        }, 120);
    }, [fetchAllData]);

    // Tick setiap 1 detik agar timer hitung mundur & keterlambatan berjalan live
    useEffect(() => {
        const interval = window.setInterval(() => {
            setNowTimestamp(Date.now());
        }, 1000);
        return () => window.clearInterval(interval);
    }, []);

    // Supabase Realtime Subscription Live untuk semua tabel terkait
    useEffect(() => {
        if (loadingAuth) return;

        let isMounted = true;
        let activeChannel: ReturnType<typeof supabase.channel> | null = null;
        let reconnectTimer: number | null = null;

        void fetchAllData(true);

        const subscribeRealtime = () => {
            if (!isMounted) return;
            if (activeChannel) {
                void supabase.removeChannel(activeChannel);
                activeChannel = null;
            }

            if (accessToken) {
                void supabase.realtime.setAuth(accessToken);
            }

            const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

            activeChannel = supabase
                .channel(`command_bento_live_${suffix}`)
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'borrow_requests' },
                    () => {
                        if (isMounted) scheduleSilentSync();
                    }
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'cameras' },
                    () => {
                        if (isMounted) scheduleSilentSync();
                    }
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'profiles' },
                    () => {
                        if (isMounted) scheduleSilentSync();
                    }
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'studio_settings' },
                    () => {
                        if (isMounted) scheduleSilentSync();
                    }
                )
                .subscribe((status) => {
                    if (!isMounted) return;
                    if (
                        status === 'CHANNEL_ERROR' ||
                        status === 'TIMED_OUT' ||
                        status === 'CLOSED'
                    ) {
                        if (reconnectTimer) window.clearTimeout(reconnectTimer);
                        reconnectTimer = window.setTimeout(() => {
                            subscribeRealtime();
                            void fetchAllData(false);
                        }, 1800);
                    }
                });
        };

        subscribeRealtime();

        const handleVisible = () => {
            if (document.visibilityState === 'visible') {
                void fetchAllData(false);
            }
        };

        document.addEventListener('visibilitychange', handleVisible);
        window.addEventListener('focus', handleVisible);

        return () => {
            isMounted = false;
            if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
            if (reconnectTimer) window.clearTimeout(reconnectTimer);
            document.removeEventListener('visibilitychange', handleVisible);
            window.removeEventListener('focus', handleVisible);
            if (activeChannel) void supabase.removeChannel(activeChannel);
        };
    }, [loadingAuth, accessToken, fetchAllData, scheduleSilentSync]);

    // Aksi Admin: Setujui (ACC)
    const handleApproveRequest = useCallback(
        async (item: EnrichedBorrowItem) => {
            if (processingId) return;
            setProcessingId(item.id);
            const todayStr = formatLocalDate(new Date());

            setRequests((prev) =>
                prev.map((r) => (r.id === item.id ? { ...r, status_request: 'Approved' } : r))
            );

            try {
                const { error } = await supabase
                    .from('borrow_requests')
                    .update({ status_request: 'Approved' })
                    .eq('id', item.id);

                if (!error && item.tanggal_pinjam <= todayStr) {
                    const targetCam = cameras.find((c) => c.id === item.camera_id);
                    const nextStock = Math.max(0, (targetCam?.stok ?? 1) - 1);
                    await supabase
                        .from('cameras')
                        .update({
                            status: nextStock === 0 ? 'Dipinjam' : (targetCam?.status ?? 'Dipinjam'),
                            stok: nextStock,
                        })
                        .eq('id', item.camera_id);
                }
            } finally {
                setProcessingId(null);
                scheduleSilentSync();
            }
        },
        [cameras, processingId, scheduleSilentSync]
    );

    // Aksi Admin: Tolak Pengajuan
    const handleRejectRequest = useCallback(
        async (item: EnrichedBorrowItem) => {
            if (processingId) return;
            setProcessingId(item.id);

            setRequests((prev) =>
                prev.map((r) =>
                    r.id === item.id
                        ? {
                              ...r,
                              status_request: 'Rejected',
                              catatan_admin: 'Pengajuan ditolak dari Command Center',
                          }
                        : r
                )
            );

            try {
                await supabase
                    .from('borrow_requests')
                    .update({
                        status_request: 'Rejected',
                        catatan_admin: 'Pengajuan ditolak dari Command Center',
                    })
                    .eq('id', item.id);
            } finally {
                setProcessingId(null);
                scheduleSilentSync();
            }
        },
        [processingId, scheduleSilentSync]
    );

    // Aksi Admin: Konfirmasi Pengembalian Alat
    const handleReturnRequest = useCallback(
        async (item: EnrichedBorrowItem) => {
            if (processingId) return;
            setProcessingId(item.id);
            const returnedIso = new Date().toISOString();

            setRequests((prev) =>
                prev.map((r) =>
                    r.id === item.id
                        ? { ...r, status_request: 'Returned', tanggal_dikembalikan: returnedIso }
                        : r
                )
            );

            try {
                const { error } = await supabase
                    .from('borrow_requests')
                    .update({
                        status_request: 'Returned',
                        tanggal_dikembalikan: returnedIso,
                    })
                    .eq('id', item.id);

                if (!error) {
                    const targetCam = cameras.find((c) => c.id === item.camera_id);
                    const nextStock = (targetCam?.stok ?? 0) + 1;
                    await supabase
                        .from('cameras')
                        .update({
                            status: targetCam?.status === 'Maintenance' ? 'Maintenance' : 'Tersedia',
                            stok: nextStock,
                        })
                        .eq('id', item.camera_id);
                }
            } finally {
                setProcessingId(null);
                scheduleSilentSync();
            }
        },
        [cameras, processingId, scheduleSilentSync]
    );

    // Aksi Admin: Kirim Notif Manual untuk Peminjam yang Terlambat
    const handleSendOverdueNotif = useCallback(
        async (item: EnrichedBorrowItem) => {
            if (notifyingId || !item.isOverdue) return;
            setNotifyingId(item.id);

            try {
                await supabase
                    .from('borrow_requests')
                    .update({
                        notif_final_warning_sent: true,
                        catatan_admin: `Pengingat pengembalian dikirim pukul ${formatClockHHMM(
                            new Date().toISOString()
                        )} WIB`,
                    })
                    .eq('id', item.id);

                setNotifiedIds((prev) => ({ ...prev, [item.id]: true }));
            } finally {
                setNotifyingId(null);
                scheduleSilentSync();
            }
        },
        [notifyingId, scheduleSilentSync]
    );

    const derived = useMemo(() => {
        const now = new Date(nowTimestamp);
        const todayStr = formatLocalDate(now);

        const cameraMap = new Map<string, CameraRow>();
        cameras.forEach((c) => cameraMap.set(c.id, c));

        const profileMap = new Map<string, ProfileItem>();
        profiles.forEach((p) => profileMap.set(p.id, p));

        const enrich = (r: BorrowRequestRow): EnrichedBorrowItem => {
            const prof = profileMap.get(r.user_id);
            const cam = cameraMap.get(r.camera_id);
            const returnTargetDate = r.rencana_kembali || r.tanggal_pinjam;
            const endTs = new Date(
                `${returnTargetDate}T${r.jam_selesai.slice(0, 5)}:00`
            ).getTime();

            const diffMs = Number.isNaN(endTs) ? 0 : endTs - nowTimestamp;
            const isOverdue =
                r.status_request === 'Approved' && !Number.isNaN(endTs) && diffMs < 0;

            const datePrefix = r.tanggal_pinjam === todayStr ? 'Hari ini' : r.tanggal_pinjam;
            const timeWindowLabel = `${datePrefix} • ${r.jam_mulai.slice(0, 5)}–${r.jam_selesai.slice(
                0,
                5
            )}`;

            return {
                ...r,
                studentName: prof?.nama_lengkap || 'Siswa Studio',
                studentClass: prof?.kelas || 'Umum',
                studentAvatar: prof?.foto_url || null,
                cameraName: cam?.nama_barang || 'Perangkat Studio',
                cameraCode: cam?.kode_inventaris || 'UNIT',
                cameraType: cam?.tipe || 'Alat',
                cameraImage: cam?.image_url || null,
                isOverdue,
                countdownText: Number.isNaN(endTs) ? '--:--:--' : formatDurationHMS(diffMs),
                timeWindowLabel,
            };
        };

        // 1. Antrean Perlu ACC & Aktif Dipinjam
        const pendingQueue = requests
            .filter((r) => r.status_request === 'Pending')
            .sort((a, b) =>
                `${a.tanggal_pinjam}T${a.jam_mulai}`.localeCompare(
                    `${b.tanggal_pinjam}T${b.jam_mulai}`
                )
            )
            .map(enrich);

        const activeLoans = requests
            .filter((r) => r.status_request === 'Approved')
            .sort((a, b) =>
                `${a.tanggal_pinjam}T${a.jam_selesai}`.localeCompare(
                    `${b.tanggal_pinjam}T${b.jam_selesai}`
                )
            )
            .map(enrich);

        // 2. Camera Luminance Histogram (Senin - Minggu pekan berjalan)
        const currentDay = now.getDay();
        const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
        const monday = new Date(now);
        monday.setDate(now.getDate() + diffToMonday);

        const histogramWeek: HistogramDayPoint[] = Array.from({ length: 7 }, (_, i) => {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            const dStr = formatLocalDate(d);
            const dayIndex = d.getDay();

            const count = requests.filter(
                (r) =>
                    r.tanggal_pinjam === dStr &&
                    (r.status_request === 'Approved' ||
                        r.status_request === 'Returned' ||
                        r.status_request === 'Pending')
            ).length;

            return {
                dayShort: DAY_SHORT_ID[dayIndex],
                dayFull: DAY_FULL_ID[dayIndex],
                dateStr: dStr,
                count,
                isToday: dStr === todayStr,
            };
        });

        // 3. Gear Utilization Radar (5 Sumbu Kategori)
        const unitCounter = new Map<RadarCategoryPoint['category'], number>();
        const loanCounter = new Map<RadarCategoryPoint['category'], number>();
        RADAR_CATEGORIES.forEach((cat) => {
            unitCounter.set(cat, 0);
            loanCounter.set(cat, 0);
        });

        cameras.forEach((cam) => {
            const cat = classifyGearCategory(cam.tipe, cam.nama_barang);
            unitCounter.set(cat, (unitCounter.get(cat) ?? 0) + 1);
        });

        requests.forEach((req) => {
            if (req.status_request === 'Rejected') return;
            const cam = cameraMap.get(req.camera_id);
            if (!cam) return;
            const cat = classifyGearCategory(cam.tipe, cam.nama_barang);
            loanCounter.set(cat, (loanCounter.get(cat) ?? 0) + 1);
        });

        const maxLoan = Math.max(...Array.from(loanCounter.values()), 0);
        const maxUnit = Math.max(...Array.from(unitCounter.values()), 1);

        const radarCategories: RadarCategoryPoint[] = RADAR_CATEGORIES.map((category) => {
            const loanCount = loanCounter.get(category) ?? 0;
            const unitCount = unitCounter.get(category) ?? 0;
            const score =
                maxLoan > 0
                    ? Math.round((loanCount / maxLoan) * 100)
                    : Math.round((unitCount / maxUnit) * 100);

            return {
                category,
                loanCount,
                unitCount,
                score,
            };
        });

        // 4. Monitor Perawatan & Live Activity Timeline
        const maintenanceUnits = cameras.filter((c) => c.status === 'Maintenance');

        const activityLogs: ActivityLogItem[] = requests.slice(0, 4).map((r) => {
            const prof = profileMap.get(r.user_id);
            const cam = cameraMap.get(r.camera_id);
            const actorName = prof?.nama_lengkap || 'Siswa Studio';
            const actorClass = prof?.kelas ? `(${prof.kelas})` : '';
            const cameraName = cam?.nama_barang || 'Perangkat Studio';
            const cameraCode = cam?.kode_inventaris || 'UNIT';

            const descriptionMap: Record<BorrowRequestRow['status_request'], string> = {
                Pending: 'mengajukan pinjam',
                Approved: 'meminjam unit',
                Returned: 'mengembalikan',
                Rejected: 'ditolak pengajuannya untuk',
            };

            return {
                id: r.id,
                timeLabel: formatClockHHMM(r.tanggal_dikembalikan || r.created_at),
                actorName,
                actorClass,
                cameraName,
                cameraCode,
                status: r.status_request,
                description: descriptionMap[r.status_request],
                adminNote: r.status_request === 'Rejected' ? r.catatan_admin : null,
            };
        });

        return {
            pendingQueue,
            activeLoans,
            histogramWeek,
            radarCategories,
            maintenanceUnits,
            activityLogs,
        };
    }, [cameras, profiles, requests, nowTimestamp]);

    return {
        isLoading,
        processingId,
        notifyingId,
        notifiedIds,
        ...derived,
        handleApproveRequest,
        handleRejectRequest,
        handleReturnRequest,
        handleSendOverdueNotif,
    };
}
