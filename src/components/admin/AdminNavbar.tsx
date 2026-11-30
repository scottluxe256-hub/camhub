import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import AdminProfileModal from './AdminProfileModal';
import { useNavbarAuthProfile } from '../../logics/navbar';
import { ADMIN_NAV_ITEMS, type AdminTabId } from '../../logics/admin';

interface AdminNavbarProps {
    activeTab: AdminTabId;
    onTabChange: (tab: AdminTabId) => void;
    isDark: boolean;
    onToggleTheme: () => void;
    isProfileModalOpen: boolean;
    onOpenProfileModal: () => void;
    onCloseProfileModal: () => void;
}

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

    return (
        <>
            {/* FLOATING DYNAMIC ISLAND ADMIN (SELALU TERBUKA) */}
            <div className="pointer-events-none fixed inset-x-0 top-3.5 z-40 flex justify-center px-3 sm:top-4">
                <header
                    data-camhub-admin-navbar
                    className={`pointer-events-auto relative flex h-[48px] max-w-[96vw] items-center rounded-full p-[6px] transition-shadow duration-300 sm:h-[54px] sm:p-[7px] ${isDark
                            ? 'shadow-[0_10px_30px_rgba(0,0,0,0.55),0_2px_14px_rgba(234,88,12,0.22)]'
                            : 'shadow-[0_8px_28px_rgba(234,88,12,0.18),0_2px_12px_rgba(0,0,0,0.12)]'
                        }`}
                >
                    {/* LAPISAN KACA MATTE / DOFF TIPIS + PANTULAN BIBIR KACA (IDENTIK DENGAN LANDING PAGE) */}
                    <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-[1px] overflow-hidden rounded-full backdrop-blur-[3.5px] backdrop-saturate-[135%] transition-colors duration-300 ${isDark
                                ? 'bg-neutral-950/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),inset_0_-1px_1px_rgba(0,0,0,0.45)]'
                                : 'bg-white/[0.14] shadow-[inset_0_1px_1px_rgba(255,255,255,0.65),inset_0_-1px_1px_rgba(28,25,23,0.08)]'
                            }`}
                    >
                        {/* Tekstur micro-grain etched matte super halus */}
                        <div
                            style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='${isDark ? '0.055' : '0.035'
                                    }'/%3E%3C/svg%3E")`,
                            }}
                            className="h-full w-full"
                        />
                    </div>

                    {/* BORDER RING 2PX PURE CSS MASK (KILAU PUTIH + ORANYE DI LIGHT MAUPUN DARK) */}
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
                            transition={{ duration: 6.5, repeat: Infinity, ease: 'linear' }}
                            style={{
                                background:
                                    'conic-gradient(from 0deg, #ea580c 0%, #f97316 18%, #ffffff 36%, #fed7aa 50%, #ea580c 68%, #fff7ed 86%, #ea580c 100%)',
                            }}
                            className="absolute left-1/2 top-1/2 aspect-square w-[900px] -translate-x-1/2 -translate-y-1/2"
                        />
                    </div>

                    {/* KONTEN UTAMA NAVBAR */}
                    <div className="relative z-10 flex items-center">
                        {/* LOGO CAMHUB (STATIS / SELALU TERBUKA) */}
                        <div
                            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-2xs ring-1 transition-colors duration-300 sm:h-10 sm:w-10 ${isDark
                                    ? 'bg-neutral-900/75 ring-orange-500/35'
                                    : 'bg-white/75 ring-orange-500/25'
                                }`}
                        >
                            <img
                                src="/logo.webp"
                                alt="Logo CamHub"
                                className="h-7 w-7 object-contain sm:h-8 sm:w-8"
                            />
                        </div>

                        {/* MENU & UTILITY KANAN */}
                        <div className="flex items-center gap-1.5 pl-2 pr-1 sm:gap-2.5 sm:pl-3 sm:pr-1.5">
                            {/* 4 MENU ADMIN */}
                            <nav className="flex items-center gap-0.5 sm:gap-1">
                                {ADMIN_NAV_ITEMS.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = activeTab === item.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => onTabChange(item.id)}
                                            className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors duration-200 sm:px-3 sm:text-xs ${isActive
                                                    ? isDark
                                                        ? 'text-orange-400'
                                                        : 'text-orange-600'
                                                    : isDark
                                                        ? 'text-neutral-200 hover:text-white'
                                                        : 'text-[#1c1917] hover:text-orange-600'
                                                }`}
                                        >
                                            {isActive && (
                                                <motion.span
                                                    layoutId="admin-island-active-pill"
                                                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                                    className={`absolute inset-0 -z-10 rounded-full shadow-2xs ring-1 ${isDark
                                                            ? 'bg-neutral-900/85 ring-orange-500/40'
                                                            : 'bg-white/85 ring-orange-500/30'
                                                        }`}
                                                />
                                            )}
                                            <Icon className="hidden h-3.5 w-3.5 sm:inline-block" />
                                            <span>{item.name}</span>
                                        </button>
                                    );
                                })}
                            </nav>

                            {/* PEMBATAS TIPIS */}
                            <div
                                className={`h-4 w-[1px] shrink-0 transition-colors ${isDark ? 'bg-white/20' : 'bg-stone-900/15'
                                    }`}
                            />

                            {/* AKSI KANAN: MATAHARI / BULAN + FOTO PROFIL */}
                            <div className="flex items-center gap-1.5 sm:gap-2">
                                <motion.button
                                    type="button"
                                    onClick={onToggleTheme}
                                    whileTap={{ scale: 0.9 }}
                                    aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
                                    title={isDark ? 'Mode Terang' : 'Mode Gelap'}
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border backdrop-blur-xs transition-colors duration-200 sm:h-8.5 sm:w-8.5 ${isDark
                                            ? 'border-white/15 bg-neutral-900/75 text-amber-400 hover:border-orange-500/60 hover:bg-neutral-900'
                                            : 'border-amber-400/55 bg-white/75 text-[#1c1917] shadow-[0_2px_8px_rgba(234,88,12,0.12)] hover:border-orange-500/80 hover:text-orange-600'
                                        }`}
                                >
                                    {isDark ? (
                                        <Sun className="h-4 w-4" />
                                    ) : (
                                        <Moon className="h-4 w-4" />
                                    )}
                                </motion.button>

                                <button
                                    type="button"
                                    onClick={onOpenProfileModal}
                                    title="Profil Admin"
                                    className={`flex shrink-0 items-center rounded-full transition active:scale-95 ${isDark
                                            ? 'bg-transparent p-0 sm:gap-1.5 sm:border sm:border-white/15 sm:bg-neutral-900/75 sm:py-0.5 sm:pl-0.5 sm:pr-2.5 sm:backdrop-blur-xs sm:hover:border-orange-500/60'
                                            : 'bg-transparent p-0 sm:gap-1.5 sm:border sm:border-amber-400/55 sm:bg-white/75 sm:py-0.5 sm:pl-0.5 sm:pr-2.5 sm:shadow-[0_2px_8px_rgba(234,88,12,0.12)] sm:backdrop-blur-xs sm:hover:border-orange-500/80'
                                        }`}
                                >
                                    <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full p-[2px] shadow-[0_2px_8px_rgba(234,88,12,0.16)] sm:h-7 sm:w-7 sm:shadow-none">
                                        <motion.div
                                            animate={activeAvatarFrame.isAnimated ? { rotate: 360 } : { rotate: 0 }}
                                            transition={
                                                activeAvatarFrame.isAnimated
                                                    ? { duration: 5, repeat: Infinity, ease: 'linear' }
                                                    : { duration: 0.2 }
                                            }
                                            style={{ background: activeAvatarFrame.background }}
                                            className="absolute inset-0 rounded-full"
                                        />

                                        <div className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-orange-100 text-[11px] font-bold uppercase text-orange-700 sm:text-xs">
                                            <span>
                                                {(profileData?.nama_lengkap || userEmail || 'A').charAt(0)}
                                            </span>
                                            {optimizedAvatarUrl && !imageError && (
                                                <img
                                                    src={optimizedAvatarUrl}
                                                    alt="Avatar Admin"
                                                    decoding="async"
                                                    onLoad={() => setImageLoaded(true)}
                                                    onError={() => setImageError(true)}
                                                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${imageLoaded ? 'opacity-100' : 'opacity-0'
                                                        }`}
                                                />
                                            )}
                                        </div>
                                    </div>

                                    <span
                                        className={`hidden max-w-[90px] truncate text-xs font-semibold capitalize sm:inline ${isDark ? 'text-neutral-100' : 'text-[#1c1917]'
                                            }`}
                                    >
                                        {profileData?.nama_lengkap
                                            ? profileData.nama_lengkap.split(' ')[0]
                                            : (userEmail || 'Admin').split('@')[0]}
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>
                </header>
            </div>

            {/* POP-UP PROFIL ADMIN TERPISAH (LIGHT & DARK) */}
            <AdminProfileModal
                isOpen={isProfileModalOpen && Boolean(userEmail)}
                onClose={onCloseProfileModal}
                userId={userId}
                userEmail={userEmail}
                profileData={profileData}
                onProfileUpdate={handleProfileUpdate}
                isDark={isDark}
            />
        </>
    );
}