import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import {
    DEFAULT_STUDIO_HOURS,
    parseTimeToMinutes,
    type LiteCamera,
    type LiteStudent,
    type StudioHoursConfig,
} from './adminBookingTypes';

const CACHE_TTL_MS = 60_000;

let cachedStudents: LiteStudent[] | null = null;
let cachedCameras: LiteCamera[] | null = null;
let cachedStudioHours: StudioHoursConfig | null = null;
let lastFetchedAt = 0;

export function updateCachedCameraStock(cameraId: string, nextStock: number): void {
    if (!cachedCameras) return;
    cachedCameras = cachedCameras.map((cam) =>
        cam.id === cameraId
            ? {
                  ...cam,
                  stok: nextStock,
                  status: nextStock === 0 ? 'Dipinjam' : 'Tersedia',
              }
            : cam
    );
}

export function useAdminBookingMasterData(isOpen: boolean) {
    const [students, setStudents] = useState<LiteStudent[]>(() => cachedStudents ?? []);
    const [cameras, setCameras] = useState<LiteCamera[]>(() => cachedCameras ?? []);
    const [studioHours, setStudioHours] = useState<StudioHoursConfig>(
        () => cachedStudioHours ?? DEFAULT_STUDIO_HOURS
    );
    const [isLoadingData, setIsLoadingData] = useState(false);

    const [studentQuery, setStudentQuery] = useState('');
    const [cameraQuery, setCameraQuery] = useState('');

    useEffect(() => {
        if (!isOpen) return;

        setStudentQuery('');
        setCameraQuery('');

        const hasFreshCache =
            Boolean(cachedStudents && cachedCameras && cachedStudioHours) &&
            Date.now() - lastFetchedAt < CACHE_TTL_MS;

        if (hasFreshCache) {
            setStudents(cachedStudents!);
            setCameras(cachedCameras!);
            setStudioHours(cachedStudioHours!);
            return;
        }

        let active = true;
        const loadMasterData = async () => {
            if (!cachedStudents || !cachedCameras) {
                setIsLoadingData(true);
            }
            try {
                const [studentsRes, camerasRes, settingsRes] = await Promise.all([
                    supabase
                        .from('profiles')
                        .select('id, nama_lengkap, nis, kelas')
                        .eq('role', 'siswa')
                        .order('nama_lengkap', { ascending: true }),
                    supabase
                        .from('cameras')
                        .select('id, nama_barang, kode_inventaris, tipe, stok, status')
                        .order('nama_barang', { ascending: true }),
                    supabase
                        .from('studio_settings')
                        .select('jam_buka, jam_tutup, istirahat_mulai, istirahat_selesai')
                        .order('id', { ascending: true })
                        .limit(1)
                        .maybeSingle(),
                ]);

                if (!active) return;

                if (studentsRes.data) {
                    cachedStudents = studentsRes.data as LiteStudent[];
                    setStudents(cachedStudents);
                }
                if (camerasRes.data) {
                    cachedCameras = camerasRes.data as LiteCamera[];
                    setCameras(cachedCameras);
                }
                if (settingsRes.data) {
                    const s = settingsRes.data as Partial<StudioHoursConfig>;
                    const rawClose = String(s.jam_tutup || '15:00').slice(0, 5);
                    const cappedClose =
                        parseTimeToMinutes(rawClose) > 15 * 60 ? '15:00' : rawClose;

                    cachedStudioHours = {
                        jam_buka: String(s.jam_buka || '07:00').slice(0, 5),
                        jam_tutup: cappedClose,
                        istirahat_mulai: String(s.istirahat_mulai || '12:00').slice(0, 5),
                        istirahat_selesai: String(s.istirahat_selesai || '13:00').slice(0, 5),
                    };
                    setStudioHours(cachedStudioHours);
                }

                lastFetchedAt = Date.now();
            } finally {
                if (active) setIsLoadingData(false);
            }
        };

        void loadMasterData();
        return () => {
            active = false;
        };
    }, [isOpen]);

    // Batasi 18 item awal saat kosong agar DOM ringan; saat dicari tampilkan hingga 40
    const filteredStudents = useMemo(() => {
        const q = studentQuery.trim().toLowerCase();
        if (!q) return students.slice(0, 18);
        return students
            .filter((s) => {
                const nama = (s.nama_lengkap || '').toLowerCase();
                const nis = (s.nis || '').toLowerCase();
                const kelas = (s.kelas || '').toLowerCase();
                return nama.includes(q) || nis.includes(q) || kelas.includes(q);
            })
            .slice(0, 40);
    }, [students, studentQuery]);

    const availableCameras = useMemo(() => {
        const q = cameraQuery.trim().toLowerCase();
        return cameras.filter((cam) => {
            const isReady = cam.stok > 0 && cam.status !== 'Maintenance';
            if (!isReady) return false;
            if (!q) return true;
            return (
                cam.nama_barang.toLowerCase().includes(q) ||
                cam.kode_inventaris.toLowerCase().includes(q) ||
                (cam.tipe || '').toLowerCase().includes(q)
            );
        });
    }, [cameras, cameraQuery]);

    const syncLocalCameraStock = useCallback((cameraId: string, nextStock: number) => {
        updateCachedCameraStock(cameraId, nextStock);
        setCameras((prev) =>
            prev.map((c) =>
                c.id === cameraId
                    ? {
                          ...c,
                          stok: nextStock,
                          status: nextStock === 0 ? 'Dipinjam' : 'Tersedia',
                      }
                    : c
            )
        );
    }, []);

    return {
        studioHours,
        isLoadingData,
        studentQuery,
        setStudentQuery,
        filteredStudents,
        totalStudentsCount: students.length,
        cameraQuery,
        setCameraQuery,
        availableCameras,
        syncLocalCameraStock,
    };
}
