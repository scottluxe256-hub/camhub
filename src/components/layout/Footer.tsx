import { Mail, ShieldCheck, Camera, CheckCircle2, Zap } from 'lucide-react';
import { FaInstagram, FaTiktok, FaTelegram, FaWhatsapp } from 'react-icons/fa6';
import { motion, type Variants } from 'framer-motion';

interface FooterProps {
  isDark?: boolean;
}

const HIGHLIGHTS = [
  { icon: ShieldCheck, label: 'Verifikasi NIS Valid' },
  { icon: Camera, label: 'QC Sensor & Baterai' },
  { icon: CheckCircle2, label: 'Khusus Internal Sekolah' },
  { icon: Zap, label: 'Slot Booking 5 Hari' },
] as const;

const barContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const barItemVariants: Variants = {
  hidden: { opacity: 0, y: -10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
};

const cardContainerVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: 'easeOut',
      staggerChildren: 0.07,
      delayChildren: 0.05,
    },
  },
};

const columnItemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' },
  },
};

export default function Footer({ isDark = true }: FooterProps) {
  return (
    <footer
      className={`relative z-10 overflow-hidden border-t font-['Outfit',sans-serif] text-white transition-colors duration-300 ${
        isDark ? 'border-white/15 bg-[#080707]' : 'border-stone-800 bg-stone-950'
      }`}
    >
      {/* BACKGROUND GAMBAR (0 SCALE & 0 BACKDROP-BLUR AGAR 60FPS) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <img
          src="/footer.avif"
          alt=""
          loading="lazy"
          decoding="async"
          style={{ opacity: isDark ? 0.78 : 1 }}
          className="h-full w-full object-cover transition-opacity duration-300"
        />
        {/* Vignette ringan agar foto tetap jelas tembus di balik kaca namun teks tetap terbaca */}
        <div
          className={`absolute inset-0 bg-gradient-to-b ${
            isDark
              ? 'from-[#080707]/60 via-[#080707]/35 to-[#080707]/65'
              : 'from-stone-950/45 via-stone-950/35 to-stone-950/60'
          }`}
        />
      </div>

      <div className="relative z-10">
        {/* VALUE PROPOSITION BAR (GLASS STRIP TANPA BLUR) */}
        <div
          className={`border-b px-4 py-4 ${
            isDark
              ? 'border-white/15 bg-[#0c0a09]/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
              : 'border-white/20 bg-stone-950/45 bg-gradient-to-r from-white/[0.1] via-white/[0.04] to-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
          }`}
        >
          <motion.div
            variants={barContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.15 }}
            className="mx-auto grid w-fit max-w-4xl grid-cols-2 gap-x-6 gap-y-3 text-xs font-bold text-stone-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] sm:gap-x-10 md:w-full md:grid-cols-4"
          >
            {HIGHLIGHTS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={idx}
                  variants={barItemVariants}
                  className="flex items-center justify-start gap-2 text-left md:justify-center"
                >
                  <Icon className="shrink-0 text-orange-400" size={16} />
                  <span className="text-[11px] sm:text-xs">{item.label}</span>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        {/* KONTEN UTAMA FOOTER (KARTU GLASS POLOS ALA SESSION ONE & TWO TANPA BLUR) */}
        <div className="mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6 lg:px-8">
          <motion.div
            variants={cardContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.1 }}
            style={{
              willChange: 'transform, opacity',
              backgroundImage: isDark
                ? 'linear-gradient(145deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.015) 55%, rgba(0, 0, 0, 0.24) 100%)'
                : 'linear-gradient(145deg, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.07) 52%, rgba(255, 255, 255, 0.02) 100%)',
            }}
            className={`relative overflow-hidden rounded-[2rem] border p-6 sm:p-12 ${
              isDark
                ? 'border-white/18 bg-[#0c0a09]/[0.76] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_34px_rgba(0,0,0,0.62)]'
                : 'border-white/35 bg-stone-950/[0.50] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-1px_0_rgba(0,0,0,0.22),0_14px_30px_rgba(0,0,0,0.32)]'
            }`}
          >
            <div className="relative z-10 mb-10 flex justify-center sm:mb-12">
              <div className="grid w-full max-w-5xl grid-cols-2 gap-x-5 gap-y-8 sm:gap-8 md:grid-cols-4">
                {/* KOLOM 1: IDENTITAS LAB */}
                <motion.div variants={columnItemVariants} className="space-y-2.5 sm:space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] sm:text-base">
                      Cam<span className="text-orange-400">Hub</span> Studio
                    </span>
                  </div>
                  <p className="text-[11px] font-normal leading-relaxed text-stone-100/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] sm:text-xs">
                    Sistem informasi reservasi peralatan laboratorium multimedia. Dikelola terpusat untuk kelancaran tugas praktik, dokumentasi kegiatan, dan proyek Ujikom.
                  </p>
                  <p className="text-[10.5px] font-semibold text-orange-400 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] sm:text-[11px]">
                    Lokasi: Ruang Studio Multimedia Lt. 2
                  </p>
                </motion.div>

                {/* KOLOM 2: FOKUS LAYANAN */}
                <motion.div variants={columnItemVariants} className="space-y-2.5 sm:space-y-3">
                  <h3 className="text-[11px] font-black tracking-wider text-orange-400 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] sm:text-xs">
                    Fokus Layanan
                  </h3>
                  <ul className="space-y-2 text-[11px] font-medium text-stone-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] sm:text-xs">
                    <li className="flex items-start gap-1.5">
                      <span className="text-orange-400">▹</span>
                      <span>Manajemen Inventaris Alat</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-orange-400">▹</span>
                      <span>Reservasi & Booking Slot</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-orange-400">▹</span>
                      <span>Edukasi Perawatan Gear</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-orange-400">▹</span>
                      <span>Penerimaan Aspirasi Siswa</span>
                    </li>
                  </ul>
                </motion.div>

                {/* KOLOM 3: KETENTUAN LAB */}
                <motion.div variants={columnItemVariants} className="space-y-2.5 sm:space-y-3">
                  <h3 className="text-[11px] font-black tracking-wider text-orange-400 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] sm:text-xs">
                    Ketentuan Lab
                  </h3>
                  <ul className="space-y-2 text-[11px] font-medium text-stone-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] sm:text-xs">
                    <li className="flex items-start gap-1.5">
                      <span className="text-orange-400">•</span>
                      <span>Wajib membawa Kartu Pelajar asli</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-orange-400">•</span>
                      <span>Pengecekan fisik (QC) alat di lab</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-orange-400">•</span>
                      <span>Format memori wajib di dalam kamera</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-orange-400">•</span>
                      <span>Denda keterlambatan berlaku otomatis</span>
                    </li>
                  </ul>
                </motion.div>

                {/* KOLOM 4: JAM OPERASIONAL STUDIO */}
                <motion.div variants={columnItemVariants} className="space-y-2.5 sm:space-y-3">
                  <h3 className="text-[11px] font-black tracking-wider text-orange-400 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] sm:text-xs">
                    Jam Operasional
                  </h3>
                  <ul className="space-y-2 text-[11px] font-medium text-stone-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] sm:space-y-2.5 sm:text-xs">
                    <li className="flex items-center justify-between gap-2 border-b border-white/15 pb-1.5">
                      <span>Senin – Jumat</span>
                      <span className="font-bold text-white">08.00 – 15.00</span>
                    </li>
                    <li className="flex items-center justify-between gap-2 border-b border-white/15 pb-1.5">
                      <span>Istirahat Siang</span>
                      <span className="font-bold text-stone-300">12.00 – 13.00</span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span>Sabtu – Minggu</span>
                      <span className="font-bold text-orange-400">Libur / Tutup</span>
                    </li>
                  </ul>
                </motion.div>
              </div>
            </div>

            {/* BAR BAWAH: LEGAL & SOCIAL */}
            <motion.div
              variants={columnItemVariants}
              className="relative z-10 flex flex-col items-center justify-between gap-5 border-t border-white/20 pt-6 text-[11px] font-medium text-stone-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] md:flex-row"
            >
              <div className="flex flex-1 justify-center gap-3 md:justify-start">
                <span>CamHub Studio V.1.0</span>
                <span className="text-white/30">|</span>
                <span>Sistem Terpusat Studio</span>
              </div>

              <div className="flex flex-1 justify-center text-center">
                <p>
                  © {new Date().getFullYear()} <span className="font-bold text-white">CamHub</span>. Proyek Ujikom oleh <span className="font-bold text-orange-400">Syahril Nursidik</span>.
                </p>
              </div>

              <div className="flex flex-1 items-center justify-center space-x-5 text-stone-200 md:justify-end">
                <a href="https://www.instagram.com/ishaqnirwasita256?lqvp=ZDFlamdsdDdwaHFr" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-orange-400" aria-label="Instagram">
                  <FaInstagram size={17} />
                </a>
                <a href="https://www.tiktok.com/@scottbukansecott?_r=1&_t=ZS-9C9h1zzQxKn" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-orange-400" aria-label="TikTok">
                  <FaTiktok size={16} />
                </a>
                <a href="https://wa.me/6281323228806?text=Halo%20Admin%20CamHub%2C%20saya%20ingin%20bertanya%20terkait%20peminjaman%20alat%20studio." target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-orange-400" aria-label="WhatsApp">
                  <FaWhatsapp size={17} />
                </a>
                <a href="https://t.me/ishaqnirwasita256" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-orange-400" aria-label="Telegram">
                  <FaTelegram size={17} />
                </a>
                <a
                   href="mailto:syahrilking8@gmail.com?subject=Bantuan%20CamHub%20Studio" className="transition-colors hover:text-orange-400" aria-label="Email Studio">
                  <Mail size={17} />
                </a>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </footer>
  );
}
