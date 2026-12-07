import type { MouseEvent } from 'react';
import { motion, type Variants } from 'framer-motion';

const expoOutEase = [0.16, 1, 0.3, 1] as const;
const smoothEase = [0.22, 1, 0.36, 1] as const;

// 1. Masked reveal per baris (spontan di awal, mulus di ujung)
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

// 2. Lift halus untuk blok deskripsi multi-baris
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

// 3. Tombol CTA: Masuk ringkas berurutan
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

// 4. Kartu Statistik Desktop: Muncul cepat serempak dari kiri ke kanan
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

export default function Header() {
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
    <section id="hero" className="relative overflow-x-clip bg-[#fafaf9] sm:bg-[#1c1917]">
      {/* BANNER FOTO HERO */}
      <div className="relative overflow-hidden bg-[#1c1917] sm:flex sm:min-h-[85vh] sm:flex-col sm:justify-between">
        {/* Foto statis tanpa animasi scale agar 60fps & LCP instan */}
        <img
          src="/hero.avif"
          alt="Latar Belakang Hero"
          loading="eager"
          fetchPriority="high"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-100 sm:object-center"
        />

        {/* Overlay gelap kiri-ke-kanan agar kontras teks tetap tajam */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1c1917]/95 via-[#1c1917]/80 to-[#1c1917]/45 sm:via-[#292524]/75 sm:to-transparent" />

        {/* Ambient glow oranye via radial-gradient murni (pengganti blur-[100px]) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -left-20 h-80 w-80 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(249, 115, 22, 0.16) 0%, rgba(249, 115, 22, 0) 70%)',
          }}
        />

        {/* Tepian feather bawah tanpa blur untuk Portrait & Landscape */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-[#fafaf9] via-[#fafaf9]/75 to-transparent sm:h-36"
        />

        {/* KONTEN TEKS UTAMA (Masked reveal per baris) */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.15 }}
          className="relative z-10 mx-auto w-full max-w-7xl px-5 pt-8 pb-16 sm:px-8 sm:pt-10 sm:pb-0"
        >
          <div className="max-w-xl text-left">
            {/* Baris 1: Eyebrow */}
            <div className="overflow-hidden">
              <motion.p
                custom={0.02}
                variants={lineMaskRevealVariants}
                className="text-xs font-bold tracking-[0.2em] uppercase text-amber-400 will-change-transform sm:text-sm"
              >
                Ruang Kreativitas Siswa
              </motion.p>
            </div>

            {/* Judul Utama */}
            <h1 className="mt-2.5 font-['Outfit',sans-serif] text-3xl font-black leading-[1.18] tracking-tight sm:text-5xl sm:leading-[1.15]">
              {/* Baris 2: Judul Baris 1 */}
              <span className="-mb-[0.14em] block overflow-hidden pb-[0.14em] text-white drop-shadow-md">
                <motion.span
                  custom={0.08}
                  variants={lineMaskRevealVariants}
                  className="block will-change-transform"
                >
                  Abadikan Setiap Karya
                </motion.span>
              </span>

              {/* Baris 3: Judul Baris 2 */}
              <span className="mt-1 -mb-[0.14em] block overflow-hidden pb-[0.14em] drop-shadow-sm">
                <motion.span
                  custom={0.15}
                  variants={lineMaskRevealVariants}
                  className="block bg-gradient-to-r from-amber-300 via-orange-400 to-amber-200 bg-clip-text text-transparent will-change-transform"
                >
                  &amp; Momen Terbaik Sekolah
                </motion.span>
              </span>
            </h1>

            {/* Baris 4: Deskripsi */}
            <motion.p
              custom={0.23}
              variants={paragraphRevealVariants}
              className="mt-4 max-w-md text-xs leading-relaxed font-medium text-stone-200 will-change-transform sm:text-sm"
            >
              Satu pintu untuk semua kebutuhan produksi visualmu. Pinjam kamera profesional, lensa
              pilihan, dan perlengkapan liputan sekolah kapan pun inspirasi datang.
            </motion.p>

            {/* Baris 5: Tombol CTA */}
            <div className="mt-6 flex flex-wrap items-center gap-4 sm:mt-7">
              <motion.div custom={0} variants={ctaItemVariants}>
                <a
                  href="#katalog"
                  onClick={(e) => scrollTo(e, 'katalog')}
                  className="inline-block rounded-full bg-orange-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-orange-600/30 transition hover:scale-105 hover:bg-orange-500 active:scale-95 sm:text-sm"
                >
                  Pinjam Sekarang
                </a>
              </motion.div>

              <motion.div custom={1} variants={ctaItemVariants}>
                <a
                  href="#fitur"
                  onClick={(e) => scrollTo(e, 'fitur')}
                  className="group flex items-center gap-2.5 text-xs font-extrabold text-white transition hover:text-amber-300 sm:text-sm"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-orange-600 shadow-md transition group-hover:scale-110">
                    <svg className="ml-0.5 h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                  <span className="tracking-wide">Jelajahi Fitur</span>
                </a>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* 4 KOTAK STATISTIK - MODE LANDSCAPE / DESKTOP (Glass ringan tanpa backdrop-blur) */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.1 }}
          className="relative z-20 mx-auto mt-12 hidden w-full max-w-7xl grid-cols-4 gap-4 px-8 pb-16 sm:grid"
        >
          {stats.map((item, idx) => (
            <motion.div
              key={item.topLabel}
              custom={idx}
              variants={desktopStatVariants}
              className="flex flex-col items-center justify-center rounded-3xl border border-white/90 bg-gradient-to-b from-white/95 to-white/88 p-4.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_10px_24px_-6px_rgba(28,25,23,0.14)] transition hover:-translate-y-1 hover:bg-white"
            >
              <span className="text-xs font-bold tracking-wide text-stone-500">
                {item.topLabel}
              </span>
              <span className="my-0.5 font-['Outfit',sans-serif] text-3xl font-black tracking-tight text-[#1c1917]">
                {item.value}
              </span>
              <span className="text-[11px] font-medium text-stone-600">
                {item.bottomLabel}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* 4 KOTAK STATISTIK - MODE PORTRAIT */}
      <div className="relative z-20 -mt-6 grid grid-cols-2 gap-3 px-5 pb-6 sm:hidden">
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
            className="flex flex-col items-center justify-center rounded-2xl border border-stone-200/80 bg-white p-3.5 text-center shadow-md shadow-stone-200/60"
          >
            <span className="text-[10px] font-bold tracking-wide text-stone-500">
              {item.topLabel}
            </span>
            <span className="my-0.5 font-['Outfit',sans-serif] text-2xl font-black tracking-tight text-[#1c1917]">
              {item.value}
            </span>
            <span className="text-[10px] font-medium text-stone-600">
              {item.bottomLabel}
            </span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}