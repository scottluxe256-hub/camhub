import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type CSSProperties,
    type FormEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
    Camera,
    ImagePlus,
    Loader2,
    Minus,
    Pencil,
    Plus,
    Sparkles,
    Trash2,
    X,
} from 'lucide-react';
import {
    CAMERA_TYPE_PRESETS,
    type CameraRow,
    type CameraStatus,
    type CameraFormValues,
    type ModalAnchorOffset,
} from '../../logics/inventory';
import {
    InventoryCodeMicroIcon,
    StatusMicroIcon,
} from './CatalogMicroIcons';

interface AdminCatalogFormModalProps {
    isOpen: boolean;
    isDark: boolean;
    editingCamera: CameraRow | null;
    originOffset: ModalAnchorOffset;
    isSaving: boolean;
    onClose: () => void;
    onSuggestCode: (tipe: string) => string;
    onSubmit: (
        values: CameraFormValues,
        pendingFile: File | null
    ) => Promise<boolean>;
}

type ModalTailStyle = CSSProperties &
    Partial<
        Record<
            | '--genie-dx'
            | '--genie-dy'
            | '--genie-ox'
            | '--genie-oy'
            | '--genie-ang'
            | '--genie-neg-ang'
            | '--genie-sx'
            | '--genie-sy',
            string
        >
    >;

function computeAngleDeg(dx: number, dy: number): number {
    if (Math.hypot(dx, dy) < 4) return 0;
    return Math.round(Math.atan2(dy, dx) * (180 / Math.PI) * 10) / 10;
}

