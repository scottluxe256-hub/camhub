import { lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, UserPlus, FileDown, X } from 'lucide-react';
import { useQuickActionFab } from '../../logics/admin/useQuickActionFab';

const AdminBookingModal = lazy(() => import('./AdminBookingModal'));
const AdminScannerModal = lazy(() => import('./AdminScannerModal'));
const AdminPdfExportModal = lazy(() => import('./AdminPdfExportModal'));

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

    const gradientId = isDark ? 'fab-gaussian-orange-dark' : 'fab-gaussian-orange-light';

    const fabNode = (
        <>
            <style>{`
                @keyframes studioStarTwinkle {
                    0%, 100% {
                        opacity: 1;
                    }
                    24% {
                        opacity: 0.58;
                    }
                    48% {
                        opacity: 0.94;
                    }
                    72% {
                        opacity: 0.54;
                    }
                    88% {
                        opacity: 0.96;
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
                    animation: studioStarTwinkle 2.8s ease-in-out infinite;
                    will-change: opacity;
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

                    {/* CAHAYA TIPIS 8PX DENGAN KURVA GAUSSIAN SVG (PINGGIRAN KABUR HALUS, 60/120FPS) */}
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 100 100"
                        className="studio-corona-wave-1 pointer-events-none absolute -inset-2 z-10 h-[72px] w-[72px] overflow-visible"
                    >
                        <defs>
                            <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
                                <stop
                                    offset="72%"
                                    stopColor={isDark ? '#fb923c' : '#f97316'}
                                    stopOpacity={isDark ? '0.84' : '0.70'}
                                />
                                <stop
                                    offset="78%"
                                    stopColor="#f97316"
                                    stopOpacity={isDark ? '0.68' : '0.54'}
                                />
                                <stop
                                    offset="83%"
                                    stopColor="#f97316"
                                    stopOpacity={isDark ? '0.44' : '0.34'}
                                />
                                <stop
                                    offset="88%"
                                    stopColor="#ea580c"
                                    stopOpacity={isDark ? '0.24' : '0.18'}
                                />
                                <stop
                                    offset="93%"
                                    stopColor="#ea580c"
                                    stopOpacity={isDark ? '0.09' : '0.06'}
                                />
                                <stop
                                    offset="97%"
                                    stopColor="#ea580c"
                                    stopOpacity={isDark ? '0.02' : '0.015'}
                                />
                                <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
                            </radialGradient>
                        </defs>
                        <circle cx="50" cy="50" r="50" fill={`url(#${gradientId})`} />
                    </svg>

                    {/* TOMBOL UTAMA DENGAN BORDER STATIS TEGAS */}
                    <button
                        type="button"
                        data-studio-fab-trigger
                        onClick={(e) => {
                            e.stopPropagation();
                            fab.toggleMenu();
                        }}
                        aria-label={fab.isOpen ? 'Tutup aksi cepat' : 'Buka aksi cepat'}
                        aria-expanded={fab.isOpen}
                        className={`pointer-events-auto relative z-30 flex h-14 w-14 cursor-pointer touch-manipulation items-center justify-center rounded-full border-[1.5px] transition-colors duration-150 active:scale-95 select-none ${
                            isDark
                                ? 'border-orange-400 bg-[#141110] text-orange-400 hover:border-orange-300'
                                : 'border-orange-500 bg-white text-orange-600 hover:border-orange-600'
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

            {/* HANYA MOUNT MODAL YANG SEDANG AKTIF (LAZY LOADED) */}
            <Suspense fallback={null}>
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
            </Suspense>
        </>
    );

    return createPortal(fabNode, document.body);
}
