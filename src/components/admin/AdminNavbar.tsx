import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Moon,
    Sun,
    X,
    SlidersHorizontal,
    DoorOpen,
    Coffee,
    DoorClosed,
} from 'lucide-react';
import AdminQuickActionFab from './AdminQuickActionFab';
import AdminScheduleQuickModal from './AdminScheduleQuickModal';
import { useNavbarAuthProfile } from '../../logics/navbar';
import { ADMIN_NAV_ITEMS, type AdminTabId } from '../../logics/admin';
import { useStudioSchedule } from '../../logics/admin/useAdminNavigation';
import type { GenieAnchorTarget } from '../../logics/admin/useGenieModalOrigin';

const AdminProfileModal = lazy(() => import('./AdminProfileModal'));

interface AdminNavbarProps {
    activeTab: AdminTabId;
    onTabChange: (tab: AdminTabId) => void;
    isDark: boolean;
    onToggleTheme: () => void;
    isProfileModalOpen: boolean;
    onOpenProfileModal: () => void;
    onCloseProfileModal: () => void;
}

const RADIAL_OFFSETS: ReadonlyArray<{ x: number; y: number }> = [
    { x: -88, y: 44 },
    { x: -34, y: 86 },
    { x: 34, y: 86 },
    { x: 88, y: 44 },
];

const MATTE_GRAIN_DARK = `url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.045'/%3E%3C/svg%3E")`;
const MATTE_GRAIN_LIGHT = `url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E")`;
const NAV_RING_GRADIENT =
    'conic-gradient(from 0deg, #f97316 0%, #fb923c 4%, #facc15 9%, #fde047 16%, #fef08a 21.5%, #fef9c3 23.8%, #ffffff 25%, #fef9c3 26.2%, #fef08a 28.5%, #fde047 34%, #facc15 41%, #fb923c 46%, #f97316 50%, #fb923c 54%, #facc15 59%, #fde047 66%, #fef08a 71.5%, #fef9c3 73.8%, #ffffff 75%, #fef9c3 76.2%, #fef08a 78.5%, #fde047 84%, #facc15 91%, #fb923c 96%, #f97316 100%)';

