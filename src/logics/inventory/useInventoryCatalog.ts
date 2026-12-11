import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { CustomSwal, Toast } from '../../lib/CustomSwal';
import { uploadToCloudinary } from '../../utils/cloudinary';
import {
    type CameraRow,
    type CameraStatus,
    type InventoryCategoryFilter,
    generateNextInventoryCode,
    matchesInventoryCategory,
} from './inventory.config';

export interface CameraFormValues {
    nama_barang: string;
    tipe: string;
    kode_inventaris: string;
    kondisi: string;
    status: CameraStatus;
    stok: number;
    isi_paket: string[];
    image_url: string | null;
    image_public_id: string | null;
}

export interface ModalAnchorOffset {
    dx: number;
    dy: number;
}

export function useInventoryCatalog() {
    const [cameras, setCameras] = useState<CameraRow[]>([]);
    const [activeLoanCameraIds, setActiveLoanCameraIds] = useState<Set<string>>(
        new Set()
    );
    const [isLoading, setIsLoading] = useState(true);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] =
        useState<InventoryCategoryFilter>('Semua Alat');
    const [selectedStatus, setSelectedStatus] = useState<'Semua' | CameraStatus>(
        'Semua'
    );

    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [editingCamera, setEditingCamera] = useState<CameraRow | null>(null);
    const [statusModalCamera, setStatusModalCamera] =
        useState<CameraRow | null>(null);
    const [modalOrigin, setModalOrigin] = useState<ModalAnchorOffset>({
        dx: 0,
        dy: -160,
    });
    const [isSaving, setIsSaving] = useState(false);
    const [togglingId, setTogglingId] = useState<string | null>(null);

    const lastLocalMutationRef = useRef<number>(0);

    // Tutup otomatis semua pop-up saat AdminPinGate mengunci layar / tab ditinggalkan
    useEffect(() => {
        const forceCloseAllModals = () => {
            setIsFormModalOpen(false);
            setEditingCamera(null);
            setStatusModalCamera(null);
        };

        const handleVisibility = () => {
            if (document.visibilityState === 'hidden') {
                forceCloseAllModals();
            }
        };

        window.addEventListener('camhub:admin-locked', forceCloseAllModals);
        window.addEventListener('camhub:lock-admin', forceCloseAllModals);
        window.addEventListener('pagehide', forceCloseAllModals);
        document.addEventListener('visibilitychange', handleVisibility);

        return () => {
            window.removeEventListener('camhub:admin-locked', forceCloseAllModals);
            window.removeEventListener('camhub:lock-admin', forceCloseAllModals);
            window.removeEventListener('pagehide', forceCloseAllModals);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, []);

    const fetchInventoryData = useCallback(async () => {
        try {
            const [camerasRes, activeReqRes] = await Promise.all([
                supabase
                    .from('cameras')
                    .select('*')
                    .order('created_at', { ascending: true }),
                supabase
                    .from('borrow_requests')
                    .select('camera_id')
                    .in('status_request', ['Pending', 'Approved']),
            ]);

            if (camerasRes.error) throw camerasRes.error;
            if (camerasRes.data) {
                setCameras(camerasRes.data);
            }

            if (!activeReqRes.error && activeReqRes.data) {
                setActiveLoanCameraIds(
                    new Set(
                        activeReqRes.data
                            .map((r) => r.camera_id)
                            .filter((id): id is string => Boolean(id))
                    )
                );
            }
        } catch (err) {
            console.error('Gagal memuat katalog admin:', err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const syncTimerRef = useRef<number | null>(null);

    useEffect(() => {
        let isMounted = true;
        let activeChannel: ReturnType<typeof supabase.channel> | null = null;
        let reconnectTimer: number | null = null;

        void fetchInventoryData();

        const scheduleSync = () => {
            if (Date.now() - lastLocalMutationRef.current < 1500) {
                return;
            }
            if (syncTimerRef.current) {
                window.clearTimeout(syncTimerRef.current);
            }
            syncTimerRef.current = window.setTimeout(() => {
                if (isMounted) void fetchInventoryData();
            }, 250);
        };

        const subscribeRealtime = () => {
            if (!isMounted) return;
            if (activeChannel) {
                void supabase.removeChannel(activeChannel);
                activeChannel = null;
            }

            const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            activeChannel = supabase
                .channel(`admin_inventory_live_${suffix}`)
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'cameras' },
                    scheduleSync
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'borrow_requests' },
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
                            void fetchInventoryData();
                        }, 2000);
                    }
                });
        };

        subscribeRealtime();

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible' && isMounted) {
                void fetchInventoryData();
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
    }, [fetchInventoryData]);

    const summary = useMemo(() => {
        let totalUnits = 0;
        let readyCount = 0;
        let borrowedCount = 0;
        let maintenanceCount = 0;

        for (const cam of cameras) {
            const unitCount = Math.max(1, cam.stok ?? 1);
            totalUnits += unitCount;
            if (cam.status === 'Tersedia') readyCount += 1;
            else if (cam.status === 'Dipinjam') borrowedCount += 1;
            else if (cam.status === 'Maintenance') maintenanceCount += 1;
        }

        return {
            totalItems: cameras.length,
            totalUnits,
            readyCount,
            borrowedCount,
            maintenanceCount,
        };
    }, [cameras]);

    const filteredCameras = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();

        return cameras.filter((cam) => {
            if (!matchesInventoryCategory(cam, selectedCategory)) return false;
            if (selectedStatus !== 'Semua' && cam.status !== selectedStatus) {
                return false;
            }
            if (!q) return true;

            const matchName = cam.nama_barang.toLowerCase().includes(q);
            const matchCode = cam.kode_inventaris.toLowerCase().includes(q);
            const matchType = (cam.tipe || '').toLowerCase().includes(q);
            const matchBundle = (cam.isi_paket || []).some((pkg) =>
                pkg.toLowerCase().includes(q)
            );

            return matchName || matchCode || matchType || matchBundle;
        });
    }, [cameras, searchQuery, selectedCategory, selectedStatus]);

    const captureOriginFromTrigger = (triggerEl?: HTMLElement | null) => {
        if (typeof window === 'undefined' || !triggerEl) {
            setModalOrigin({ dx: 0, dy: -160 });
            return;
        }
        const rect = triggerEl.getBoundingClientRect();
        const originX = rect.left + rect.width / 2;
        const originY = rect.top + rect.height / 2;
        setModalOrigin({
            dx: Math.round(originX - window.innerWidth / 2),
            dy: Math.round(originY - window.innerHeight / 2),
        });
    };

    const openCreateModal = useCallback(
        (triggerEl?: HTMLElement | null) => {
            captureOriginFromTrigger(triggerEl);
            setEditingCamera(null);
            setIsFormModalOpen(true);
        },
        []
    );

    const openEditModal = useCallback(
        (camera: CameraRow, triggerEl?: HTMLElement | null) => {
            captureOriginFromTrigger(triggerEl);
            setEditingCamera(camera);
            setIsFormModalOpen(true);
        },
        []
    );

    const closeFormModal = useCallback(() => {
        if (isSaving) return;
        setIsFormModalOpen(false);
        setEditingCamera(null);
    }, [isSaving]);

    const openStatusModal = useCallback(
        (camera: CameraRow, triggerEl?: HTMLElement | null) => {
            if (camera.status === 'Dipinjam') {
                Toast.fire({
                    icon: 'warning',
                    title: 'Unit sedang dipinjam siswa, tidak bisa diubah statusnya',
                });
                return;
            }
            captureOriginFromTrigger(triggerEl);
            setStatusModalCamera(camera);
        },
        []
    );

    const closeStatusModal = useCallback(() => {
        if (togglingId) return;
        setStatusModalCamera(null);
    }, [togglingId]);

    const suggestCode = useCallback(
        (tipe: string) => {
            const codes = cameras
                .filter((c) => c.id !== editingCamera?.id)
                .map((c) => c.kode_inventaris);
            return generateNextInventoryCode(tipe, codes);
        },
        [cameras, editingCamera]
    );

    const saveCamera = useCallback(
        async (values: CameraFormValues, pendingFile: File | null) => {
            const cleanName = values.nama_barang.trim();
            const cleanCode = values.kode_inventaris.trim().toUpperCase();
            const cleanType = values.tipe.trim() || 'Kamera Mirrorless';
            const cleanCondition =
                values.kondisi.trim() || 'Baik & Siap Pakai';
            const cleanStock = Math.max(1, Math.floor(values.stok || 1));
            const cleanBundle = values.isi_paket
                .map((item) => item.trim())
                .filter(Boolean);

            if (!cleanName || !cleanCode) {
                Toast.fire({
                    icon: 'warning',
                    title: 'Nama perangkat dan kode inventaris wajib diisi',
                });
                return false;
            }

            const duplicate = cameras.find(
                (c) =>
                    c.id !== editingCamera?.id &&
                    c.kode_inventaris.trim().toUpperCase() === cleanCode
            );
            if (duplicate) {
                Toast.fire({
                    icon: 'error',
                    title: `Kode ${cleanCode} sudah dipakai oleh ${duplicate.nama_barang}`,
                });
                return false;
            }

            setIsSaving(true);
            try {
                let finalImageUrl = values.image_url;
                let finalPublicId = values.image_public_id;

                if (pendingFile) {
                    const uploaded = await uploadToCloudinary(
                        pendingFile,
                        'product'
                    );
                    finalImageUrl = uploaded.imageUrl;
                    finalPublicId = uploaded.publicId;
                }

                const payload = {
                    nama_barang: cleanName,
                    tipe: cleanType,
                    kode_inventaris: cleanCode,
                    kondisi: cleanCondition,
                    status: values.status,
                    stok: cleanStock,
                    isi_paket: cleanBundle.length > 0 ? cleanBundle : null,
                    image_url: finalImageUrl || null,
                    image_public_id: finalPublicId || null,
                };

                lastLocalMutationRef.current = Date.now();

                if (editingCamera) {
                    const { error } = await supabase
                        .from('cameras')
                        .update(payload)
                        .eq('id', editingCamera.id);

                    if (error) throw error;

                    Toast.fire({
                        icon: 'success',
                        title: `${cleanName} berhasil diperbarui`,
                    });
                } else {
                    const { error } = await supabase
                        .from('cameras')
                        .insert(payload);

                    if (error) throw error;

                    Toast.fire({
                        icon: 'success',
                        title: `${cleanName} ditambahkan ke katalog`,
                    });
                }

                await fetchInventoryData();
                setIsFormModalOpen(false);
                setEditingCamera(null);
                return true;
            } catch (err: unknown) {
                const msg =
                    err instanceof Error
                        ? err.message
                        : 'Gagal menyimpan data inventaris.';
                CustomSwal.fire({
                    icon: 'error',
                    title: 'Gagal Menyimpan',
                    text: msg,
                });
                return false;
            } finally {
                setIsSaving(false);
            }
        },
        [cameras, editingCamera, fetchInventoryData]
    );

    const confirmStatusAndCondition = useCallback(
        async (
            camera: CameraRow,
            nextStatus: CameraStatus,
            nextCondition: string
        ): Promise<boolean> => {
            if (camera.status === 'Dipinjam') {
                Toast.fire({
                    icon: 'warning',
                    title: 'Unit sedang dipinjam siswa, tidak bisa diubah ke servis',
                });
                return false;
            }

            const cleanCondition =
                nextCondition.trim() ||
                (nextStatus === 'Maintenance'
                    ? 'Dalam pengecekan & servis'
                    : 'Mulus & Siap Pakai');

            const prevStatus = camera.status;
            const prevCondition = camera.kondisi;

            lastLocalMutationRef.current = Date.now();
            setTogglingId(camera.id);
            setCameras((prev) =>
                prev.map((item) =>
                    item.id === camera.id
                        ? {
                              ...item,
                              status: nextStatus,
                              kondisi: cleanCondition,
                          }
                        : item
                )
            );

            try {
                const { error } = await supabase
                    .from('cameras')
                    .update({
                        status: nextStatus,
                        kondisi: cleanCondition,
                    })
                    .eq('id', camera.id);

                if (error) throw error;

                setStatusModalCamera(null);
                Toast.fire({
                    icon: 'success',
                    title:
                        nextStatus === 'Maintenance'
                            ? `${camera.kode_inventaris} ditandai Servis`
                            : `${camera.kode_inventaris} kembali Tersedia`,
                });
                return true;
            } catch (err) {
                setCameras((prev) =>
                    prev.map((item) =>
                        item.id === camera.id
                            ? {
                                  ...item,
                                  status: prevStatus,
                                  kondisi: prevCondition,
                              }
                            : item
                    )
                );
                console.error('Gagal ubah status unit:', err);
                Toast.fire({
                    icon: 'error',
                    title: 'Gagal mengubah status & kondisi alat',
                });
                return false;
            } finally {
                setTogglingId(null);
            }
        },
        []
    );

    const toggleMaintenanceStatus = useCallback(
        async (camera: CameraRow) => {
            const nextStatus: CameraStatus =
                camera.status === 'Maintenance' ? 'Tersedia' : 'Maintenance';
            const fallbackCondition =
                nextStatus === 'Maintenance'
                    ? 'Dalam pengecekan & servis'
                    : 'Mulus & Siap Pakai';
            await confirmStatusAndCondition(
                camera,
                nextStatus,
                fallbackCondition
            );
        },
        [confirmStatusAndCondition]
    );

    const deleteCamera = useCallback(
        async (camera: CameraRow) => {
            if (
                camera.status === 'Dipinjam' ||
                activeLoanCameraIds.has(camera.id)
            ) {
                CustomSwal.fire({
                    icon: 'warning',
                    title: 'Unit Masih Terkait Peminjaman',
                    text: `${camera.nama_barang} (${camera.kode_inventaris}) sedang dipinjam atau memiliki antrian jadwal aktif. Selesaikan peminjaman terlebih dahulu sebelum menghapus.`,
                });
                return;
            }

            const confirm = await CustomSwal.fire({
                icon: 'warning',
                title: 'Hapus Perangkat?',
                text: `Unit ${camera.nama_barang} (${camera.kode_inventaris}) akan dihapus permanen dari katalog lab.`,
                showCancelButton: true,
                confirmButtonText: 'Ya, Hapus',
                cancelButtonText: 'Batal',
            });

            if (!confirm.isConfirmed) return;

            lastLocalMutationRef.current = Date.now();
            try {
                const { error } = await supabase
                    .from('cameras')
                    .delete()
                    .eq('id', camera.id);

                if (error) throw error;

                setCameras((prev) => prev.filter((c) => c.id !== camera.id));
                Toast.fire({
                    icon: 'success',
                    title: `${camera.kode_inventaris} berhasil dihapus`,
                });
            } catch (err: unknown) {
                const msg =
                    err instanceof Error
                        ? err.message
                        : 'Unit tidak dapat dihapus karena masih tercatat pada riwayat transaksi.';
                CustomSwal.fire({
                    icon: 'error',
                    title: 'Gagal Menghapus',
                    text: msg,
                });
            }
        },
        [activeLoanCameraIds]
    );

    return {
        cameras,
        filteredCameras,
        activeLoanCameraIds,
        isLoading,
        summary,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        selectedStatus,
        setSelectedStatus,
        isFormModalOpen,
        editingCamera,
        statusModalCamera,
        modalOrigin,
        isSaving,
        togglingId,
        openCreateModal,
        openEditModal,
        closeFormModal,
        openStatusModal,
        closeStatusModal,
        suggestCode,
        saveCamera,
        confirmStatusAndCondition,
        toggleMaintenanceStatus,
        deleteCamera,
    };
}
