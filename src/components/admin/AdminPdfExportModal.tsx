import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, FileDown, Loader2, AlertCircle } from 'lucide-react';
import { useAdminPdfExport } from '../../logics/admin/useAdminPdfExport';
import { useGenieModalOrigin } from '../../logics/admin/useGenieModalOrigin';

interface AdminPdfExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    isDark: boolean;
}

export default function AdminPdfExportModal({
    isOpen,
    onClose,
    isDark,
}: AdminPdfExportModalProps) {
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

    useEffect(() => {
        if (!isOpen) return;

        const forceCloseImmediately = () => {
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
    }, [isOpen, requestClose, onClose]);

    const pdf = useAdminPdfExport();
    const genieVars = useGenieModalOrigin(isOpen, 'fab-bottom-right');

    if (!isOpen || typeof document === 'undefined') return null;

    const modalNode = (
        <>
            <div
                onClick={requestClose}
                className={`studio-pdf-backdrop fixed inset-0 z-[45] flex items-center justify-center bg-black/50 p-3.5 sm:p-5 ${
                    isClosing ? 'is-closing' : ''
                }`}
            >
                <div
                    onClick={(e) => e.stopPropagation()}
                    style={genieVars}
                    className={`studio-pdf-fan-modal w-full max-w-md overflow-hidden rounded-[1.85rem] border p-5 ${
                        isClosing ? 'is-closing' : ''
                    } ${
                        isDark
                            ? 'border-white/10 bg-[#141211] text-neutral-100'
                            : 'border-stone-300/85 bg-[#f6f5f3] text-stone-900'
                    }`}
                >
                    <div className="studio-pdf-inner">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <FileDown
                                    className={`h-5 w-5 ${
                                        isDark ? 'text-amber-400' : 'text-orange-600'
                                    }`}
                                />
                                <div>
                                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold sm:text-base">
                                        Cetak Laporan PDF
                                    </h3>
                                    <p className="text-[11px] opacity-65">
                                        Rekap peminjaman peralatan studio siap simpan ke PDF
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={requestClose}
                                className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                                    isDark
                                        ? 'border-white/12 text-neutral-400 hover:text-white'
                                        : 'border-stone-300 text-stone-500 hover:text-stone-900'
                                }`}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {pdf.errorText && (
                            <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-bold text-rose-400">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                <span>{pdf.errorText}</span>
                            </div>
                        )}

                        {/* Pilih Periode */}
                        <div className="mt-4">
                            <label className="block text-[10.5px] font-bold uppercase tracking-wider opacity-70">
                                Periode Laporan
                            </label>
                            <div className="mt-2 grid grid-cols-2 gap-2">
                                {(
                                    [
                                        { id: 'today', label: 'Hari Ini' },
                                        { id: 'week', label: '7 Hari Terakhir' },
                                        { id: 'month', label: 'Bulan Ini' },
                                        { id: 'all', label: 'Semua Riwayat' },
                                    ] as const
                                ).map((item) => {
                                    const active = pdf.period === item.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => pdf.setPeriod(item.id)}
                                            className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                                                active
                                                    ? isDark
                                                        ? 'border-orange-500 bg-orange-500 text-white'
                                                        : 'border-orange-600 bg-orange-600 text-white'
                                                    : isDark
                                                      ? 'border-white/12 bg-black/35 text-neutral-300 hover:border-white/25'
                                                      : 'border-stone-300 bg-white text-stone-700 hover:border-stone-400'
                                            }`}
                                        >
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Filter Status */}
                        <div className="mt-4">
                            <label className="block text-[10.5px] font-bold uppercase tracking-wider opacity-70">
                                Filter Status
                            </label>
                            <div className="mt-2 grid grid-cols-2 gap-2">
                                {(
                                    [
                                        { id: 'ALL', label: 'Semua Status' },
                                        { id: 'Returned', label: 'Sudah Kembali' },
                                        { id: 'Approved', label: 'Sedang Dipinjam' },
                                        { id: 'Pending', label: 'Menunggu ACC' },
                                    ] as const
                                ).map((st) => {
                                    const active = pdf.statusFilter === st.id;
                                    return (
                                        <button
                                            key={st.id}
                                            type="button"
                                            onClick={() => pdf.setStatusFilter(st.id)}
                                            className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                                                active
                                                    ? isDark
                                                        ? 'border-amber-400/70 bg-amber-400/15 text-amber-300'
                                                        : 'border-orange-500 bg-orange-50 text-orange-700'
                                                    : isDark
                                                      ? 'border-white/12 bg-black/35 text-neutral-300 hover:border-white/25'
                                                      : 'border-stone-300 bg-white text-stone-700 hover:border-stone-400'
                                            }`}
                                        >
                                            {st.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Tombol Cetak */}
                        <div className="mt-5 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={requestClose}
                                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                                    isDark
                                        ? 'border-white/12 text-neutral-300 hover:bg-white/[0.04]'
                                        : 'border-stone-300 text-stone-700 hover:bg-stone-200/60'
                                }`}
                            >
                                Tutup
                            </button>

                            <button
                                type="button"
                                disabled={pdf.isGenerating}
                                onClick={() => void pdf.handlePrintPdf()}
                                className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors active:scale-95 disabled:opacity-50 ${
                                    isDark
                                        ? 'bg-orange-500 hover:bg-orange-400'
                                        : 'bg-orange-600 hover:bg-orange-500'
                                }`}
                            >
                                {pdf.isGenerating ? (
                                    <>
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        <span>Menyiapkan...</span>
                                    </>
                                ) : (
                                    <>
                                        <FileDown className="h-3.5 w-3.5" />
                                        <span>Download PDF</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );

    return createPortal(modalNode, document.body);
}
