import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CustomSwal, Toast } from '../../lib/CustomSwal';
import { supabase } from '../../lib/supabase';
import type {
    BorrowRequestItem,
    CameraItem,
    FeedbackItem,
    ProfileItem,
} from '../../types/database';
import {
    buildMemberDirectory,
    type MemberDirectoryStats,
    type MemberFeedbackEntry,
    type MemberGradeFilter,
    type MemberStatusFilter,
    type MemberViewMode,
} from './crew.helpers';

type ProfileWithClearance = ProfileItem & {
    is_hold?: boolean | null;
    admin_note?: string | null;
};

export function useAdminCrew() {
    const [profiles, setProfiles] = useState<ProfileWithClearance[]>([]);
    const [requests, setRequests] = useState<BorrowRequestItem[]>([]);
    const [rawFeedbacks, setRawFeedbacks] = useState<FeedbackItem[]>([]);
    const [cameraMap, setCameraMap] = useState(
        () => new Map<string, CameraItem>()
    );
    const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const [viewMode, setViewMode] = useState<MemberViewMode>('directory');
    const [gradeFilter, setGradeFilter] = useState<MemberGradeFilter>('Semua');
    const [statusFilter, setStatusFilter] =
        useState<MemberStatusFilter>('Semua');
    const [searchQuery, setSearchQuery] = useState('');

    const lastLocalMutationRef = useRef<number>(0);
    const profilesRef = useRef<ProfileWithClearance[]>(profiles);
    profilesRef.current = profiles;

    const fetchMemberData = useCallback(async () => {
        try {
            const [profRes, reqRes, camRes, fbRes, sessionRes] =
                await Promise.all([
                    supabase.from('profiles').select('*'),
                    supabase
                        .from('borrow_requests')
                        .select('*')
                        .order('created_at', { ascending: false }),
                    supabase.from('cameras').select('*'),
                    supabase
                        .from('feedbacks')
                        .select('*')
                        .order('created_at', { ascending: false }),
                    supabase.auth.getSession(),
                ]);

            if (Array.isArray(profRes.data)) {
                setProfiles(profRes.data as ProfileWithClearance[]);
            }
            if (Array.isArray(reqRes.data)) {
                setRequests(reqRes.data);
            }
            if (Array.isArray(fbRes.data)) {
                setRawFeedbacks(fbRes.data);
            }
            if (Array.isArray(camRes.data)) {
                const nextCamMap = new Map<string, CameraItem>();
                for (const c of camRes.data) {
                    if (c?.id) nextCamMap.set(c.id, c);
                }
                setCameraMap(nextCamMap);
            }

            const uid = sessionRes.data?.session?.user?.id ?? null;
            setCurrentAdminId(uid);
        } finally {
            setLoading(false);
        }
    }, []);

    const syncTimerRef = useRef<number | null>(null);

    useEffect(() => {
        let isMounted = true;
        let activeChannel: ReturnType<typeof supabase.channel> | null = null;
        let reconnectTimer: number | null = null;

        void fetchMemberData();

        const scheduleSync = () => {
            if (Date.now() - lastLocalMutationRef.current < 1500) {
                return;
            }
            if (syncTimerRef.current) {
                window.clearTimeout(syncTimerRef.current);
            }
            syncTimerRef.current = window.setTimeout(() => {
                if (isMounted) void fetchMemberData();
            }, 180);
        };

        const subscribeRealtime = () => {
            if (!isMounted) return;
            if (activeChannel) {
                void supabase.removeChannel(activeChannel);
                activeChannel = null;
            }

            const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            activeChannel = supabase
                .channel(`admin-member-realtime-${suffix}`)
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'profiles' },
                    scheduleSync
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'borrow_requests' },
                    scheduleSync
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'feedbacks' },
                    scheduleSync
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'cameras' },
                    scheduleSync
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
                            void fetchMemberData();
                        }, 2000);
                    }
                });
        };

        subscribeRealtime();

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible' && isMounted) {
                void fetchMemberData();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            isMounted = false;
            if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
            if (reconnectTimer) window.clearTimeout(reconnectTimer);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            if (activeChannel) {
                void supabase.removeChannel(activeChannel);
            }
        };
    }, [fetchMemberData]);

    const { members, feedbackList } = useMemo(
        () =>
            buildMemberDirectory(
                profiles,
                requests,
                rawFeedbacks,
                cameraMap,
                currentAdminId
            ),
        [profiles, requests, rawFeedbacks, cameraMap, currentAdminId]
    );

    const stats = useMemo<MemberDirectoryStats>(() => {
        let clearedCount = 0;
        let activeGearCount = 0;
        let holdCount = 0;
        let disciplineSum = 0;

        for (const m of members) {
            if (m.clearanceStatus === 'Lolos') clearedCount++;
            else if (m.clearanceStatus === 'Bawa Gear') activeGearCount++;
            else holdCount++;
            disciplineSum += m.disciplineScore;
        }

        const avgDiscipline =
            members.length > 0
                ? Math.round(disciplineSum / members.length)
                : 100;

        return {
            totalStudents: members.length,
            clearedCount,
            activeGearCount,
            holdCount,
            feedbackCount: feedbackList.length,
            avgDiscipline,
        };
    }, [members, feedbackList.length]);

    const filteredMembers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return members.filter((member) => {
            if (
                gradeFilter !== 'Semua' &&
                member.gradeGroup !== gradeFilter
            ) {
                return false;
            }
            if (
                statusFilter !== 'Semua' &&
                member.clearanceStatus !== statusFilter
            ) {
                return false;
            }
            if (!q) return true;

            return (
                member.fullName.toLowerCase().includes(q) ||
                member.nis.toLowerCase().includes(q) ||
                member.kelas.toLowerCase().includes(q) ||
                member.activeGears.some(
                    (g) =>
                        g.gearCode.toLowerCase().includes(q) ||
                        g.gearName.toLowerCase().includes(q)
                )
            );
        });
    }, [members, gradeFilter, statusFilter, searchQuery]);

    const filteredFeedbacks = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return feedbackList;
        return feedbackList.filter(
            (fb) =>
                fb.senderName.toLowerCase().includes(q) ||
                fb.senderClass.toLowerCase().includes(q) ||
                fb.senderNis.toLowerCase().includes(q) ||
                fb.message.toLowerCase().includes(q)
        );
    }, [feedbackList, searchQuery]);

    const toggleManualHold = useCallback(async (userId: string) => {
        const target = profilesRef.current.find((p) => p.id === userId);
        if (!target) return;

        const prevHold = Boolean(target.is_hold);
        const nextHold = !prevHold;

        lastLocalMutationRef.current = Date.now();
        setProfiles((prev) =>
            prev.map((p) =>
                p.id === userId ? { ...p, is_hold: nextHold } : p
            )
        );

        const { error } = await supabase
            .from('profiles')
            .update({ is_hold: nextHold })
            .eq('id', userId);

        if (error) {
            setProfiles((prev) =>
                prev.map((p) =>
                    p.id === userId ? { ...p, is_hold: prevHold } : p
                )
            );
            void CustomSwal.fire({
                icon: 'error',
                title: 'Gagal Mengubah Status Hold',
                text: error.message,
            });
            return;
        }

        void Toast.fire({
            icon: nextHold ? 'warning' : 'success',
            title: nextHold
                ? `${target.nama_lengkap || 'Siswa'} di-Set Hold`
                : `Hold ${target.nama_lengkap || 'Siswa'} dilepas`,
        });
    }, []);

    const saveMemberClearance = useCallback(
        async (userId: string, isHold: boolean, note: string) => {
            const target = profilesRef.current.find((p) => p.id === userId);
            const prevHold = Boolean(target?.is_hold);
            const prevNote = target?.admin_note ?? '';
            const cleanNote = note.trim();

            lastLocalMutationRef.current = Date.now();
            setProfiles((prev) =>
                prev.map((p) =>
                    p.id === userId
                        ? { ...p, is_hold: isHold, admin_note: cleanNote }
                        : p
                )
            );

            const { error } = await supabase
                .from('profiles')
                .update({ is_hold: isHold, admin_note: cleanNote })
                .eq('id', userId);

            if (error) {
                setProfiles((prev) =>
                    prev.map((p) =>
                        p.id === userId
                            ? { ...p, is_hold: prevHold, admin_note: prevNote }
                            : p
                    )
                );
                void CustomSwal.fire({
                    icon: 'error',
                    title: 'Gagal Menyimpan Kelayakan',
                    text: error.message,
                });
                return;
            }

            void Toast.fire({
                icon: 'success',
                title: 'Pengaturan kelayakan tersimpan',
            });
        },
        []
    );

    const deleteFeedback = useCallback(async (feedback: MemberFeedbackEntry) => {
        const confirm = await CustomSwal.fire({
            icon: 'warning',
            title: 'Hapus Masukan?',
            text: `Aspirasi dari ${feedback.senderName} (${feedback.senderClass}) akan dihapus permanen dari kotak masukan.`,
            showCancelButton: true,
            confirmButtonText: 'Ya, Hapus',
            cancelButtonText: 'Batal',
        });

        if (!confirm.isConfirmed) return;

        lastLocalMutationRef.current = Date.now();
        try {
            const { error } = await supabase
                .from('feedbacks')
                .delete()
                .eq('id', feedback.id);

            if (error) throw error;

            setRawFeedbacks((prev) =>
                prev.filter((item) => item.id !== feedback.id)
            );

            Toast.fire({
                icon: 'success',
                title: 'Masukan berhasil dihapus',
            });
        } catch (err: unknown) {
            const msg =
                err instanceof Error
                    ? err.message
                    : 'Terjadi kesalahan saat menghapus masukan.';
            CustomSwal.fire({
                icon: 'error',
                title: 'Gagal Menghapus',
                text: msg,
            });
        }
    }, []);

    return {
        members: filteredMembers,
        feedbacks: filteredFeedbacks,
        stats,
        loading,
        viewMode,
        setViewMode,
        gradeFilter,
        setGradeFilter,
        statusFilter,
        setStatusFilter,
        searchQuery,
        setSearchQuery,
        toggleManualHold,
        saveMemberClearance,
        deleteFeedback,
    };
}
