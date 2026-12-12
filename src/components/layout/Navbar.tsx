import { motion, AnimatePresence } from 'framer-motion';
import { User, Sun, Moon } from 'lucide-react';
import ProfileView from '../profile/ProfileView';
import NotificationBell from './NotificationBell';
import { useNavbarAuthProfile, useNavbarIsland } from '../../logics/navbar';

interface NavbarProps {
  onRequireAuth?: () => void;
  /** Menandakan apakah animasi SplashScreen sudah selesai mendarat di top */
  isSplashFinished?: boolean;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export default function Navbar({
  onRequireAuth,
  isSplashFinished = true,
  isDark = true,
  onToggleTheme,
}: NavbarProps) {
  const {
    navItems,
    activeSection,
    isExpanded,
    isAnimating,
    setIsAnimating,
    isProfileModalOpen,
    setIsProfileModalOpen,
    handleToggleExpand,
    handleNavClick,
  } = useNavbarIsland(isSplashFinished);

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
      {/* FLOATING DYNAMIC ISLAND WRAPPER */}
      <div className="pointer-events-none fixed inset-x-0 top-3.5 z-40 flex justify-center px-3 sm:top-4">
        <header
          data-camhub-navbar-pill
          style={isSplashFinished ? undefined : { opacity: 0.001 }}
          className={`pointer-events-auto relative flex h-[48px] max-w-[96vw] items-center rounded-full p-[6px] shadow-[0_8px_28px_rgba(234,88,12,0.18),0_2px_12px_rgba(0,0,0,0.12)] sm:h-[54px] sm:p-[7px] ${!isExpanded || isAnimating ? 'overflow-hidden' : ''
            }`}
        >
          {/* LAPISAN KACA MATTE / DOFF TIPIS + PANTULAN BIBIR KACA */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-[1px] overflow-hidden rounded-full backdrop-blur-[2.5px] [transform:translateZ(0)] transition-colors duration-300 ${isDark
              ? 'bg-[#080707]/[0.18] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.28),inset_0_-1px_0.5px_rgba(0,0,0,0.45)]'
              : 'bg-white/[0.10] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.75),inset_0_-1px_0.5px_rgba(28,25,23,0.10)]'
              }`}
          >
            <div
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cg fill='%23ffffff'%3E%3Crect x='1' y='2' width='1' height='1' fill-opacity='.14'/%3E%3Crect x='7' y='5' width='1' height='1' fill-opacity='.16'/%3E%3Crect x='12' y='6' width='1' height='1' fill-opacity='.12'/%3E%3Crect x='2' y='10' width='1' height='1' fill-opacity='.15'/%3E%3Crect x='10' y='11' width='1' height='1' fill-opacity='.14'/%3E%3Crect x='4' y='13' width='1' height='1' fill-opacity='.15'/%3E%3C/g%3E%3Cg fill='%23000000'%3E%3Crect x='3' y='1' width='1' height='1' fill-opacity='.12'/%3E%3Crect x='8' y='7' width='1' height='1' fill-opacity='.14'/%3E%3Crect x='15' y='10' width='1' height='1' fill-opacity='.12'/%3E%3Crect x='7' y='12' width='1' height='1' fill-opacity='.14'/%3E%3C/g%3E%3C/svg%3E")`,
                backgroundSize: '16px 16px',
              }}
              className="h-full w-full"
            />
          </div>

          {/* BORDER RING 2PX PURE CSS MASK */}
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

