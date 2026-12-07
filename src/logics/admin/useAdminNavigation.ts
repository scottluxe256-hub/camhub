import { useState, useEffect, useCallback, useMemo } from 'react';
import { LayoutGrid, Camera, History, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export type AdminTabId = 'command' | 'catalog' | 'history' | 'students';

export const ADMIN_NAV_ITEMS = [
    { name: 'Utama', id: 'command' as const, icon: LayoutGrid },
    { name: 'Katalog', id: 'catalog' as const, icon: Camera },
    { name: 'Riwayat', id: 'history' as const, icon: History },
    { name: 'Siswa', id: 'students' as const, icon: Users },
];

export interface StudioScheduleData {
    id?: number;
    jam_buka: string;
    jam_tutup: string;
    istirahat_mulai: string;
    istirahat_selesai: string;
    tutup_sementara_tanggal: string | null;
    alasan_tutup: string | null;
}

export type StudioScheduleConfig = StudioScheduleData;

export interface StudioLiveTelemetry {
    status: 'buka' | 'istirahat' | 'tutup';
    label: 'Buka' | 'Istirahat' | 'Tutup';
    clockText: string;
    isTempClosedToday: boolean;
    tempCloseReason: string;
    todayDateStr: string;
}

function getLocalTodayStr(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function useAdminNavigation(initialTab: AdminTabId = 'command') {
    const [activeTab, setActiveTab] = useState<AdminTabId>(initialTab);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

    return {
        navItems: ADMIN_NAV_ITEMS,
        activeTab,
        setActiveTab,
        isProfileModalOpen,
        setIsProfileModalOpen,
    };
}

export function useStudioSchedule() {
    const [schedule, setSchedule] = useState<StudioScheduleData>({
        jam_buka: '07:00',
        jam_tutup: '15:00',
        istirahat_mulai: '12:00',
        istirahat_selesai: '13:00',
        tutup_sementara_tanggal: null,
        alasan_tutup: null,
    });
    const [nowMs, setNowMs] = useState<number>(() => Date.now());
    const [isSaving, setIsSaving] = useState(false);

    const fetchSchedule = useCallback(async () => {
        const { data } = await supabase
            .from('studio_settings')
            .select('*')
            .order('id', { ascending: true })
            .limit(1)
            .maybeSingle();

        if (data) {
            const row = data as Record<string, unknown>;
            setSchedule({
                id: row.id !== undefined && row.id !== null ? Number(row.id) : undefined,
                jam_buka: String(row.jam_buka || '07:00').slice(0, 5),
                jam_tutup: String(row.jam_tutup || '15:00').slice(0, 5),
                istirahat_mulai: String(row.istirahat_mulai || '12:00').slice(0, 5),
                istirahat_selesai: String(row.istirahat_selesai || '13:00').slice(0, 5),
                tutup_sementara_tanggal: (row.tutup_sementara_tanggal as string | null) ?? null,
                alasan_tutup: (row.alasan_tutup as string | null) ?? null,
            });
        }
    }, []);

    // Jam digital berdetak per 1 detik
    useEffect(() => {
        const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    // Supabase Realtime Subscription (.subscribe) pada tabel studio_settings
    useEffect(() => {
        let isMounted = true;
        let activeChannel: ReturnType<typeof supabase.channel> | null = null;
        let reconnectTimer: number | null = null;

        void fetchSchedule();

        const subscribeRealtime = () => {
            if (!isMounted) return;
            if (activeChannel) {
                void supabase.removeChannel(activeChannel);
                activeChannel = null;
            }

            const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            activeChannel = supabase
                .channel(`studio_schedule_rt_${suffix}`)
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'studio_settings' },
                    () => {
                        if (isMounted) void fetchSchedule();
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
                            void fetchSchedule();
                        }, 1800);
                    }
                });
        };

        subscribeRealtime();

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible' && isMounted) {
                void fetchSchedule();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            isMounted = false;
            if (reconnectTimer) window.clearTimeout(reconnectTimer);
            if (activeChannel) void supabase.removeChannel(activeChannel);
        };
    }, [fetchSchedule]);

    const saveSchedule = useCallback(
        async (next: {
            jam_buka: string;
            jam_tutup: string;
            istirahat_mulai: string;
            istirahat_selesai: string;
            isTempClosedToday: boolean;
            alasan_tutup: string;
        }) => {
            setIsSaving(true);
            const todayStr = getLocalTodayStr(new Date());
            const payload = {
                jam_buka: next.jam_buka,
                jam_tutup: next.jam_tutup,
                istirahat_mulai: next.istirahat_mulai,
                istirahat_selesai: next.istirahat_selesai,
                tutup_sementara_tanggal: next.isTempClosedToday ? todayStr : null,
                alasan_tutup: next.isTempClosedToday
                    ? next.alasan_tutup.trim() || 'Loket ditutup sementara'
                    : null,
            };

            try {
                if (schedule.id !== undefined && schedule.id !== null) {
                    await supabase
                        .from('studio_settings')
                        .update(payload as never)
                        .eq('id', Number(schedule.id));
                } else {
                    await supabase.from('studio_settings').insert(payload as never);
                }
                await fetchSchedule();
            } finally {
                setIsSaving(false);
            }
        },
        [fetchSchedule, schedule.id]
    );

    const telemetry: StudioLiveTelemetry = useMemo(() => {
        const now = new Date(nowMs);
        const todayStr = getLocalTodayStr(now);
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const ss = String(now.getSeconds()).padStart(2, '0');
        const currentHHMM = `${hh}:${mm}`;
        const clockText = `${hh}:${mm}:${ss}`;

        const isTempClosedToday = schedule.tutup_sementara_tanggal === todayStr;

        if (
            isTempClosedToday ||
            currentHHMM < schedule.jam_buka ||
            currentHHMM >= schedule.jam_tutup
        ) {
            return {
                status: 'tutup',
                label: 'Tutup',
                clockText,
                isTempClosedToday,
                tempCloseReason: schedule.alasan_tutup || '',
                todayDateStr: todayStr,
            };
        }

        if (currentHHMM >= schedule.istirahat_mulai && currentHHMM < schedule.istirahat_selesai) {
            return {
                status: 'istirahat',
                label: 'Istirahat',
                clockText,
                isTempClosedToday: false,
                tempCloseReason: '',
                todayDateStr: todayStr,
            };
        }

        return {
            status: 'buka',
            label: 'Buka',
            clockText,
            isTempClosedToday: false,
            tempCloseReason: '',
            todayDateStr: todayStr,
        };
    }, [nowMs, schedule]);

    return {
        schedule,
        telemetry,
        isSaving,
        saveSchedule,
    };
}
