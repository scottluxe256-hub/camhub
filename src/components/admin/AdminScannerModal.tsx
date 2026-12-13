import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
    X,
    QrCode,
    Camera,
    Search,
    CheckCircle2,
    RotateCcw,
    AlertCircle,
    Loader2,
    CameraOff,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useGenieModalOrigin } from '../../logics/admin/useGenieModalOrigin';

interface AdminScannerModalProps {
    isOpen: boolean;
    onClose: () => void;
    isDark: boolean;
}

interface ScannedLoanResult {
    id: string;
    status_request: 'Pending' | 'Approved' | 'Rejected' | 'Returned';
    tanggal_pinjam: string;
    jam_mulai: string;
    jam_selesai: string;
    alasan_pinjam: string;
    studentName: string;
    studentNis: string;
    studentClass: string;
    cameraId: string;
    cameraName: string;
    cameraCode: string;
}

interface BarcodeDetectorInstance {
    detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorConstructor {
    new (opts?: { formats?: string[] }): BarcodeDetectorInstance;
    getSupportedFormats?: () => Promise<string[]>;
}

export default function AdminScannerModal({
    isOpen,
    onClose,
    isDark,
}: AdminScannerModalProps) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const lastScannedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });

    const [cameraReady, setCameraReady] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [manualCode, setManualCode] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const [scannedResult, setScannedResult] = useState<ScannedLoanResult | null>(null);
    const [feedbackMessage, setFeedbackMessage] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);
    const [isClosing, setIsClosing] = useState(false);

    useEffect(() => {
        if (isOpen) setIsClosing(false);
    }, [isOpen]);

    const requestClose = useCallback(() => {
        if (isClosing) return;
        setIsClosing(true);
        window.setTimeout(() => {
            setIsClosing(false);
            onClose();
        }, 310);
    }, [isClosing, onClose]);

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        setCameraReady(false);
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const forceCloseImmediately = () => {
            stopCamera();
            setIsClosing(false);
            onClose();
        };

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') requestClose();
        };

        const onVisibilityChange = () => {
            if (document.hidden) {
                forceCloseImmediately();
            }
        };

        const isFullScreenGate = (el: HTMLElement) => {
            if (
                el.classList.contains('studio-pdf-backdrop') ||
                el.classList.contains('studio-genie-backdrop') ||
                el.classList.contains('swal2-container') ||
                el.closest('.swal2-container')
            ) {
                return false;
            }
            const style = window.getComputedStyle(el);
            if (style.position !== 'fixed' || style.pointerEvents === 'none') {
                return false;
            }
            const rect = el.getBoundingClientRect();
            const coversViewport =
                rect.width >= window.innerWidth * 0.9 &&
                rect.height >= window.innerHeight * 0.9;
            const zIndex = Number.parseInt(style.zIndex || '0', 10);
            return coversViewport && (Number.isNaN(zIndex) || zIndex >= 40);
        };

        const observer = new MutationObserver((mutations) => {
            if (
                document.body.dataset.studioLocked === 'true' ||
                document.body.dataset.pinLocked === 'true' ||
                document.documentElement.dataset.studioLocked === 'true'
            ) {
                forceCloseImmediately();
                return;
            }

            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (!(node instanceof HTMLElement)) continue;
                    const candidates = [
                        node,
                        ...Array.from(node.querySelectorAll<HTMLElement>('*')),
                    ];
                    if (candidates.some(isFullScreenGate)) {
                        forceCloseImmediately();
                        return;
                    }
                }
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['data-studio-locked', 'data-pin-locked'],
        });

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('camhub:pin-lock', forceCloseImmediately);
        window.addEventListener('studio:pin-lock', forceCloseImmediately);
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            observer.disconnect();
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('camhub:pin-lock', forceCloseImmediately);
            window.removeEventListener('studio:pin-lock', forceCloseImmediately);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [isOpen, requestClose, onClose, stopCamera]);

    const genieVars = useGenieModalOrigin(isOpen, 'fab-bottom-right');

    const lookupCode = useCallback(async (rawInput: string) => {
        const cleaned = rawInput.trim().replace(/^#/, '');
        if (!cleaned) return;

        setIsSearching(true);
        setFeedbackMessage(null);
        setScannedResult(null);

        try {
            // 1. Cari berdasarkan kode unit kamera (misal CAM-001 / ACC-002)
            const { data: camMatch } = await supabase
                .from('cameras')
                .select('id, nama_barang, kode_inventaris')
                .ilike('kode_inventaris', cleaned)
                .maybeSingle();

            let query = supabase
                .from('borrow_requests')
                .select('*')
                .in('status_request', ['Pending', 'Approved'])
                .order('created_at', { ascending: false })
                .limit(1);

            if (camMatch) {
                query = query.eq('camera_id', (camMatch as { id: string }).id);
            } else if (cleaned.length >= 32) {
                query = query.eq('id', cleaned);
            } else {
                // Pencarian kode singkat dari prefix ID booking
                const { data: recentReqs } = await supabase
                    .from('borrow_requests')
                    .select('*')
                    .in('status_request', ['Pending', 'Approved'])
                    .order('created_at', { ascending: false })
                    .limit(40);

                const matched = (recentReqs || []).find((r) =>
                    String((r as { id: string }).id)
                        .toLowerCase()
                        .startsWith(cleaned.toLowerCase())
                );

                if (!matched) {
                    setFeedbackMessage({
                        type: 'error',
                        text: `Kode "${cleaned}" tidak ditemukan pada antrean atau pinjaman aktif.`,
                    });
                    setIsSearching(false);
                    return;
                }

                const reqRow = matched as Record<string, unknown>;
                const [profRes, camRes] = await Promise.all([
                    supabase
                        .from('profiles')
                        .select('nama_lengkap, nis, kelas')
                        .eq('id', String(reqRow.user_id))
                        .maybeSingle(),
                    supabase
                        .from('cameras')
                        .select('id, nama_barang, kode_inventaris')
                        .eq('id', String(reqRow.camera_id))
                        .maybeSingle(),
                ]);

                const prof = profRes.data as {
                    nama_lengkap?: string | null;
                    nis?: string | null;
                    kelas?: string | null;
                } | null;
                const cam = camRes.data as {
                    id: string;
                    nama_barang: string;
                    kode_inventaris: string;
                } | null;

                setScannedResult({
                    id: String(reqRow.id),
                    status_request: reqRow.status_request as ScannedLoanResult['status_request'],
                    tanggal_pinjam: String(reqRow.tanggal_pinjam),
                    jam_mulai: String(reqRow.jam_mulai).slice(0, 5),
                    jam_selesai: String(reqRow.jam_selesai).slice(0, 5),
                    alasan_pinjam: String(reqRow.alasan_pinjam || '-'),
                    studentName: prof?.nama_lengkap || 'Siswa',
                    studentNis: prof?.nis || '-',
                    studentClass: prof?.kelas || '-',
                    cameraId: cam?.id || String(reqRow.camera_id),
                    cameraName: cam?.nama_barang || 'Unit Lab',
                    cameraCode: cam?.kode_inventaris || '-',
                });
                setIsSearching(false);
                return;
            }

            const { data: foundReq } = await query.maybeSingle();

            if (!foundReq) {
                setFeedbackMessage({
                    type: 'error',
                    text: camMatch
                        ? `Unit ${(camMatch as { kode_inventaris: string }).kode_inventaris} saat ini berstatus Tersedia (tidak sedang dipinjam/antre).`
                        : `Data peminjaman untuk kode "${cleaned}" tidak ditemukan.`,
                });
                setIsSearching(false);
                return;
            }

            const reqRow = foundReq as Record<string, unknown>;
            const [profRes, camRes] = await Promise.all([
                supabase
                    .from('profiles')
                    .select('nama_lengkap, nis, kelas')
                    .eq('id', String(reqRow.user_id))
                    .maybeSingle(),
                supabase
                    .from('cameras')
                    .select('id, nama_barang, kode_inventaris')
                    .eq('id', String(reqRow.camera_id))
                    .maybeSingle(),
            ]);

            const prof = profRes.data as {
                nama_lengkap?: string | null;
                nis?: string | null;
                kelas?: string | null;
            } | null;
            const cam = camRes.data as {
                id: string;
                nama_barang: string;
                kode_inventaris: string;
            } | null;

            setScannedResult({
                id: String(reqRow.id),
                status_request: reqRow.status_request as ScannedLoanResult['status_request'],
                tanggal_pinjam: String(reqRow.tanggal_pinjam),
                jam_mulai: String(reqRow.jam_mulai).slice(0, 5),
                jam_selesai: String(reqRow.jam_selesai).slice(0, 5),
                alasan_pinjam: String(reqRow.alasan_pinjam || '-'),
                studentName: prof?.nama_lengkap || 'Siswa',
                studentNis: prof?.nis || '-',
                studentClass: prof?.kelas || '-',
                cameraId: cam?.id || String(reqRow.camera_id),
                cameraName: cam?.nama_barang || 'Unit Lab',
                cameraCode: cam?.kode_inventaris || '-',
            });
        } finally {
            setIsSearching(false);
        }
    }, []);

    // Mulai kamera & deteksi Barcode (CODE128) + QR native
    useEffect(() => {
        if (!isOpen) {
            stopCamera();
            return;
        }

        setManualCode('');
        setScannedResult(null);
        setFeedbackMessage(null);
        setCameraError(null);

        let isMounted = true;
        let scanInterval: number | null = null;

        const startScanner = async () => {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                setCameraError('Perangkat tidak mendukung akses kamera langsung. Gunakan input kode di bawah.');
                return;
            }

            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: { ideal: 'environment' },
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                    },
                    audio: false,
                });

                if (!isMounted) {
                    stream.getTracks().forEach((t) => t.stop());
                    return;
                }

                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play();
                    setCameraReady(true);
                }

                const DetectorCtor = (
                    window as unknown as {
                        BarcodeDetector?: BarcodeDetectorConstructor;
                    }
                ).BarcodeDetector;

                if (DetectorCtor) {
                    const targetFormats = [
                        'code_128',
                        'code_39',
                        'code_93',
                        'ean_13',
                        'ean_8',
                        'qr_code',
                    ];
                    let formatsToUse = targetFormats;

                    if (typeof DetectorCtor.getSupportedFormats === 'function') {
                        try {
                            const supported = await DetectorCtor.getSupportedFormats();
                            const filtered = targetFormats.filter((f) =>
                                supported.includes(f)
                            );
                            if (filtered.length > 0) {
                                formatsToUse = filtered;
                            }
                        } catch {
                            // Gunakan daftar format default jika pengecekan gagal
                        }
                    }

                    const detector = new DetectorCtor({ formats: formatsToUse });
                    let isDetecting = false;

                    scanInterval = window.setInterval(() => {
                        if (
                            isDetecting ||
                            !videoRef.current ||
                            videoRef.current.readyState < 2
                        ) {
                            return;
                        }

                        isDetecting = true;
                        void detector
                            .detect(videoRef.current)
                            .then((codes) => {
                                const hit = codes.find((c) => c.rawValue)?.rawValue?.trim();
                                if (!hit) return;

                                const now = Date.now();
                                if (
                                    lastScannedRef.current.code === hit &&
                                    now - lastScannedRef.current.at < 4000
                                ) {
                                    return;
                                }

                                lastScannedRef.current = { code: hit, at: now };
                                setManualCode(hit);
                                void lookupCode(hit);
                            })
                            .catch(() => {})
                            .finally(() => {
                                isDetecting = false;
                            });
                    }, 350);
                }
            } catch {
                if (isMounted) {
                    setCameraError(
                        'Izin kamera ditolak atau sedang dipakai. Ketik/tempel kode barcode di bawah.'
                    );
                }
            }
        };

        void startScanner();

        return () => {
            isMounted = false;
            if (scanInterval) window.clearInterval(scanInterval);
            stopCamera();
        };
    }, [isOpen, lookupCode, stopCamera]);

    const handleConfirmAction = async () => {
        if (!scannedResult || isProcessing) return;
        setIsProcessing(true);

        try {
            if (scannedResult.status_request === 'Pending') {
                // ACC Serahkan Alat
                await supabase
                    .from('borrow_requests')
                    .update({ status_request: 'Approved' } as never)
                    .eq('id', scannedResult.id);

                const { data: camData } = await supabase
                    .from('cameras')
                    .select('stok')
                    .eq('id', scannedResult.cameraId)
                    .maybeSingle();

                if (camData) {
                    const nextStock = Math.max(0, Number((camData as { stok: number }).stok) - 1);
                    await supabase
                        .from('cameras')
                        .update({
                            stok: nextStock,
                            status: nextStock === 0 ? 'Dipinjam' : 'Tersedia',
                        } as never)
                        .eq('id', scannedResult.cameraId);
                }

                setFeedbackMessage({
                    type: 'success',
                    text: `Peminjaman ${scannedResult.cameraCode} oleh ${scannedResult.studentName} berhasil di-ACC.`,
                });
                setScannedResult(null);
            } else if (scannedResult.status_request === 'Approved') {
                // Konfirmasi Pengembalian
                await supabase
                    .from('borrow_requests')
                    .update({
                        status_request: 'Returned',
                        tanggal_dikembalikan: new Date().toISOString(),
                    } as never)
                    .eq('id', scannedResult.id);

                const { data: camData } = await supabase
                    .from('cameras')
                    .select('stok')
                    .eq('id', scannedResult.cameraId)
                    .maybeSingle();

                if (camData) {
                    const nextStock = Number((camData as { stok: number }).stok) + 1;
                    await supabase
                        .from('cameras')
                        .update({
                            stok: nextStock,
                            status: 'Tersedia',
                        } as never)
                        .eq('id', scannedResult.cameraId);
                }

                setFeedbackMessage({
                    type: 'success',
                    text: `Unit ${scannedResult.cameraCode} telah dikembalikan oleh ${scannedResult.studentName}.`,
                });
                setScannedResult(null);
            }
        } finally {
            setIsProcessing(false);
        }
    };

    if (!isOpen || typeof document === 'undefined') return null;

    const modalNode = (
        <div
            onClick={requestClose}
            className={`studio-genie-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3.5 sm:p-5 ${isClosing ? 'is-closing' : ''
                }`}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={genieVars}
                className={`studio-genie-modal flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-[1.85rem] border ${isClosing ? 'is-closing' : ''
                    } ${isDark
                        ? 'border-white/10 bg-[#141211] text-neutral-100'
                        : 'border-stone-300/85 bg-[#f6f5f3] text-stone-900'
                    }`}
            >
                {/* HEADER */}
                <div
                    className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${isDark ? 'border-white/10' : 'border-stone-300/80'
                        }`}
                >
                    <div className="flex items-center gap-2.5">
                        <QrCode
                            className={`h-5 w-5 ${isDark ? 'text-amber-400' : 'text-orange-600'
                                }`}
                        />
                        <div>
                            <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold sm:text-base">
                                Scanner Barcode & QR Loket
                            </h3>
                            <p className="text-[10.5px] opacity-65">
                                Pindai bukti pinjam siswa atau stiker kode unit
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={requestClose}
                        className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${isDark
                            ? 'border-white/12 text-neutral-400 hover:text-white'
                            : 'border-stone-300 text-stone-500 hover:text-stone-900'
                            }`}
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* BODY */}
                <div className="space-y-4 overflow-y-auto p-5">
                    {/* VIEWFINDER KAMERA */}
                    <div
                        className={`relative aspect-[16/10] w-full overflow-hidden rounded-2xl border bg-black ${isDark ? 'border-white/12' : 'border-stone-300'
                            }`}
                    >
                        <video
                            ref={videoRef}
                            playsInline
                            muted
                            className={`h-full w-full object-cover transition-opacity duration-300 ${cameraReady ? 'opacity-100' : 'opacity-0'
                                }`}
                        />

                        {/* Sudut Bidik Viewfinder */}
                        <div className="pointer-events-none absolute inset-4 rounded-xl border border-dashed border-white/25">
                            <motion.div
                                animate={{ y: ['0%', '100%', '0%'] }}
                                transition={{
                                    duration: 2.8,
                                    repeat: Infinity,
                                    ease: 'easeInOut',
                                }}
                                className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-orange-500/70 to-transparent"
                            />
                        </div>

                        {!cameraReady && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-neutral-300">
                                {cameraError ? (
                                    <>
                                        <CameraOff className="h-6 w-6 text-amber-400" />
                                        <p className="mt-2 max-w-xs text-[11px] leading-relaxed">
                                            {cameraError}
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <Camera className="h-6 w-6 animate-pulse text-orange-400" />
                                        <p className="mt-2 text-[11px]">
                                            Menyiapkan sensor kamera...
                                        </p>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* INPUT KODE MANUAL / FALLBACK */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            void lookupCode(manualCode);
                        }}
                        className="flex items-center gap-2"
                    >
                        <div className="relative flex-1">
                            <Search
                                className={`pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${isDark ? 'text-neutral-500' : 'text-stone-400'
                                    }`}
                            />
                            <input
                                type="text"
                                value={manualCode}
                                onChange={(e) => setManualCode(e.target.value)}
                                placeholder="Ketik kode booking atau kode unit (misal CAM-001)..."
                                className={`w-full rounded-xl border py-2.5 pl-9 pr-3 font-['Space_Grotesk',sans-serif] text-xs font-semibold outline-none transition ${isDark
                                    ? 'border-white/12 bg-black/45 text-neutral-100 placeholder:text-neutral-500 focus:border-orange-500/60'
                                    : 'border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:border-orange-500'
                                    }`}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={!manualCode.trim() || isSearching}
                            className={`shrink-0 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white transition active:scale-95 disabled:opacity-45 ${isDark
                                ? 'bg-orange-500 hover:bg-orange-400'
                                : 'bg-orange-600 hover:bg-orange-500'
                                }`}
                        >
                            {isSearching ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                'Cek'
                            )}
                        </button>
                    </form>

                    {/* HASIL DETEKSI */}
                    {feedbackMessage && (
                        <div
                            className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs font-bold ${feedbackMessage.type === 'success'
                                ? isDark
                                    ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300'
                                    : 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
                                : isDark
                                    ? 'border-rose-500/40 bg-rose-500/12 text-rose-300'
                                    : 'border-rose-500/40 bg-rose-50 text-rose-700'
                                }`}
                        >
                            {feedbackMessage.type === 'success' ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                            ) : (
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                            )}
                            <span className="leading-relaxed">{feedbackMessage.text}</span>
                        </div>
                    )}

                    {scannedResult && (
                        <div
                            className={`rounded-2xl border p-4 ${isDark
                                ? 'border-orange-500/35 bg-white/[0.03]'
                                : 'border-orange-500/35 bg-white'
                                }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span
                                    className={`font-['Space_Grotesk',sans-serif] text-xs font-bold ${isDark ? 'text-amber-400' : 'text-orange-600'
                                        }`}
                                >
                                    {scannedResult.cameraCode} • {scannedResult.cameraName}
                                </span>
                                <span
                                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${scannedResult.status_request === 'Pending'
                                        ? 'bg-amber-500/20 text-amber-400'
                                        : 'bg-sky-500/20 text-sky-400'
                                        }`}
                                >
                                    {scannedResult.status_request === 'Pending'
                                        ? 'Menunggu ACC'
                                        : 'Sedang Dipinjam'}
                                </span>
                            </div>

                            <p className="mt-2 text-sm font-bold">
                                {scannedResult.studentName}{' '}
                                <span className="text-xs font-medium opacity-70">
                                    ({scannedResult.studentClass} • NIS{' '}
                                    {scannedResult.studentNis})
                                </span>
                            </p>

                            <p className="mt-1 text-[11px] opacity-75">
                                Jadwal: {scannedResult.tanggal_pinjam} ({scannedResult.jam_mulai}{' '}
                                – {scannedResult.jam_selesai} WIB)
                            </p>
                            <p className="mt-0.5 text-[11px] opacity-75">
                                Keperluan: {scannedResult.alasan_pinjam}
                            </p>

                            <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => void handleConfirmAction()}
                                className={`mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-white transition active:scale-95 disabled:opacity-50 ${scannedResult.status_request === 'Pending'
                                    ? isDark
                                        ? 'bg-orange-500 hover:bg-orange-400'
                                        : 'bg-orange-600 hover:bg-orange-500'
                                    : 'bg-emerald-600 hover:bg-emerald-500'
                                    }`}
                            >
                                {isProcessing ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : scannedResult.status_request === 'Pending' ? (
                                    <>
                                        <CheckCircle2 className="h-4 w-4" />
                                        <span>ACC & Serahkan Alat</span>
                                    </>
                                ) : (
                                    <>
                                        <RotateCcw className="h-4 w-4" />
                                        <span>Konfirmasi Pengembalian Alat</span>
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    return createPortal(modalNode, document.body);
}
