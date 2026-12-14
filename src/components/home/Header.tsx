import { type MouseEvent } from 'react';
import { motion, type Variants } from 'framer-motion';

interface HeaderProps {
  isDark?: boolean;
}

const expoOutEase = [0.16, 1, 0.3, 1] as const;
const smoothEase = [0.22, 1, 0.36, 1] as const;

const lineMaskRevealVariants: Variants = {
  hidden: {
    opacity: 0,
    y: '110%',
  },
  visible: (delay: number) => ({
    opacity: 1,
    y: '0%',
    transition: {
      duration: 0.46,
      delay,
      ease: expoOutEase,
    },
  }),
};

const paragraphRevealVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 14,
  },
  visible: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.44,
      delay,
      ease: expoOutEase,
    },
  }),
};

const ctaItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 12,
  },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      delay: 0.31 + i * 0.06,
      ease: expoOutEase,
    },
  }),
};

const desktopStatVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 16,
  },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.44,
      delay: 0.36 + i * 0.055,
      ease: smoothEase,
    },
  }),
};

export default function Header({ isDark = true }: HeaderProps) {
  const stats = [
    { topLabel: 'Unit Kamera', value: '12+', bottomLabel: 'Siap Pakai di Lab' },
    { topLabel: 'Peminjaman', value: '450+', bottomLabel: 'Sesi Karya Sukses' },
    { topLabel: 'Aksesoris', value: '24+', bottomLabel: 'Lensa & Rig Stabilizer' },
    { topLabel: 'Rating Alat', value: '4.9★', bottomLabel: 'Kondisi Sensor Bersih' },
  ];

  const scrollTo = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      const headerOffset = 70;
      const elementPosition = target.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.scrollY - headerOffset;
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section
      id="hero"
      className={`relative overflow-x-clip pb-8 transition-colors duration-300 sm:pb-0 ${
        isDark ? 'bg-[#080707]' : 'bg-white'
      }`}
    >
      {/* BANNER FOTO HERO */}
      <div
        className={`relative sm:flex sm:min-h-[85vh] sm:flex-col sm:justify-between ${
          isDark ? 'bg-transparent' : 'bg-[#1c1917]'
        }`}
      >
        
        {/* WRAPPER FOTO & FEATHER BAWAH */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden [transform:translateZ(0)]"
        >
          <img
            src="/hero.avif"
            alt="Latar Belakang Hero"
            loading="eager"
            fetchPriority="high"
            className={`h-full w-full object-cover object-right transition-[opacity,filter] duration-300 sm:object-center ${
              isDark ? 'opacity-95 brightness-[0.88]' : 'opacity-100 brightness-100'
            }`}
          />

          {/* Overlay gelap kiri-ke-kanan agar teks tajam namun detail kamera di kanan tetap terlihat */}
          <div
            className={`absolute inset-0 bg-gradient-to-r ${
              isDark
                ? 'from-[#080707]/92 via-[#080707]/68 to-[#080707]/32 sm:via-[#080707]/58 sm:to-[#080707]/15'
                : 'from-[#1c1917]/95 via-[#1c1917]/80 to-[#1c1917]/45 sm:via-[#292524]/75 sm:to-transparent'
            }`}
          />

          {/* Ambient glow Studio Daylight tipis pojok kiri atas */}
          <div
            className="absolute -top-20 -left-20 h-80 w-80 rounded-full [transform:translateZ(0)]"
            style={{
              background: isDark
                ? 'radial-gradient(circle, rgba(244, 247, 252, 0.13) 0%, rgba(226, 232, 240, 0.04) 45%, rgba(8, 7, 7, 0) 72%)'
                : 'radial-gradient(circle, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0) 70%)',
            }}
          />

          {/* Tepian feather bawah melebur halus menjadi hitam pekat #080707 */}
          <div
            style={
              isDark
                ? {
                    background:
                      'linear-gradient(to top, #080707 0%, #080707 14%, rgba(8, 7, 7, 0.88) 36%, rgba(8, 7, 7, 0.52) 64%, rgba(8, 7, 7, 0.16) 86%, rgba(8, 7, 7, 0) 100%)',
                  }
                : undefined
            }
            className={`absolute inset-x-0 bottom-0 z-10 h-44 sm:h-60 ${
              isDark
                ? ''
                : 'bg-gradient-to-t from-white via-white/80 to-transparent'
            }`}
          />
        </div>

        {/* KONTEN TEKS UTAMA */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.15 }}
          className="relative z-10 mx-auto w-full max-w-7xl px-5 pt-8 pb-16 sm:px-8 sm:pt-10 sm:pb-0"
        >
          <div className="max-w-xl text-left">
            <div className="overflow-hidden">
              <motion.p
                custom={0.02}
                variants={lineMaskRevealVariants}
                className="text-xs font-bold tracking-[0.2em] uppercase text-[#ff881a] will-change-transform sm:text-sm"
              >
                Ruang Kreativitas Siswa
              </motion.p>
            </div>

            <h1 className="mt-2.5 font-['Outfit',sans-serif] text-3xl font-black leading-[1.18] tracking-tight sm:text-5xl sm:leading-[1.15]">
              <span className="-mb-[0.14em] block overflow-hidden pb-[0.14em] text-white drop-shadow-md">
                <motion.span
                  custom={0.08}
                  variants={lineMaskRevealVariants}
                  className="block will-change-transform"
                >
                  Abadikan Setiap Karya
                </motion.span>
              </span>

              <span className="mt-1 -mb-[0.14em] block overflow-hidden pb-[0.14em] drop-shadow-sm">
                <motion.span
                  custom={0.15}
                  variants={lineMaskRevealVariants}
                  className="block bg-gradient-to-r from-[#ff9e3d] via-[#f26500] to-[#ffb366] bg-clip-text text-transparent will-change-transform"
                >
                  &amp; Momen Terbaik Sekolah
                </motion.span>
              </span>
            </h1>

            <motion.p
              custom={0.23}
              variants={paragraphRevealVariants}
              className="mt-4 max-w-md text-xs leading-relaxed font-medium text-stone-200 will-change-transform sm:text-sm"
            >
              Satu pintu untuk semua kebutuhan produksi visualmu. Pinjam kamera profesional, lensa
              pilihan, dan perlengkapan liputan sekolah kapan pun inspirasi datang.
            </motion.p>

            <div className="mt-6 flex flex-wrap items-center gap-4 sm:mt-7">
              <motion.div custom={0} variants={ctaItemVariants}>
                <a
                  href="#katalog"
                  onClick={(e) => scrollTo(e, 'katalog')}
                  className="inline-block rounded-full bg-[#f26500] px-6 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-[#f26500]/35 transition hover:scale-105 hover:bg-[#ff7714] active:scale-95 sm:text-sm"
                >
                  Pinjam Sekarang
                </a>
              </motion.div>

              <motion.div custom={1} variants={ctaItemVariants}>
                <a
                  href="https://github.com/scottluxe256-hub/camhub-mobile/releases/download/v1.0.0/camhub.apk"
                  download="camhub.apk"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-2.5 text-xs font-extrabold text-white transition hover:text-[#ff9e3d] sm:text-sm"
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition group-hover:scale-110 ${
                      isDark
                        ? 'border border-[#f26500]/40 bg-[#080707]/90 text-[#ff7b1c] shadow-[0_0_14px_rgba(242,101,0,0.28)]'
                        : 'bg-white text-[#f26500]'
                    }`}
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 3v12" />
                      <path d="m7 10 5 5 5-5" />
                      <path d="M5 21h14" />
                    </svg>
                  </span>
                  <span className="tracking-wide">Download APK</span>
                </a>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* 4 KOTAK STATISTIK - MODE LANDSCAPE / DESKTOP */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.1 }}
          className="relative z-20 mx-auto mt-12 hidden w-full max-w-7xl grid-cols-4 gap-4 px-8 pb-6 sm:grid"
        >
          {stats.map((item, idx) => (
            <motion.div
              key={item.topLabel}
              custom={idx}
              variants={desktopStatVariants}
              className={`flex flex-col items-center justify-center rounded-3xl border p-4.5 text-center transition [transform:translateZ(0)] hover:-translate-y-1 ${
                isDark
                  ? 'border-[#f26500]/28 bg-[#120e0c]/86 shadow-[inset_0_1px_0_rgba(255,148,41,0.22),0_12px_28px_-6px_rgba(0,0,0,0.88)] hover:border-[#ff7b1c]/50 hover:bg-[#17120f]/90'
                  : 'border-white/90 bg-gradient-to-b from-white/95 to-white/88 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_10px_24px_-6px_rgba(28,25,23,0.14)] hover:bg-white'
              }`}
            >
              <span
                className={`text-xs font-bold tracking-wide ${
                  isDark ? 'text-orange-200/90' : 'text-stone-500'
                }`}
              >
                {item.topLabel}
              </span>
              <span
                className={`my-0.5 font-['Outfit',sans-serif] text-3xl font-black tracking-tight ${
                  isDark ? 'text-white' : 'text-[#1c1917]'
                }`}
              >
                {item.value}
              </span>
              <span
                className={`text-[11px] font-medium ${
                  isDark ? 'text-stone-300' : 'text-stone-600'
                }`}
              >
                {item.bottomLabel}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* 4 KOTAK STATISTIK - MODE PORTRAIT */}
      <div className="relative z-20 -mt-12 grid grid-cols-2 gap-3 px-5 sm:hidden">
        {stats.map((item, idx) => (
          <motion.div
            key={item.topLabel}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.1 }}
            transition={{
              duration: 0.4,
              delay: 0.22 + idx * 0.055,
              ease: expoOutEase,
            }}
            className={`flex flex-col items-center justify-center rounded-2xl border p-3.5 text-center [transform:translateZ(0)] ${
              isDark
                ? 'border-[#f26500]/28 bg-[#120e0c]/86 shadow-[inset_0_1px_0_rgba(255,148,41,0.22),0_10px_22px_-4px_rgba(0,0,0,0.88)]'
                : 'border-stone-200/80 bg-white/95 shadow-md shadow-stone-200/60'
            }`}
          >
            <span
              className={`text-[10px] font-bold tracking-wide ${
                isDark ? 'text-orange-200/90' : 'text-stone-500'
              }`}
            >
              {item.topLabel}
            </span>
            <span
              className={`my-0.5 font-['Outfit',sans-serif] text-2xl font-black tracking-tight ${
                isDark ? 'text-white' : 'text-[#1c1917]'
              }`}
            >
              {item.value}
            </span>
            <span
              className={`text-[10px] font-medium ${
                isDark ? 'text-stone-300' : 'text-stone-600'
              }`}
            >
              {item.bottomLabel}
            </span>
          </motion.div>
        ))}
      </div>

      {/* STUDIO SOFTBOX LIGHT SHAFTS (DIPENDEKKAN SEDIKIT AGAR PAS DI AREA KEPALA ISHAQ, 0 BLUR) */}
      {isDark && (
        <div
          aria-hidden="true"
          style={{
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.45) 14%, rgba(0,0,0,0.95) 28%, #000 56%, rgba(0,0,0,0.48) 78%, transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.45) 14%, rgba(0,0,0,0.95) 28%, #000 56%, rgba(0,0,0,0.48) 78%, transparent 100%)',
          }}
          className="pointer-events-none absolute inset-x-0 -bottom-[355px] z-[6] h-[630px] overflow-hidden select-none [transform:translateZ(0)] sm:-bottom-[425px] sm:h-[780px]"
        >
          {/* Pendaran Softbox Utama Lebar */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 115% 88% at 50% 24%, rgba(255, 255, 255, 0.115) 0%, rgba(241, 245, 249, 0.055) 46%, rgba(226, 232, 240, 0.02) 74%, rgba(8, 7, 7, 0) 96%)',
            }}
          />

          {/* Sorot Softbox Membuka Lebar ke Kiri Bawah */}
          <div
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.024) 22%, rgba(255, 255, 255, 0.065) 50%, rgba(255, 255, 255, 0.024) 78%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, #000 18%, rgba(0,0,0,0.68) 65%, transparent 98%)',
              maskImage:
                'linear-gradient(to bottom, transparent 0%, #000 18%, rgba(0,0,0,0.68) 65%, transparent 98%)',
            }}
            className="absolute top-6 left-[24%] h-[96%] w-[280px] origin-top rotate-[20deg] sm:left-[34%] sm:w-[460px]"
          />

          {/* Sorot Softbox Membuka Lebar ke Kanan Bawah */}
          <div
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.024) 22%, rgba(255, 255, 255, 0.065) 50%, rgba(255, 255, 255, 0.024) 78%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, #000 18%, rgba(0,0,0,0.68) 65%, transparent 98%)',
              maskImage:
                'linear-gradient(to bottom, transparent 0%, #000 18%, rgba(0,0,0,0.68) 65%, transparent 98%)',
            }}
            className="absolute top-6 right-[24%] h-[96%] w-[280px] origin-top -rotate-[20deg] sm:right-[34%] sm:w-[460px]"
          />
        </div>
      )}
    </section>
  );
}