export default function AdminNavbar({
    activeTab,
    onTabChange,
    isDark,
    onToggleTheme,
    isProfileModalOpen,
    onOpenProfileModal,
    onCloseProfileModal,
}: AdminNavbarProps) {
    const {
        userId,
        userEmail,
        profileData,
        imageError,
        setImageError,
        imageLoaded,
        setImageLoaded,
        optimizedAvatarUrl,
        activeAvatarFrame,
        handleProfileUpdate,
    } = useNavbarAuthProfile();

    const { schedule, telemetry, isSaving, saveSchedule } = useStudioSchedule();

    const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
    const [scheduleOrigin, setScheduleOrigin] =
        useState<GenieAnchorTarget>('schedule-top-left');
    const [isRadialOpen, setIsRadialOpen] = useState(false);

    const openScheduleFrom = useCallback((origin: GenieAnchorTarget) => {
        setScheduleOrigin(origin);
        setIsScheduleModalOpen(true);
    }, []);

    useEffect(() => {
        if (!isRadialOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsRadialOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isRadialOpen]);

    const firstName = profileData?.nama_lengkap
        ? profileData.nama_lengkap.split(' ')[0]
        : (userEmail || 'Admin').split('@')[0];

    const avatarInitial = (profileData?.nama_lengkap || userEmail || 'A').charAt(0);
    const matteGrain = isDark ? MATTE_GRAIN_DARK : MATTE_GRAIN_LIGHT;
    const navItems = ADMIN_NAV_ITEMS.map((item) =>
        item.id === 'students' ? { ...item, name: 'Member' } : item
    );
    const navCycleSec = navItems.length * 2.4;


    const navbarNode = (
        <>
            <style>{`
                @keyframes studioNavIconMorph {
                    0% { opacity: 0; transform: scale(0.86); }
                    6% { opacity: 1; transform: scale(1); }
                    25% { opacity: 1; transform: scale(1); }
                    31% { opacity: 0; transform: scale(0.86); }
                    100% { opacity: 0; transform: scale(0.86); }
                }
                .studio-nav-morph-icon {
                    animation: studioNavIconMorph ${navCycleSec}s ease-in-out infinite;
                    will-change: opacity, transform;
                }
            `}</style>

            {/* BACKDROP REDUP TIPIS SAAT RADIAL WHEEL TERBUKA DI MODE POTRET */}
            <AnimatePresence>
                {isRadialOpen && (
                    <motion.div
                        key="admin-radial-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        onClick={() => setIsRadialOpen(false)}
                        className="fixed inset-0 z-30 bg-black/35 md:hidden"
                    />
                )}
            </AnimatePresence>

            {/* FLOATING 3-ZONE COMMAND NAVBAR (MATTE TEXTURE + CINCIN CAHAYA BERPUTAR) */}
            <div className="pointer-events-none fixed inset-x-0 top-3.5 z-40 sm:top-4">
                <header
                    data-camhub-admin-navbar
                    className="mx-auto grid max-w-[1640px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-5 md:gap-3 lg:px-8"
                >
                    {/* ZONA 1 (KIRI): BRAND & KAPSUL MATTE JADWAL LAB */}
                    <div className="pointer-events-auto ml-[2vw] flex items-center gap-2 justify-self-start sm:gap-2.5">
                        <img
                            src="/logo.webp"
                            alt="Logo Studio Hub"
                            className="h-8 w-8 shrink-0 object-contain drop-shadow-[0_2px_8px_rgba(234,88,12,0.28)] sm:h-9 sm:w-9"
                        />

                        <div className="flex shrink-0 flex-col leading-none">
                            <span className="whitespace-nowrap font-['Outfit',sans-serif] text-sm font-extrabold tracking-tight sm:text-base">
                                <span className={isDark ? 'text-white' : 'text-stone-900'}>
                                    Studio{' '}
                                </span>
                                <span
                                    className={
                                        isDark ? 'text-orange-500' : 'text-orange-600'
                                    }
                                >
                                    Hub
                                </span>
                            </span>
                            <span
                                className={`mt-0.5 whitespace-nowrap text-[8.5px] font-bold uppercase tracking-[0.13em] sm:text-[9.5px] sm:tracking-[0.15em] ${
                                    isDark ? 'text-neutral-400' : 'text-stone-500'
                                }`}
                            >
                                Command Center
                            </span>
                        </div>

                        <button
                            type="button"
                            data-studio-schedule-trigger
                            onClick={() => openScheduleFrom('schedule-top-left')}
                            title="Atur Jadwal & Status Lab"
                            style={{ backgroundImage: matteGrain }}
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 active:scale-95 sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3 sm:py-1.5 ${
                                isDark
                                    ? 'border-white/12 bg-[#161312]/90 text-neutral-100 hover:border-orange-500/60'
                                    : 'border-stone-300/90 bg-[#f7f5f2]/90 text-stone-900 hover:border-orange-500/75'
                            }`}
                        >
                            <SlidersHorizontal
                                className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                                    telemetry.isTempClosedToday
                                        ? 'text-rose-500'
                                        : isDark
                                          ? 'text-amber-400'
                                          : 'text-orange-600'
                                }`}
                            />
                            <span className="hidden whitespace-nowrap text-xs font-semibold sm:inline">
                                Jadwal Lab
                            </span>
                        </button>
                    </div>

                    {/* ZONA 2 (TENGAH) */}
                    <div className="relative flex items-center justify-center justify-self-center">
                        {/* VERSI MODE POTRET */}
                        <div className="relative flex items-center justify-center md:hidden">
                            <AnimatePresence>
                                {isRadialOpen &&
                                    navItems.map((item, idx) => {
                                        const Icon = item.icon;
                                        const isActive = activeTab === item.id;
                                        const target = RADIAL_OFFSETS[idx] ?? { x: 0, y: 76 };

                                        return (
                                            <motion.button
                                                key={item.id}
                                                type="button"
                                                onClick={() => {
                                                    onTabChange(item.id);
                                                    setIsRadialOpen(false);
                                                }}
                                                initial={{ x: 0, y: 0, scale: 0.2, opacity: 0 }}
                                                animate={{
                                                    x: target.x,
                                                    y: target.y,
                                                    scale: 1,
                                                    opacity: 1,
                                                }}
                                                exit={{
                                                    x: 0,
                                                    y: 0,
                                                    scale: 0.2,
                                                    opacity: 0,
                                                    transition: {
                                                        duration: 0.14,
                                                        ease: [0.4, 0, 1, 1],
                                                    },
                                                }}
                                                transition={{
                                                    type: 'spring',
                                                    stiffness: 440,
                                                    damping: 25,
                                                    delay: idx * 0.03,
                                                }}
                                                whileTap={{ scale: 0.9 }}
                                                className="pointer-events-auto absolute z-20 flex flex-col items-center gap-1"
                                            >
                                                <span
                                                    className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                                                        isActive
                                                            ? 'border-orange-400 bg-orange-500 text-white'
                                                            : isDark
                                                              ? 'border-white/15 bg-[#181412] text-neutral-200 hover:border-orange-500/60 hover:text-orange-400'
                                                              : 'border-stone-300 bg-white text-stone-800 hover:border-orange-500/60 hover:text-orange-600'
                                                    }`}
                                                >
                                                    <Icon className="h-4.5 w-4.5" />
                                                </span>

                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-tight ${
                                                        isActive
                                                            ? 'bg-orange-500 text-white'
                                                            : isDark
                                                              ? 'bg-[#181412] text-neutral-200 ring-1 ring-white/10'
                                                              : 'bg-white text-stone-800 ring-1 ring-stone-200'
                                                    }`}
                                                >
                                                    {item.name}
                                                </span>
                                            </motion.button>
                                        );
                                    })}
                            </AnimatePresence>

                            <motion.button
                                type="button"
                                onClick={() => setIsRadialOpen((prev) => !prev)}
                                animate={{ scale: isRadialOpen ? 1.08 : 1 }}
                                whileTap={{ scale: 0.92 }}
                                transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                                aria-label={isRadialOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                                aria-expanded={isRadialOpen}
                                className="pointer-events-auto relative z-30 flex h-11 w-11 items-center justify-center rounded-full"
                            >
                                {/* Permukaan Matte Semi-Transparan + Grain */}
                                <div
                                    aria-hidden="true"
                                    style={{ backgroundImage: matteGrain }}
                                    className={`pointer-events-none absolute inset-[1px] overflow-hidden rounded-full transition-colors duration-200 ${
                                        isDark
                                            ? 'bg-[#161312]/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.16),inset_0_-1px_1px_rgba(0,0,0,0.5)]'
                                            : 'bg-[#f7f5f2]/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),inset_0_-1px_1px_rgba(28,25,23,0.08)]'
                                    }`}
                                />

                                {/* Cincin Cahaya Conic Berputar */}
                                <div
                                    aria-hidden="true"
                                    style={{
                                        padding: '2px',
                                        WebkitMask:
                                            'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                        WebkitMaskComposite: 'xor',
                                        maskComposite: 'exclude',
                                    }}
                                    className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-full"
                                >
                                    <motion.div
                                        animate={{ rotate: 360 }}
                                        transition={{
                                            duration: 9,
                                            repeat: Infinity,
                                            ease: 'linear',
                                        }}
                                        style={{ background: NAV_RING_GRADIENT }}
                                        className="absolute left-1/2 top-1/2 aspect-square w-[120px] -translate-x-1/2 -translate-y-1/2"
                                    />
                                </div>

                                <div
                                    className={`relative z-10 h-4.5 w-4.5 ${
                                        isDark ? 'text-orange-400' : 'text-orange-600'
                                    }`}
                                >
                                    {isRadialOpen ? (
                                        <span className="flex h-full w-full items-center justify-center">
                                            <X className="h-4.5 w-4.5" />
                                        </span>
                                    ) : (
                                        <div className="pointer-events-none relative h-4.5 w-4.5">
                                            {navItems.map((item, idx) => {
                                                const Icon = item.icon;
                                                return (
                                                    <span
                                                        key={item.id}
                                                        style={{ animationDelay: `${-idx * 2.4}s` }}
                                                        className="studio-nav-morph-icon absolute inset-0 flex items-center justify-center"
                                                    >
                                                        <Icon className="h-4.5 w-4.5" />
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </motion.button>
                        </div>

                        {/* VERSI MODE LANSKAP / DESKTOP */}
                        <div className="pointer-events-auto relative hidden h-[48px] items-center justify-center rounded-full px-2.5 py-[6px] md:flex">
                            <div
                                aria-hidden="true"
                                style={{ backgroundImage: matteGrain }}
                                className={`pointer-events-none absolute inset-[1px] overflow-hidden rounded-full transition-colors duration-200 ${
                                    isDark
                                        ? 'bg-[#161312]/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.16),inset_0_-1px_1px_rgba(0,0,0,0.45)]'
                                        : 'bg-[#f7f5f2]/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),inset_0_-1px_1px_rgba(28,25,23,0.08)]'
                                }`}
                            />

                            <div
                                aria-hidden="true"
                                style={{
                                    padding: '2px',
                                    WebkitMask:
                                        'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                    WebkitMaskComposite: 'xor',
                                    maskComposite: 'exclude',
                                }}
                                className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-full"
                            >
                                <motion.div
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
                                    style={{ background: NAV_RING_GRADIENT }}
                                    className="absolute left-1/2 top-1/2 aspect-square w-[900px] -translate-x-1/2 -translate-y-1/2"
                                />
                            </div>

                            <nav className="relative z-10 flex items-center justify-center gap-1.5">
                                {navItems.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = activeTab === item.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => onTabChange(item.id)}
                                            className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                                                isActive
                                                    ? isDark
                                                        ? 'text-orange-400'
                                                        : 'text-orange-600'
                                                    : isDark
                                                      ? 'text-neutral-300 hover:text-white'
                                                      : 'text-stone-800 hover:text-orange-600'
                                            }`}
                                        >
                                            {isActive && (
                                                <motion.span
                                                    layoutId="admin-island-active-pill"
                                                    transition={{
                                                        duration: 0.28,
                                                        ease: [0.22, 1, 0.36, 1],
                                                    }}
                                                    className={`absolute inset-0 -z-10 rounded-full ring-1 ${
                                                        isDark
                                                            ? 'bg-[#221d1a] ring-orange-500/45'
                                                            : 'bg-white ring-orange-500/35'
                                                    }`}
                                                />
                                            )}
                                            <Icon className="h-3.5 w-3.5 shrink-0" />
                                            <span>{item.name}</span>
                                        </button>
                                    );
                                })}
                            </nav>
                        </div>
                    </div>

                     {/* ZONA 3 (KANAN): STATUS + JAM REAL-TIME, TEMA & PROFIL ADMIN */}
                    <div
                        style={{ backgroundImage: matteGrain }}
                        className={`pointer-events-auto flex items-center gap-1.5 justify-self-end rounded-full border p-1.5 sm:gap-2 ${
                            isDark
                                ? 'border-white/12 bg-[#161312]/90'
                                : 'border-stone-300/90 bg-[#f7f5f2]/90'
                        }`}
                    >
                    <button
                        type="button"
                        data-studio-schedule-right-trigger
                        onClick={() => openScheduleFrom('schedule-top-right')}
                        title="Klik untuk ubah jadwal operasional lab"
                        className="flex items-center gap-1.5 pl-2 pr-0.5 text-left opacity-90 transition-opacity hover:opacity-100"
                    >
                            {telemetry.status === 'buka' && (
                                <DoorOpen className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            )}
                            {telemetry.status === 'istirahat' && (
                                <Coffee className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            )}
                            {telemetry.status === 'tutup' && (
                                <DoorClosed className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                            )}

                            <div className="flex items-center gap-1 font-['Space_Grotesk',sans-serif] text-[11px] font-bold tabular-nums">
                                <span
                                    className={`hidden sm:inline ${
                                        telemetry.status === 'buka'
                                            ? isDark
                                                ? 'text-emerald-400'
                                                : 'text-emerald-600'
                                            : telemetry.status === 'istirahat'
                                              ? isDark
                                                  ? 'text-amber-400'
                                                  : 'text-amber-600'
                                              : isDark
                                                ? 'text-rose-400'
                                                : 'text-rose-600'
                                    }`}
                                >
                                    {telemetry.label}
                                </span>
                                <span
                                    className={`hidden sm:inline ${
                                        isDark ? 'text-neutral-600' : 'text-stone-300'
                                    }`}
                                >
                                    •
                                </span>
                                <span
                                    className={isDark ? 'text-neutral-200' : 'text-stone-800'}
                                >
                                    {telemetry.clockText}
                                </span>
                            </div>
                        </button>

                        <div
                            className={`h-4 w-[1px] shrink-0 ${
                                isDark ? 'bg-white/15' : 'bg-stone-900/15'
                            }`}
                        />

                        <motion.button
                            type="button"
                            onClick={onToggleTheme}
                            whileTap={{ scale: 0.9 }}
                            aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
                            title={isDark ? 'Mode Terang' : 'Mode Gelap'}
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 sm:h-8.5 sm:w-8.5 ${
                                isDark
                                    ? 'border-white/15 bg-[#1f1b18] text-amber-400 hover:border-orange-500/60'
                                    : 'border-amber-400/55 bg-white text-stone-900 hover:border-orange-500/80 hover:text-orange-600'
                            }`}
                        >
                            {isDark ? (
                                <Sun className="h-4 w-4" />
                            ) : (
                                <Moon className="h-4 w-4" />
                            )}
                        </motion.button>

                        <div
                            className={`h-4 w-[1px] shrink-0 ${
                                isDark ? 'bg-white/15' : 'bg-stone-900/15'
                            }`}
                        />

                        <button
                            type="button"
                            data-studio-profile-trigger
                            onClick={onOpenProfileModal}
                            title="Profil Admin"
                            className={`flex shrink-0 items-center rounded-full transition-colors active:scale-95 ${
                                isDark
                                    ? 'bg-transparent p-0 sm:gap-2 sm:border sm:border-white/15 sm:bg-[#1f1b18] sm:py-0.5 sm:pl-0.5 sm:pr-3 sm:hover:border-orange-500/60'
                                    : 'bg-transparent p-0 sm:gap-2 sm:border sm:border-amber-400/55 sm:bg-white sm:py-0.5 sm:pl-0.5 sm:pr-3 sm:hover:border-orange-500/80'
                            }`}
                        >
                            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full p-[2px] sm:h-7 sm:w-7">
                                <motion.div
                                    animate={
                                        activeAvatarFrame.isAnimated
                                            ? { rotate: 360 }
                                            : { rotate: 0 }
                                    }
                                    transition={
                                        activeAvatarFrame.isAnimated
                                            ? { duration: 5, repeat: Infinity, ease: 'linear' }
                                            : { duration: 0.2 }
                                    }
                                    style={{ background: activeAvatarFrame.background }}
                                    className="absolute inset-0 rounded-full"
                                />

                                <div className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-orange-100 text-[11px] font-bold uppercase text-orange-700 sm:text-xs">
                                    <span>{avatarInitial}</span>
                                    {optimizedAvatarUrl && !imageError && (
                                        <img
                                            src={optimizedAvatarUrl}
                                            alt="Avatar Admin"
                                            decoding="async"
                                            onLoad={() => setImageLoaded(true)}
                                            onError={() => setImageError(true)}
                                            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
                                                imageLoaded ? 'opacity-100' : 'opacity-0'
                                            }`}
                                        />
                                    )}
                                </div>
                            </div>

                            <span
                                className={`hidden max-w-[100px] truncate text-xs font-semibold capitalize sm:inline ${
                                    isDark ? 'text-neutral-100' : 'text-stone-900'
                                }`}
                            >
                                {firstName}
                            </span>
                        </button>
                    </div>
                </header>
            </div>

            {/* POP-UP PENGATURAN CEPAT JADWAL LAB (HANYA MOUNT SAAT DIBUKA) */}
            {isScheduleModalOpen && (
                <AdminScheduleQuickModal
                    isOpen={true}
                    isDark={isDark}
                    originAnchor={scheduleOrigin}
                    schedule={schedule}
                    isTempClosedToday={telemetry.isTempClosedToday}
                    isSaving={isSaving}
                    saveSchedule={saveSchedule}
                    onClose={() => setIsScheduleModalOpen(false)}
                />
            )}

            {/* POP-UP PROFIL ADMIN TERPISAH (LAZY LOADED) */}
            {isProfileModalOpen && Boolean(userEmail) && (
                <Suspense fallback={null}>
                    <AdminProfileModal
                        isOpen={true}
                        onClose={onCloseProfileModal}
                        userId={userId}
                        userEmail={userEmail}
                        profileData={profileData}
                        onProfileUpdate={handleProfileUpdate}
                        isDark={isDark}
                    />
                </Suspense>
            )}

            {/* FAB RADIAL POJOK KANAN BAWAH */}
            <AdminQuickActionFab isDark={isDark} />
        </>
    );

    if (typeof document === 'undefined') return null;
    return createPortal(navbarNode, document.body);
}