          {/* KONTEN DYNAMIC ISLAND (z-10 BIAR PILL AKTIF DI ATAS KACA) */}
          <div className="relative z-10 flex items-center">
            {/* LOGO CAMHUB DI PALING KIRI (TOMBOL BUKA / TUTUP) */}
            <motion.button
              type="button"
              onClick={handleToggleExpand}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              aria-label={isExpanded ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              title={isExpanded ? 'Tutup Menu' : 'Buka Menu CamHub'}
              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 sm:h-10 sm:w-10 ${isDark
                ? 'border-orange-500/25 bg-[#080707]/88 shadow-[0_2px_10px_-2px_rgba(249,115,22,0.24)] hover:border-orange-500/55 hover:bg-stone-900'
                : 'border-orange-500/25 bg-white/75 shadow-2xs hover:bg-white'
                }`}
            >
              <motion.img
                src="/logo.webp"
                alt="Logo CamHub"
                animate={{ rotate: isExpanded ? 0 : -360 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="h-7 w-7 object-contain sm:h-8 sm:w-8"
              />
            </motion.button>

            {/* AREA MENU & AKSI (MELEBAR & MENUTUP RAPI KE DALAM LOGO) */}
            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.div
                  key="island-content"
                  initial={{ opacity: 0, width: 0 }}
                  animate={{
                    opacity: 1,
                    width: 'auto',
                    transition: {
                      width: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
                      opacity: { duration: 0.35, delay: 0.08, ease: 'easeOut' },
                    },
                  }}
                  exit={{
                    opacity: 0,
                    width: 0,
                    transition: {
                      opacity: { duration: 0.2, ease: 'easeOut' },
                      width: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                    },
                  }}
                  onAnimationStart={() => setIsAnimating(true)}
                  onAnimationComplete={() => setIsAnimating(false)}
                  className={`flex items-center ${!isExpanded || isAnimating ? 'overflow-hidden' : 'overflow-visible'
                    }`}
                >
                  <div className="flex items-center gap-1.5 pl-2 pr-1 sm:gap-2.5 sm:pl-3 sm:pr-1.5">
                    {/* MENU NAVIGASI DENGAN STAGGER 50MS */}
                    <nav className="flex items-center gap-0.5 sm:gap-1.5">
                      {navItems.map((item, idx) => {
                        const isActive = activeSection === item.id;
                        return (
                          <motion.a
                            key={item.name}
                            href={`#${item.id}`}
                            onClick={(e) => handleNavClick(e, item.id)}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{
                              opacity: 1,
                              y: 0,
                              transition: {
                                duration: 0.28,
                                delay: 0.12 + idx * 0.05,
                                ease: 'easeOut',
                              },
                            }}
                            className={`relative whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold transition-colors duration-200 sm:px-2.5 sm:text-xs ${isActive
                                ? isDark
                                  ? 'text-orange-400'
                                  : 'text-orange-600'
                                : 'text-transparent'
                              }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="dynamic-island-active-pill"
                                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                className={`absolute inset-0 -z-10 rounded-full ring-1 ${isDark
                                    ? 'bg-[#080707]/88 shadow-[0_2px_10px_-2px_rgba(249,115,22,0.24)] ring-orange-500/35'
                                    : 'bg-white/85 shadow-2xs ring-orange-500/30'
                                  }`}
                              />
                            )}
                            {item.name}
                          </motion.a>
                        );
                      })}
                    </nav>

                    {/* PEMBATAS TIPIS */}
                    <div className="h-4 w-[1px] shrink-0 opacity-0" />

                    {/* AKSI KANAN: TEMA, NOTIFIKASI & PROFIL */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.3, x: -24 }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                        x: 0,
                        transition: { duration: 0.35, delay: 0.22, ease: [0.22, 1, 0.36, 1] },
                      }}
                      exit={{
                        opacity: 0,
                        scale: 0,
                        x: -45,
                        transition: { duration: 0.16, ease: [0.4, 0, 1, 1] },
                      }}
                      className="flex origin-left items-center gap-1.5 sm:gap-2"
                    >
                      {/* TOMBOL GANTI MODE GELAP / TERANG */}
                      {onToggleTheme && (
                        <button
                          type="button"
                          onClick={onToggleTheme}
                          aria-label={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                          title={isDark ? 'Mode Terang' : 'Mode Gelap'}
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition active:scale-90 sm:h-8.5 sm:w-8.5 ${isDark
                            ? 'border-orange-500/25 bg-[#080707]/88 text-amber-300 shadow-[0_2px_10px_-2px_rgba(249,115,22,0.24)] hover:border-orange-500/55 hover:bg-stone-900'
                            : 'border-amber-400/55 bg-white/85 text-[#1c1917] shadow-[0_2px_8px_rgba(234,88,12,0.12)] hover:border-orange-500/80 hover:text-orange-600'
                            }`}
                        >
                          {isDark ? (
                            <Sun className="h-4 w-4" />
                          ) : (
                            <Moon className="h-4 w-4" />
                          )}
                        </button>
                      )}

                      <NotificationBell
                        userId={userId}
                        userEmail={userEmail}
                        isDark={isDark}
                        onRequireAuth={onRequireAuth}
                        onNotificationClick={() => setIsProfileModalOpen(true)}
                      />

                      <button
                        type="button"
                        onClick={userEmail ? () => setIsProfileModalOpen(true) : onRequireAuth}
                        className={`flex shrink-0 items-center rounded-full transition active:scale-95 ${isDark
                          ? userEmail
                            ? 'bg-transparent p-0 sm:gap-1.5 sm:border sm:border-orange-500/25 sm:bg-[#080707]/88 sm:py-0.5 sm:pl-0.5 sm:pr-2.5 sm:shadow-[0_2px_10px_-2px_rgba(249,115,22,0.22)] sm:hover:border-orange-500/55 sm:hover:bg-stone-900'
                            : 'gap-1.5 border border-orange-500/25 bg-[#080707]/88 py-0.5 pl-1 pr-2.5 shadow-[0_2px_10px_-2px_rgba(249,115,22,0.22)] hover:border-orange-500/55 hover:bg-stone-900'
                          : userEmail
                            ? 'bg-transparent p-0 sm:gap-1.5 sm:border sm:border-amber-400/55 sm:bg-white/85 sm:py-0.5 sm:pl-0.5 sm:pr-2.5 sm:shadow-[0_2px_8px_rgba(234,88,12,0.12)] sm:hover:border-orange-500/80'
                            : 'gap-1.5 border border-amber-400/55 bg-white/85 py-0.5 pl-1 pr-2.5 shadow-[0_2px_8px_rgba(234,88,12,0.12)] hover:border-orange-500/80'
                          }`}
                      >
                        {userEmail ? (
                          <>
                            <div
                              className={`relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full p-[2px] sm:h-7 sm:w-7 sm:shadow-none ${isDark
                                ? 'shadow-[0_2px_10px_-2px_rgba(249,115,22,0.28)]'
                                : 'shadow-[0_2px_8px_rgba(234,88,12,0.16)]'
                                }`}
                            >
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

                              <div
                                className={`relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-full text-[11px] font-bold uppercase sm:text-xs ${isDark
                                  ? 'bg-orange-500/15 text-orange-300'
                                  : 'bg-orange-100 text-orange-700'
                                  }`}
                              >
                                <span>
                                  {(profileData?.nama_lengkap || userEmail).charAt(0)}
                                </span>
                                {optimizedAvatarUrl && !imageError && (
                                  <img
                                    src={optimizedAvatarUrl}
                                    alt="Avatar"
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
                              className={`hidden max-w-[90px] truncate text-xs font-semibold capitalize sm:inline ${isDark ? 'text-stone-100' : 'text-[#1c1917]'
                                }`}
                            >
                              {profileData?.nama_lengkap
                                ? profileData.nama_lengkap.split(' ')[0]
                                : userEmail.split('@')[0]}
                            </span>
                          </>
                        ) : (
                          <>
                            <div
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-1 ring-orange-500/30 ${isDark
                                ? 'bg-orange-500/15 text-orange-400'
                                : 'bg-stone-100 text-stone-600'
                                }`}
                            >
                              <User className="h-3.5 w-3.5" />
                            </div>
                            <span
                              className={`whitespace-nowrap text-[11px] font-semibold sm:text-xs ${isDark ? 'text-stone-100' : 'text-[#1c1917]'
                                }`}
                            >
                              Masuk
                            </span>
                          </>
                        )}
                      </button>
                    </motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>
      </div>

      {/* LAYER TEKS ADAPTIF 1-BIT */}
      {isSplashFinished && isExpanded && !isAnimating && (
        <div
          aria-hidden="true"
          style={{ color: '#ffffff' }}
          className="pointer-events-none fixed inset-x-0 top-3.5 z-40 flex justify-center px-3 mix-blend-difference [transform:translateZ(0)] sm:top-4"
        >
          <div className="flex h-[48px] max-w-[96vw] items-center rounded-full p-[6px] sm:h-[54px] sm:p-[7px]">
            <div className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />

            <div className="flex items-center gap-1.5 pl-2 pr-1 sm:gap-2.5 sm:pl-3 sm:pr-1.5">
              <div className="flex items-center gap-0.5 sm:gap-1.5">
                {navItems.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <span
                      key={item.name}
                      className={`whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold sm:px-2.5 sm:text-xs ${isActive ? 'opacity-0' : ''
                        }`}
                    >
                      {item.name}
                    </span>
                  );
                })}
              </div>

              <div className="h-4 w-[1px] shrink-0 bg-white" />

              <div className="flex items-center gap-1.5 opacity-0 sm:gap-2">
                {onToggleTheme && <div className="h-8 w-8 shrink-0 sm:h-8.5 sm:w-8.5" />}
                <div className="h-8 w-8 shrink-0 sm:h-8.5 sm:w-8.5" />
                {userEmail ? (
                  <div className="flex shrink-0 items-center sm:gap-1.5 sm:py-0.5 sm:pl-0.5 sm:pr-2.5">
                    <div className="h-8 w-8 shrink-0 sm:h-7 sm:w-7" />
                    <span className="hidden max-w-[90px] truncate text-xs font-semibold capitalize sm:inline">
                      {profileData?.nama_lengkap
                        ? profileData.nama_lengkap.split(' ')[0]
                        : userEmail.split('@')[0]}
                    </span>
                  </div>
                ) : (
                  <div className="flex shrink-0 items-center gap-1.5 py-0.5 pl-1 pr-2.5">
                    <div className="h-6 w-6 shrink-0" />
                    <span className="whitespace-nowrap text-[11px] font-semibold sm:text-xs">
                      Masuk
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POP-UP PROFIL & CROP FOTO TERPISAH */}
      <ProfileView
        isOpen={isProfileModalOpen && Boolean(userEmail)}
        onClose={() => setIsProfileModalOpen(false)}
        userId={userId}
        userEmail={userEmail}
        profileData={profileData}
        onProfileUpdate={handleProfileUpdate}
        isDark={isDark}
      />
    </>
  );
}