export default function AdminCatalogFormModal({
    isOpen,
    isDark,
    editingCamera,
    originOffset,
    isSaving,
    onClose,
    onSuggestCode,
    onSubmit,
}: AdminCatalogFormModalProps) {
    const [isClosing, setIsClosing] = useState(false);
    const [isArmed, setIsArmed] = useState(false);
    const [tailVars, setTailVars] = useState<ModalTailStyle>({});

    const [namaBarang, setNamaBarang] = useState('');
    const [tipe, setTipe] = useState('Kamera Mirrorless');
    const [kodeInventaris, setKodeInventaris] = useState('');
    const [kondisi, setKondisi] = useState('Baik & Siap Pakai');
    const [status, setStatus] = useState<CameraStatus>('Tersedia');
    const [stok, setStok] = useState(1);
    const [isiPaket, setIsiPaket] = useState<string[]>([]);
    const [bundleDraft, setBundleDraft] = useState('');

    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [imagePublicId, setImagePublicId] = useState<string | null>(null);
    const [pendingFile, setPendingFile] = useState<File | null>(null);
    const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

    const modalRef = useRef<HTMLDivElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    // Tutup seketika tanpa animasi tunda jika AdminPinGate mengunci layar
    useEffect(() => {
        if (!isOpen) return;

        const handleImmediateLock = () => {
            setIsClosing(false);
            setIsArmed(false);
            delete document.body.dataset.studioModalOpen;
            onClose();
        };

        const handleVisibility = () => {
            if (document.visibilityState === 'hidden') {
                handleImmediateLock();
            }
        };

        window.addEventListener('camhub:admin-locked', handleImmediateLock);
        window.addEventListener('camhub:lock-admin', handleImmediateLock);
        window.addEventListener('pagehide', handleImmediateLock);
        document.addEventListener('visibilitychange', handleVisibility);

        return () => {
            window.removeEventListener('camhub:admin-locked', handleImmediateLock);
            window.removeEventListener('camhub:lock-admin', handleImmediateLock);
            window.removeEventListener('pagehide', handleImmediateLock);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [isOpen, onClose]);

    useLayoutEffect(() => {
        if (!isOpen) {
            setIsArmed(false);
            setIsClosing(false);
            return;
        }
        document.body.dataset.studioModalOpen = 'true';

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const isPortrait = vh > vw;
        const dx = Math.round(originOffset.dx);
        const dy = Math.round(originOffset.dy);
        const ang = computeAngleDeg(dx, dy);

        const rect = modalRef.current?.getBoundingClientRect();
        const width = rect && rect.width > 0 ? rect.width : Math.min(vw * 0.92, 640);
        const height =
            rect && rect.height > 0
                ? rect.height
                : isPortrait
                  ? vh * 0.82
                  : vh * 0.78;
        const diag = Math.max(1, Math.hypot(width, height));
        const minSide = Math.max(1, Math.min(width, height));

        const sx = Math.max(
            0.08,
            Math.min(0.2, +((isPortrait ? 62 : 74) / diag).toFixed(3))
        );
        const sy = Math.max(
            0.016,
            Math.min(0.055, +((isPortrait ? 14 : 11) / minSide).toFixed(3))
        );

        const nextVars: ModalTailStyle = {
            '--genie-dx': `${dx}px`,
            '--genie-dy': `${dy}px`,
            '--genie-ang': `${ang}deg`,
            '--genie-neg-ang': `${-ang}deg`,
            '--genie-sx': `${sx}`,
            '--genie-sy': `${sy}`,
        };

        if (rect && rect.width > 0 && rect.height > 0) {
            const triggerX = vw / 2 + originOffset.dx;
            const triggerY = vh / 2 + originOffset.dy;
            nextVars['--genie-ox'] = `${Math.round(triggerX - rect.left)}px`;
            nextVars['--genie-oy'] = `${Math.round(triggerY - rect.top)}px`;
        }

        setTailVars(nextVars);
        setIsArmed(true);

        return () => {
            delete document.body.dataset.studioModalOpen;
        };
    }, [isOpen, originOffset]);

    useEffect(() => {
        if (!isOpen) return;

        if (editingCamera) {
            setNamaBarang(editingCamera.nama_barang);
            setTipe(editingCamera.tipe || 'Kamera Mirrorless');
            setKodeInventaris(editingCamera.kode_inventaris);
            setKondisi(editingCamera.kondisi || 'Baik & Siap Pakai');
            setStatus(editingCamera.status);
            setStok(Math.max(1, editingCamera.stok ?? 1));
            setIsiPaket(editingCamera.isi_paket || []);
            setImageUrl(editingCamera.image_url);
            setImagePublicId(editingCamera.image_public_id);
        } else {
            const defaultType = 'Kamera Mirrorless';
            setNamaBarang('');
            setTipe(defaultType);
            setKodeInventaris(onSuggestCode(defaultType));
            setKondisi('Baik & Siap Pakai');
            setStatus('Tersedia');
            setStok(1);
            setIsiPaket([]);
            setImageUrl(null);
            setImagePublicId(null);
        }

        setBundleDraft('');
        setPendingFile(null);
        setLocalPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return null;
        });
    }, [isOpen, editingCamera, onSuggestCode]);

    useEffect(() => {
        return () => {
            if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
        };
    }, [localPreviewUrl]);

    if (
        !isOpen ||
        typeof document === 'undefined' ||
        document.body.dataset.adminLocked === 'true'
    ) {
        return null;
    }

    const triggerAnimatedClose = () => {
        if (isSaving || isClosing) return;
        setIsClosing(true);
        window.setTimeout(() => {
            setIsClosing(false);
            onClose();
        }, 225);
    };

    const handleFileSelect = (file?: File) => {
        if (!file) return;
        if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
        const objectUrl = URL.createObjectURL(file);
        setPendingFile(file);
        setLocalPreviewUrl(objectUrl);
    };

    const handleAddBundleItem = () => {
        const trimmed = bundleDraft.trim();
        if (!trimmed) return;
        setIsiPaket((prev) => [...prev, trimmed]);
        setBundleDraft('');
    };

    const handleRemoveBundleItem = (index: number) => {
        setIsiPaket((prev) => prev.filter((_, i) => i !== index));
    };

    const handleFormSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const ok = await onSubmit(
            {
                nama_barang: namaBarang,
                tipe,
                kode_inventaris: kodeInventaris,
                kondisi,
                status,
                stok,
                isi_paket: isiPaket,
                image_url: imageUrl,
                image_public_id: imagePublicId,
            },
            pendingFile
        );
        if (ok) {
            setIsClosing(false);
        }
    };

    const appliedVars: ModalTailStyle = {
        ...tailVars,
        ...(!isArmed
            ? { opacity: 0, transform: 'none', animation: 'none' }
            : {}),
    };

    const activePreview = localPreviewUrl || imageUrl || '/kamera.webp';
    const isBorrowedLocked = editingCamera?.status === 'Dipinjam';

    const inputClass = isDark
        ? 'w-full rounded-xl border border-white/12 bg-[#1c1917] px-3.5 py-2.5 text-xs font-medium text-neutral-100 placeholder:text-neutral-500 focus:border-orange-500 focus:outline-none'
        : 'w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-medium text-stone-900 placeholder:text-stone-400 focus:border-orange-600 focus:outline-none';

    const labelClass = isDark
        ? 'block text-[11px] font-bold tracking-wide text-neutral-300'
        : 'block text-[11px] font-bold tracking-wide text-stone-700';

    return createPortal(
        <div
            onClick={triggerAnimatedClose}
            className={`studio-genie-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5 ${
                isClosing ? 'is-closing' : ''
            }`}
        >
            <div
                ref={modalRef}
                onClick={(e) => e.stopPropagation()}
                style={appliedVars}
                className={`studio-genie-modal relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[1.85rem] border ${
                    isClosing ? 'is-closing' : ''
                } ${
                    isDark
                        ? 'border-white/12 bg-[#141211] text-neutral-100'
                        : 'border-stone-300 bg-[#fafaf9] text-stone-900'
                }`}
            >
                {/* Header Modal */}
                <div
                    className={`flex items-center justify-between border-b px-5 py-4 ${
                        isDark ? 'border-white/10' : 'border-stone-200'
                    }`}
                >
                    <div className="flex items-center gap-2.5">
                        {editingCamera ? (
                            <Pencil className="h-4 w-4 text-orange-500" />
                        ) : (
                            <Camera className="h-4 w-4 text-orange-500" />
                        )}
                        <div>
                            <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold tracking-tight sm:text-base">
                                {editingCamera
                                    ? `Edit Perangkat (${editingCamera.kode_inventaris})`
                                    : 'Tambah Perangkat Baru'}
                            </h2>
                            <p
                                className={`text-[11px] ${
                                    isDark
                                        ? 'text-neutral-400'
                                        : 'text-stone-500'
                                }`}
                            >
                                Perubahan langsung tersinkron ke Katalog Siswa &
                                Command Center.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={triggerAnimatedClose}
                        disabled={isSaving}
                        aria-label="Tutup modal"
                        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                            isDark
                                ? 'border-white/10 text-neutral-400 hover:border-white/25 hover:text-white'
                                : 'border-stone-300 text-stone-500 hover:border-stone-400 hover:text-stone-900'
                        }`}
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Body Form Scrollable */}
                <form
                    onSubmit={handleFormSubmit}
                    className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
                >
                    {/* Baris Foto & Identitas Utama */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                        {/* Area Upload Foto */}
                        <div className="sm:col-span-5">
                            <span className={labelClass}>Foto Perangkat</span>
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className={`mt-1.5 flex h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed p-3 transition-colors ${
                                    isDark
                                        ? 'border-white/15 bg-[#1b1816] hover:border-orange-500/60'
                                        : 'border-stone-300 bg-white hover:border-orange-500'
                                }`}
                            >
                                <img
                                    src={activePreview}
                                    alt="Preview gear"
                                    className="h-24 w-28 object-contain"
                                    onError={(e) => {
                                        (
                                            e.currentTarget as HTMLImageElement
                                        ).src = '/kamera.webp';
                                    }}
                                />
                                <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-orange-500">
                                    <ImagePlus className="h-3.5 w-3.5" />
                                    <span>
                                        {pendingFile
                                            ? pendingFile.name.slice(0, 22)
                                            : 'Pilih Foto Produk'}
                                    </span>
                                </div>
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                    handleFileSelect(e.target.files?.[0])
                                }
                            />

                            {(localPreviewUrl || imageUrl) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPendingFile(null);
                                        setLocalPreviewUrl(null);
                                        setImageUrl(null);
                                        setImagePublicId(null);
                                    }}
                                    className="mt-1.5 flex items-center gap-1 text-[10.5px] font-semibold text-rose-500 hover:underline"
                                >
                                    <Trash2 className="h-3 w-3" />
                                    <span>Gunakan gambar default</span>
                                </button>
                            )}
                        </div>

                        {/* Nama, Kode, & Tipe */}
                        <div className="space-y-3 sm:col-span-7">
                            <div>
                                <label className={labelClass}>
                                    Nama Perangkat
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={namaBarang}
                                    onChange={(e) =>
                                        setNamaBarang(e.target.value)
                                    }
                                    placeholder="Contoh: Sony A6400 Kit 16-50mm"
                                    className={`mt-1 ${inputClass}`}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <div className="flex items-center justify-between">
                                        <label className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-neutral-300">
                                            <InventoryCodeMicroIcon
                                                code={kodeInventaris}
                                                tipe={tipe}
                                                className="h-3 w-3 text-orange-500"
                                            />
                                            <span
                                                className={
                                                    isDark
                                                        ? 'text-neutral-300'
                                                        : 'text-stone-700'
                                                }
                                            >
                                                Kode Unit
                                            </span>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setKodeInventaris(
                                                    onSuggestCode(tipe)
                                                )
                                            }
                                            className="flex cursor-pointer items-center gap-1 text-[10px] font-bold text-orange-500 hover:underline"
                                        >
                                            <Sparkles className="h-2.5 w-2.5" />
                                            <span>Auto</span>
                                        </button>
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        value={kodeInventaris}
                                        onChange={(e) =>
                                            setKodeInventaris(
                                                e.target.value.toUpperCase()
                                            )
                                        }
                                        placeholder="CAM-001"
                                        className={`mt-1 font-['Space_Grotesk',sans-serif] uppercase ${inputClass}`}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Jumlah Stok
                                    </label>
                                    <div
                                        className={`mt-1 flex items-center justify-between rounded-xl border px-2 py-1.5 ${
                                            isDark
                                                ? 'border-white/12 bg-[#1c1917]'
                                                : 'border-stone-300 bg-white'
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setStok((s) =>
                                                    Math.max(1, s - 1)
                                                )
                                            }
                                            className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg ${
                                                isDark
                                                    ? 'text-neutral-300 hover:bg-white/10'
                                                    : 'text-stone-700 hover:bg-stone-100'
                                            }`}
                                        >
                                            <Minus className="h-3.5 w-3.5" />
                                        </button>
                                        <span className="font-['Space_Grotesk',sans-serif] text-xs font-bold tabular-nums">
                                            {stok} Unit
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setStok((s) =>
                                                    Math.min(50, s + 1)
                                                )
                                            }
                                            className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg ${
                                                isDark
                                                    ? 'text-neutral-300 hover:bg-white/10'
                                                    : 'text-stone-700 hover:bg-stone-100'
                                            }`}
                                        >
                                            <Plus className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Kategori / Tipe Alat
                                </label>
                                <input
                                    type="text"
                                    value={tipe}
                                    onChange={(e) => setTipe(e.target.value)}
                                    placeholder="Kamera Mirrorless / Lensa / Paket Bundling"
                                    className={`mt-1 ${inputClass}`}
                                />
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    {CAMERA_TYPE_PRESETS.map((preset) => {
                                        const active =
                                            tipe.toLowerCase() ===
                                            preset.toLowerCase();
                                        return (
                                            <button
                                                key={preset}
                                                type="button"
                                                onClick={() => {
                                                    setTipe(preset);
                                                    if (!editingCamera) {
                                                        setKodeInventaris(
                                                            onSuggestCode(
                                                                preset
                                                            )
                                                        );
                                                    }
                                                }}
                                                className={`cursor-pointer rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                                                    active
                                                        ? 'border-orange-500 bg-orange-500/15 text-orange-500'
                                                        : isDark
                                                          ? 'border-white/10 text-neutral-400 hover:border-white/25 hover:text-neutral-200'
                                                          : 'border-stone-200 text-stone-600 hover:border-stone-400'
                                                }`}
                                            >
                                                {preset}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Baris Status & Kondisi */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className={labelClass}>
                                Status Ketersediaan
                            </label>
                            <div className="mt-1 grid grid-cols-2 gap-2">
                                {(
                                    ['Tersedia', 'Maintenance'] as CameraStatus[]
                                ).map((opt) => {
                                    const selected = status === opt;
                                    return (
                                        <button
                                            key={opt}
                                            type="button"
                                            disabled={isBorrowedLocked}
                                            onClick={() => setStatus(opt)}
                                            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                                                selected
                                                    ? opt === 'Tersedia'
                                                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                                                        : 'border-amber-500 bg-amber-500/15 text-amber-500'
                                                    : isDark
                                                      ? 'border-white/10 text-neutral-400 hover:border-white/25'
                                                      : 'border-stone-300 text-stone-600 hover:border-stone-400'
                                            }`}
                                        >
                                            <StatusMicroIcon
                                                status={opt}
                                                className="h-3 w-3 shrink-0"
                                            />
                                            <span>{opt}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            {isBorrowedLocked && (
                                <p className="mt-1 text-[10px] text-amber-500">
                                    Status terkunci karena unit sedang dipinjam.
                                </p>
                            )}
                        </div>

                        <div>
                            <label className={labelClass}>Kondisi Fisik</label>
                            <input
                                type="text"
                                value={kondisi}
                                onChange={(e) => setKondisi(e.target.value)}
                                placeholder="Contoh: Sensor bersih, fisik 98%"
                                className={`mt-1 ${inputClass}`}
                            />
                        </div>
                    </div>

                    {/* Kelengkapan Paket (isi_paket) */}
                    <div>
                        <label className={labelClass}>
                            Kelengkapan Isi Paket (Opsional)
                        </label>
                        <div className="mt-1 flex gap-2">
                            <input
                                type="text"
                                value={bundleDraft}
                                onChange={(e) => setBundleDraft(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddBundleItem();
                                    }
                                }}
                                placeholder="Ketik item kelengkapan (misal: 2x Baterai NP-FW50), lalu tekan +"
                                className={inputClass}
                            />
                            <button
                                type="button"
                                onClick={handleAddBundleItem}
                                aria-label="Tambah kelengkapan"
                                className="flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-orange-600 px-3.5 text-white transition-colors hover:bg-orange-500"
                            >
                                <Plus className="h-4 w-4" />
                            </button>
                        </div>

                        {isiPaket.length > 0 && (
                            <div
                                className={`mt-2 divide-y rounded-xl border ${
                                    isDark
                                        ? 'divide-white/8 border-white/10 bg-[#1a1715]'
                                        : 'divide-stone-200 border-stone-200 bg-white'
                                }`}
                            >
                                {isiPaket.map((pkg, idx) => (
                                    <div
                                        key={`${pkg}-${idx}`}
                                        className="flex items-center justify-between px-3 py-1.5 text-xs"
                                    >
                                        <span className="font-medium">
                                            {idx + 1}. {pkg}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleRemoveBundleItem(idx)
                                            }
                                            className="cursor-pointer text-neutral-400 hover:text-rose-500"
                                            aria-label="Hapus item paket"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer Submit */}
                    <div
                        className={`flex items-center justify-end gap-2.5 border-t pt-3 ${
                            isDark ? 'border-white/10' : 'border-stone-200'
                        }`}
                    >
                        <button
                            type="button"
                            onClick={triggerAnimatedClose}
                            disabled={isSaving}
                            className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
                                isDark
                                    ? 'border-white/12 text-neutral-300 hover:bg-white/5'
                                    : 'border-stone-300 text-stone-700 hover:bg-stone-100'
                            }`}
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="flex cursor-pointer items-center gap-2 rounded-xl bg-orange-600 px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-500 disabled:opacity-60"
                        >
                            {isSaving && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            )}
                            <span>
                                {isSaving
                                    ? 'Menyimpan...'
                                    : editingCamera
                                      ? 'Simpan Perubahan'
                                      : 'Tambah ke Katalog'}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}
