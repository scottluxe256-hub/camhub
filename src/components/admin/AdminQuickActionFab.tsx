import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, UserPlus, FileDown, X } from 'lucide-react';
import AdminBookingModal from './AdminBookingModal';
import AdminScannerModal from './AdminScannerModal';
import AdminPdfExportModal from './AdminPdfExportModal';
import { useQuickActionFab } from '../../logics/admin/useQuickActionFab';

interface AdminQuickActionFabProps {
    isDark: boolean;
    isLocked?: boolean;
}

const RADIAL_ACTIONS = [
    {
        id: 'scanner' as const,
        label: 'Scan QR',
        icon: QrCode,
        offset: { x: -92, y: -6 },
        morphDelay: '0s',
    },
    {
        id: 'manual-booking' as const,
        label: 'Pinjam Manual',
        icon: UserPlus,
        offset: { x: -70, y: -70 },
        morphDelay: '-4.4s',
    },
    {
        id: 'pdf-export' as const,
        label: 'Cetak PDF',
        icon: FileDown,
        offset: { x: -6, y: -94 },
        morphDelay: '-2.2s',
    },
];

export default function AdminQuickActionFab({
    isDark,
    isLocked = false,
}: AdminQuickActionFabProps) {
    const fab = useQuickActionFab(isLocked);

    if (isLocked || typeof document === 'undefined') return null;

    const fabNode = (
        <>
            <style>{`
                @keyframes studioCoronaOutward {
                    0% {
                        opacity: 0;
                        transform: translate3d(0, 0, 0) scale(0.86);
                    }
                    22% {
                        opacity: 0.95;
                    }
                    100% {
                        opacity: 0;
                        transform: translate3d(0, 0, 0) scale(1.48);
                    }
                }
                @keyframes studioFabIconCrossfade {
                    0% {
                        opacity: 0;
                        transform: scale(0.85);
                    }
                    7% {
                        opacity: 1;
                        transform: scale(1);
                    }
                    33.33% {
                        opacity: 1;
                        transform: scale(1);
                    }
                    40.33% {
                        opacity: 0;
                        transform: scale(0.85);
                    }
                    100% {
                        opacity: 0;
                        transform: scale(0.85);
                    }
                }
                .studio-corona-wave-1 {
                    animation: studioCoronaOutward 3.3s cubic-bezier(0.16, 1, 0.3, 1) infinite;
                    will-change: transform, opacity;
                }
                .studio-corona-wave-2 {
                    animation: studioCoronaOutward 3.3s cubic-bezier(0.16, 1, 0.3, 1) -1.1s infinite;
                    will-change: transform, opacity;
                }
                .studio-corona-wave-3 {
                    animation: studioCoronaOutward 3.3s cubic-bezier(0.16, 1, 0.3, 1) -2.2s infinite;
                    will-change: transform, opacity;
                }
                .studio-fab-morph-icon {
                    animation: studioFabIconCrossfade 6.6s ease-in-out infinite;
                    will-change: opacity, transform;
                }
            `}</style>

            {/* BACKDROP REDUP TIPIS SAAT EMOTE WHEEL TERBUKA */}
            <AnimatePresence>
                {fab.isOpen && (
                    <motion.div
                        key="fab-radial-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.14 }}
                        onClick={fab.closeMenu}
                        className="fixed inset-0 z-40 bg-black/30"
                    />
                )}
            </AnimatePresence>

            {/* POJOK KANAN BAWAH: z-[35] saat diam agar berada di bawah layar PIN */}
            <div
                className={`pointer-events-none fixed bottom-5 right-5 sm:bottom-7 sm:right-7 ${
                    fab.isOpen ? 'z-50' : 'z-[35]'
                }`}
            >
                <div className="relative flex h-14 w-14 items-center justify-center">
                    {/* 3 TOMBOL SATELIT RADIAL */}
                    <AnimatePresence>
                        {fab.isOpen &&
                            RADIAL_ACTIONS.map((action, idx) => {
                                const Icon = action.icon;
                                return (
                                    <motion.button
                                        key={action.id}
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            fab.openActionModal(action.id);
                                        }}
                                        initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                                        animate={{
                                            x: action.offset.x,
                                            y: action.offset.y,
                                            scale: 1,
                                            opacity: 1,
                                        }}
                                        exit={{
                                            x: 0,
                                            y: 0,
                                            scale: 0.3,
                                            opacity: 0,
                                            transition: {
                                                duration: 0.12,
                                                ease: [0.4, 0, 1, 1],
                                            },
                                        }}
                                        transition={{
                                            type: 'spring',
                                            stiffness: 460,
                                            damping: 26,
                                            delay: idx * 0.025,
                                        }}
                                        whileTap={{ scale: 0.92 }}
                                        className="pointer-events-auto absolute z-20 flex cursor-pointer touch-manipulation flex-col items-center gap-1 select-none"
                                    >
                                        <span
                                            className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                                                isDark
                                                    ? 'border-orange-500/45 bg-[#181412] text-orange-400 hover:bg-orange-500 hover:text-white'
                                                    : 'border-orange-500/40 bg-white text-orange-600 hover:bg-orange-600 hover:text-white'
                                            }`}
                                        >
                                            <Icon className="h-4.5 w-4.5" />
                                        </span>

                                        <span
                                            className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold tracking-tight ${
                                                isDark
                                                    ? 'bg-[#181412] text-neutral-200 ring-1 ring-white/10'
                                                    : 'bg-white text-stone-800 ring-1 ring-stone-200'
                                            }`}
                                        >
                                            {action.label}
                                        </span>
                                    </motion.button>
                                );
                            })}
                    </AnimatePresence>

                    {/* 3 GELOMBANG KORONA ASAP/API MEMANCAR KELUAR 360° */}
                    {(['studio-corona-wave-1', 'studio-corona-wave-2', 'studio-corona-wave-3'] as const).map(
                        (waveClass, idx) => (
                            <svg
                                key={waveClass}
                                aria-hidden="true"
                                viewBox="0 0 120 120"
                                className={`${waveClass} pointer-events-none absolute -inset-5 z-10 h-24 w-24`}
                            >
                                <defs>
                                    <radialGradient id={`studioCoronaGrad-${idx}`} cx="50%" cy="50%" r="50%">
                                        <stop
                                            offset="44%"
                                            stopColor={isDark ? '#f97316' : '#ea580c'}
                                            stopOpacity={isDark ? '0.45' : '0.32'}
                                        />
                                        <stop
                                            offset="64%"
                                            stopColor={isDark ? '#fb923c' : '#f97316'}
                                            stopOpacity={isDark ? '0.2' : '0.14'}
                                        />
                                        <stop
                                            offset="82%"
                                            stopColor="#fdba74"
                                            stopOpacity={isDark ? '0.06' : '0.04'}
                                        />
                                        <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
                                    </radialGradient>
                                </defs>
                                <circle cx="60" cy="60" r="60" fill={`url(#studioCoronaGrad-${idx})`} />
                            </svg>
                        )
                    )}

                    {/* TOMBOL UTAMA */}
                    <button
                        type="button"
                        data-studio-fab-trigger
                        onClick={(e) => {
                            e.stopPropagation();
                            fab.toggleMenu();
                        }}
                        aria-label={fab.isOpen ? 'Tutup aksi cepat' : 'Buka aksi cepat'}
                        aria-expanded={fab.isOpen}
                        className={`pointer-events-auto relative z-30 flex h-14 w-14 cursor-pointer touch-manipulation items-center justify-center rounded-full border transition-colors duration-150 active:scale-95 select-none ${
                            isDark
                                ? 'border-orange-500/55 bg-[#171311] text-orange-400 hover:border-orange-400/85'
                                : 'border-orange-500/50 bg-white text-orange-600 hover:border-orange-500/85'
                        }`}
                    >
                        {fab.isOpen ? (
                            <X className="h-5 w-5" />
                        ) : (
                            <div className="pointer-events-none relative h-5 w-5">
                                {RADIAL_ACTIONS.map((action) => {
                                    const Icon = action.icon;
                                    return (
                                        <span
                                            key={action.id}
                                            style={{ animationDelay: action.morphDelay }}
                                            className="studio-fab-morph-icon absolute inset-0 flex items-center justify-center"
                                        >
                                            <Icon className="h-5 w-5" />
                                        </span>
                                    );
                                })}
                            </div>
                        )}
                    </button>
                </div>
            </div>

            {/* HANYA MOUNT MODAL YANG SEDANG AKTIF */}
            {fab.activeModal === 'scanner' && (
                <AdminScannerModal
                    isOpen={true}
                    onClose={fab.closeActionModal}
                    isDark={isDark}
                />
            )}

            {fab.activeModal === 'manual-booking' && (
                <AdminBookingModal
                    isOpen={true}
                    onClose={fab.closeActionModal}
                    isDark={isDark}
                />
            )}

            {fab.activeModal === 'pdf-export' && (
                <AdminPdfExportModal
                    isOpen={true}
                    onClose={fab.closeActionModal}
                    isDark={isDark}
                />
            )}
        </>
    );

    return createPortal(fabNode, document.body);
}
