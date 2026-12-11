import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Aperture,
  Timer,
  Hammer,
  AlertCircle,
  Zap,
  Clock,
  Loader2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import BookingModal from './BookingModal';
import {
  type CameraItem,
  KATALOG_FILTERS,
  matchesCameraFilter,
} from '../../logics/katalog/katalog.config';
import { useKatalogData } from '../../logics/katalog/useKatalogData';
import { useKatalogMarquee } from '../../logics/katalog/useKatalogMarquee';

interface KatalogProps {
  isDark?: boolean;
  onRequireAuth?: () => void;
}

interface FloatingProductWithSweepProps {
  src: string;
  alt: string;
  sweepGradient: string;
  syncDelay: string;
  paused: boolean;
}

function FloatingProductWithSweep({
  src,
  alt,
  sweepGradient,
  syncDelay,
  paused,
}: FloatingProductWithSweepProps) {
  const [resolvedSrc, setResolvedSrc] = useState(src || '/kamera.webp');

  useEffect(() => {
    setResolvedSrc(src || '/kamera.webp');
  }, [src]);

  return (
    <>
      {/* Foto Produk Melayang */}
      <div className="pointer-events-none absolute -top-11 left-1/2 z-20 h-28 w-28 -translate-x-1/2 sm:-top-16 sm:h-44 sm:w-44">
        <img
          src={resolvedSrc}
          alt={alt}
          draggable={false}
          className="h-full w-full object-contain"
          onError={() => {
            if (resolvedSrc !== '/kamera.webp') {
              setResolvedSrc('/kamera.webp');
            }
          }}
        />
      </div>

      {/* Sweep Ter-masking Hanya di Bentuk Fisik Alat & Sejajar 100% dengan Kartu */}
      <div
        aria-hidden="true"
        style={{
          WebkitMaskImage: `url("${resolvedSrc}")`,
          maskImage: `url("${resolvedSrc}")`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center top',
          maskPosition: 'center top',
        }}
        className="pointer-events-none absolute inset-x-0 -top-11 bottom-0 z-20 overflow-hidden [--cam-mask:7rem_7rem] [mask-size:var(--cam-mask)] [-webkit-mask-size:var(--cam-mask)] sm:-top-16 sm:[--cam-mask:11rem_11rem]"
      >
        <span
          style={{
            background: sweepGradient,
            animation:
              'katalogLightSweep 5.5s cubic-bezier(0.37, 0, 0.63, 1) infinite',
            animationDelay: syncDelay,
            animationPlayState: paused ? 'paused' : 'running',
          }}
          className="absolute top-1/2 left-1/2 h-[600px] w-[104px]"
        />
      </div>
    </>
  );
}

export default function Katalog({
  isDark = true,
  onRequireAuth,
}: KatalogProps) {
  const { cameras, queuedCameraIds, loading, refreshQueue } = useKatalogData();

  const [activeFilter, setActiveFilter] = useState<string>('Semua Alat');
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedCamera, setSelectedCamera] = useState<CameraItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, true>>({});
  const [isDesktopMd, setIsDesktopMd] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktopMd(e.matches);
    setIsDesktopMd(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const filteredCameras = useMemo(
    () => cameras.filter((item) => matchesCameraFilter(item, activeFilter)),
    [cameras, activeFilter]
  );

  const maxStaticItems = isDesktopMd ? 8 : 4;
  const isMarqueeActive = filteredCameras.length > maxStaticItems;

  const {
    sectionRef,
    viewportRef,
    trackRef,
    primarySetRef,
    cloneSetRef,
    consumeWasDragged,
    handlers,
  } = useKatalogMarquee({
    active: !loading && isMarqueeActive && !isBookingModalOpen,
    resetKey: `${activeFilter}-${filteredCameras.length}-${isDesktopMd}`,
  });

  const sweepGradient = isDark
    ? 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.52) 50%, rgba(255,255,255,0) 100%)'
    : 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.88) 50%, rgba(255,255,255,0) 100%)';

  const syncDelay = useMemo(
    () => `-${((Date.now() % 5500) / 1000).toFixed(3)}s`,
    []
  );

  const handleOpenBooking = async (item: CameraItem) => {
    if (consumeWasDragged()) return;

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) {
      onRequireAuth?.();
      return;
    }

    setSelectedCamera(item);
    setIsBookingModalOpen(true);
  };

  const handleCloseBookingModal = () => {
    setIsBookingModalOpen(false);
    refreshQueue();
  };

  const renderCameraCard = (item: CameraItem, keyId: string, extraClass = '') => {
    const isMaintenance = item.status === 'Maintenance';
    const hasQueueToday = queuedCameraIds.has(item.id);

    const imgSrc = failedImages[item.id]
      ? '/kamera.webp'
      : item.image_url || '/kamera.webp';

    return (
      <div
        key={keyId}
        style={
          isDark
            ? {
                backgroundImage:
                  'linear-gradient(155deg, rgba(255, 255, 255, 0.065) 0%, rgba(251, 146, 60, 0.03) 38%, rgba(8, 7, 7, 0) 75%)',
              }
            : undefined
        }
        className={`relative flex flex-col justify-between rounded-3xl p-3.5 pt-16 [backface-visibility:hidden] [transform:translateZ(0)] transition-[transform,border-color] duration-300 hover:-translate-y-1 sm:rounded-[2rem] sm:p-6 sm:pt-24 ${
          isDark
            ? 'border border-orange-400/40 bg-[#080707]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_0_0_1px_rgba(251,146,60,0.12)] hover:border-orange-300/65'
            : 'bg-white shadow-md shadow-stone-200/70'
        } ${extraClass}`}
      >
        {/* Badge Status */}
        <div
          className={`absolute top-3 left-3 z-10 flex h-7 w-7 items-center justify-center rounded-xl border sm:top-4 sm:left-4 sm:h-9 sm:w-9 sm:rounded-2xl ${
            isMaintenance
              ? isDark
                ? 'border-amber-500/30 bg-amber-500/12 text-amber-400'
                : 'border-amber-200 bg-amber-50 text-amber-600'
              : hasQueueToday
                ? isDark
                  ? 'border-sky-500/30 bg-sky-500/12 text-sky-400'
                  : 'border-blue-200 bg-blue-50 text-blue-600'
                : isDark
                  ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-400'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-600'
          }`}
          title={
            isMaintenance
              ? 'Status: Perbaikan'
              : hasQueueToday
                ? 'Ada antrian jadwal aktif'
                : 'Jadwal hari ini masih kosong'
          }
        >
          {isMaintenance ? (
            <Hammer className="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5" />
          ) : hasQueueToday ? (
            <Timer className="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5" />
          ) : (
            <Aperture className="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5" />
          )}
        </div>

        {/* Jumlah Stok Unit */}
        <span
          className={`absolute top-3.5 right-3.5 z-10 rounded-full px-2 py-0.5 text-[9px] font-bold sm:top-5 sm:right-5 sm:px-2.5 sm:text-[10px] ${
            isDark
              ? 'border border-white/10 bg-white/[0.06] text-stone-300'
              : 'bg-stone-100/90 text-stone-500'
          }`}
        >
          {Math.max(1, item.stok ?? 1)} Unit
        </span>

        {/* Foto Produk Melayang + Sweep Ter-masking Hanya di Bentuk Fisik Alat */}
        <div className="pointer-events-none absolute -top-11 left-1/2 z-20 h-28 w-28 -translate-x-1/2 sm:-top-16 sm:h-44 sm:w-44">
          <img
            src={imgSrc}
            alt={item.nama_barang}
            draggable={false}
            className="h-full w-full object-contain"
            onError={() => {
              if (!failedImages[item.id]) {
                setFailedImages((prev) => ({ ...prev, [item.id]: true }));
              }
            }}
          />

          {/* Lapisan Sweep Khusus Siluet Alat (Area Transparan Tetap Bersih) */}
          <div
            aria-hidden="true"
            style={{
              WebkitMaskImage: `url("${imgSrc}")`,
              maskImage: `url("${imgSrc}")`,
              WebkitMaskSize: 'contain',
              maskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
            }}
            className="absolute inset-0 overflow-hidden"
          >
            <span
              style={{
                background: sweepGradient,
                animation:
                  'katalogLightSweep 5.5s cubic-bezier(0.37, 0, 0.63, 1) infinite',
                animationDelay: syncDelay,
                animationPlayState: isBookingModalOpen ? 'paused' : 'running',
              }}
              className="absolute top-[calc(50%+75px)] left-1/2 h-[600px] w-[96px] sm:top-[calc(50%+100px)]"
            />
          </div>
        </div>

        {/* Nama & Kategori Alat */}
        <div className="relative z-10 mt-2 flex w-full flex-col items-center text-center sm:mt-4">
          <span className="line-clamp-1 text-[9px] font-bold tracking-widest text-stone-400 uppercase sm:text-[10px]">
            {item.tipe || 'Peralatan Lab'}
          </span>
          <h3
            className={`mt-1 line-clamp-1 font-['Playfair_Display',serif] text-sm font-bold leading-tight sm:mt-1.5 sm:text-lg ${
              isDark ? 'text-stone-100' : 'text-[#1c1917]'
            }`}
          >
            {item.nama_barang}
          </h3>
        </div>

        {/* Tombol Aksi */}
        <div className="relative z-10 mt-4 flex w-full justify-center sm:mt-6">
          {isMaintenance ? (
            <button
              disabled
              className={`flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-[10.5px] font-bold sm:gap-2 sm:px-6 sm:py-3 sm:text-xs ${
                isDark
                  ? 'border-amber-500/25 bg-amber-500/10 text-amber-400/90'
                  : 'border-amber-200 bg-amber-50 text-amber-600 opacity-80'
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" /> Perbaikan
            </button>
          ) : hasQueueToday ? (
            <button
              onClick={() => handleOpenBooking(item)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-[10.5px] font-bold transition active:scale-95 sm:gap-2 sm:px-6 sm:py-3 sm:text-xs ${
                isDark
                  ? 'border-[#f26500]/35 bg-[#f26500]/12 text-[#ff9e3d] hover:border-[#ff881a]/55 hover:bg-[#f26500]/20'
                  : 'border-orange-200 bg-orange-50 text-orange-600 hover:border-orange-300 hover:bg-orange-100'
              }`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" /> Lihat Antrian
            </button>
          ) : (
            <button
              onClick={() => handleOpenBooking(item)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[10.5px] font-bold text-white shadow-md transition active:scale-95 sm:gap-2 sm:px-6 sm:py-3 sm:text-xs ${
                isDark
                  ? 'bg-[#f26500] shadow-[#f26500]/30 hover:bg-[#ff7714]'
                  : 'bg-orange-600 shadow-orange-600/25 hover:bg-orange-500'
              }`}
            >
              <Zap className="h-3.5 w-3.5 shrink-0 fill-white/20 sm:h-4 sm:w-4" /> Pinjam
            </button>
          )}
        </div>

        {/* Sweep Cahaya Khusus Badan Kartu (Persis Inventory Admin) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-3xl sm:rounded-[2rem]"
        >
          <span
            style={{
              background: sweepGradient,
              animation:
                'katalogLightSweep 5.5s cubic-bezier(0.37, 0, 0.63, 1) infinite',
              animationDelay: syncDelay,
              animationPlayState: isBookingModalOpen ? 'paused' : 'running',
            }}
            className="absolute top-1/2 left-1/2 h-[600px] w-[96px]"
          />
        </div>
      </div>
    );
  };

  const marqueeGridClasses =
    'grid shrink-0 grid-flow-col grid-rows-2 auto-cols-[164px] gap-x-3.5 gap-y-14 sm:auto-cols-[220px] sm:gap-x-5 sm:gap-y-20 md:auto-cols-[260px] lg:auto-cols-[288px] lg:gap-x-6';

  return (
    <section
      ref={sectionRef}
      id="katalog"
      className={`relative overflow-hidden py-16 transition-colors duration-300 sm:py-24 ${
        isDark ? 'bg-[#080707]' : 'bg-[#fafaf9]'
      }`}
    >
      <style>{`
        @keyframes katalogLightSweep {
          0% {
            transform: translate(-50%, -50%) rotate(45deg) translate3d(-320px, 0, 0);
            opacity: 1;
          }
          47% {
            transform: translate(-50%, -50%) rotate(45deg) translate3d(320px, 0, 0);
            opacity: 1;
          }
          48%,
          100% {
            transform: translate(-50%, -50%) rotate(45deg) translate3d(320px, 0, 0);
            opacity: 0;
          }
        }
      `}</style>

      {/* =========================================================
          STUDIO SOFTBOX LIGHT SHAFTS (100% CSS STATIS, 0 BLUR GPU)
         ========================================================= */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      >
        {/* Garis tipis bibir softbox melebar tepat di bawah foto SessionOne */}
        {isDark && (
          <div
            className="absolute inset-x-0 top-0 h-[1px]"
            style={{
              background:
                'linear-gradient(90deg, transparent 4%, rgba(255, 255, 255, 0.2) 50%, transparent 96%)',
            }}
          />
        )}

        {/* Pendaran Softbox Utama Lebar & Memanjang Sampai Bawah Kartu */}
        <div
          className="absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 120% 96% at 50% 0%, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.055) 46%, rgba(255, 255, 255, 0.018) 76%, rgba(8, 7, 7, 0) 98%)'
              : 'radial-gradient(ellipse 120% 96% at 50% 0%, rgba(255, 255, 255, 0.8) 0%, rgba(250, 250, 249, 0) 85%)',
          }}
        />

        {/* Sorot Softbox Membuka Lebar ke Kiri Bawah */}
        <div
          style={{
            background: isDark
              ? 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.025) 22%, rgba(255, 255, 255, 0.068) 50%, rgba(255, 255, 255, 0.025) 78%, transparent 100%)'
              : 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.28) 50%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.65) 62%, transparent 98%)',
            maskImage:
              'linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.65) 62%, transparent 98%)',
          }}
          className="absolute -top-12 left-[24%] h-[108%] w-[280px] origin-top rotate-[20deg] sm:left-[34%] sm:w-[460px]"
        />

        {/* Sorot Softbox Membuka Lebar ke Kanan Bawah */}
        <div
          style={{
            background: isDark
              ? 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.025) 22%, rgba(255, 255, 255, 0.068) 50%, rgba(255, 255, 255, 0.025) 78%, transparent 100%)'
              : 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.28) 50%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.65) 62%, transparent 98%)',
            maskImage:
              'linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.65) 62%, transparent 98%)',
          }}
          className="absolute -top-12 right-[24%] h-[108%] w-[280px] origin-top -rotate-[20deg] sm:right-[34%] sm:w-[460px]"
        />
      </div>

      <BookingModal
        isOpen={isBookingModalOpen}
        onClose={handleCloseBookingModal}
        camera={selectedCamera}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8">
        <div className="text-center">
          <motion.h2
            initial={{ opacity: 0, y: -20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.6 }}
            className={`font-['Playfair_Display',serif] text-3xl font-bold sm:text-4xl ${
              isDark ? 'text-stone-100' : 'text-[#1c1917]'
            }`}
          >
            Katalog Inventaris
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className={`mt-3 text-sm ${
              isDark ? 'text-stone-400' : 'text-stone-500'
            }`}
          >
            Pilih dan pinjam peralatan produksi yang kamu butuhkan untuk proyek multimedia-mu.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-10 flex flex-wrap justify-center gap-5 sm:gap-10"
        >
          {KATALOG_FILTERS.map((filter) => (
            <motion.button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              animate={{
                scale: activeFilter === filter ? 1.08 : 1,
                y: activeFilter === filter ? -3 : 0,
              }}
              whileHover={activeFilter === filter ? {} : { scale: 1.08, y: -3 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 17 }}
              className={`relative pb-2 text-xs font-semibold outline-none transition-colors duration-200 sm:text-sm ${
                activeFilter === filter
                  ? isDark
                    ? 'text-[#ff881a]'
                    : 'text-orange-600'
                  : isDark
                    ? 'text-stone-400 hover:text-stone-200'
                    : 'text-stone-400 hover:text-stone-700'
              }`}
            >
              <span>{filter}</span>
              {activeFilter === filter && (
                <motion.div
                  layoutId="underline-filter"
                  className={`absolute bottom-0 left-0 h-0.5 w-full rounded-full ${
                    isDark ? 'bg-[#f26500]' : 'bg-orange-600'
                  }`}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
            </motion.button>
          ))}
        </motion.div>

        {loading ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3">
            <Loader2
              className={`h-8 w-8 animate-spin ${
                isDark ? 'text-[#f26500]' : 'text-orange-600'
              }`}
            />
            <span className="text-xs font-medium text-stone-400">
              Memuat inventaris dari database...
            </span>
          </div>
        ) : filteredCameras.length === 0 ? (
          <div className="mt-16 text-center text-sm text-stone-400">
            Tidak ada alat ditemukan untuk kategori ini.
          </div>
        ) : !isMarqueeActive ? (
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.55 }}
            className="mt-4 flex justify-center sm:mt-6"
          >
            <div
              className={`flex w-full flex-wrap justify-center gap-x-3.5 gap-y-14 pt-13 pb-4 sm:gap-x-5 sm:gap-y-20 sm:pt-18 lg:gap-x-6 ${
                filteredCameras.length === 3 ? 'max-w-[630px]' : ''
              }`}
            >
              {filteredCameras.map((item) =>
                renderCameraCard(
                  item,
                  item.id,
                  filteredCameras.length === 3
                    ? 'w-[calc(50%-7px)] sm:w-[calc(50%-10px)]'
                    : 'w-[calc(50%-7px)] sm:w-[calc(50%-10px)] md:w-[calc(25%-18px)]'
                )
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.12 }}
            transition={{ duration: 0.6 }}
            className="mt-4 sm:mt-6"
          >
            <div ref={viewportRef} className="relative -mx-4 overflow-hidden sm:-mx-8">
              {/* Feather Gradient Halus di Tepi Kiri (0% beban blur GPU) */}
              <div
                aria-hidden="true"
                style={{
                  background: isDark
                    ? 'linear-gradient(to right, #080707 0%, rgba(8,7,7,0.92) 28%, rgba(8,7,7,0.45) 64%, rgba(8,7,7,0) 100%)'
                    : 'linear-gradient(to right, #fafaf9 0%, rgba(250,250,249,0.92) 28%, rgba(255,255,255,0.45) 64%, rgba(250,250,249,0) 100%)',
                }}
                className="pointer-events-none absolute inset-y-0 left-0 z-30 w-8 sm:w-14"
              />

              {/* Feather Gradient Halus di Tepi Kanan (0% beban blur GPU) */}
              <div
                aria-hidden="true"
                style={{
                  background: isDark
                    ? 'linear-gradient(to left, #080707 0%, rgba(8,7,7,0.92) 28%, rgba(8,7,7,0.45) 64%, rgba(8,7,7,0) 100%)'
                    : 'linear-gradient(to left, #fafaf9 0%, rgba(250,250,249,0.92) 28%, rgba(255,255,255,0.45) 64%, rgba(250,250,249,0) 100%)',
                }}
                className="pointer-events-none absolute inset-y-0 right-0 z-30 w-8 sm:w-14"
              />

              <div
                ref={trackRef}
                {...handlers}
                style={{ willChange: 'transform' }}
                className="flex w-max cursor-grab gap-x-3.5 px-4 pt-13 pb-4 select-none active:cursor-grabbing sm:gap-x-5 sm:px-8 sm:pt-18 lg:gap-x-6"
              >
                {/* Set Asli */}
                <div ref={primarySetRef} className={marqueeGridClasses}>
                  {filteredCameras.map((item) =>
                    renderCameraCard(item, `setA-${item.id}`)
                  )}
                </div>

                {/* Set Kloningan untuk Loop Seamless */}
                <div ref={cloneSetRef} aria-hidden="true" className={marqueeGridClasses}>
                  {filteredCameras.map((item) =>
                    renderCameraCard(item, `setB-${item.id}`)
                  )}
                </div>
              </div>
            </div>

            <p
              className={`mt-2 text-center text-[11px] font-medium ${
                isDark ? 'text-stone-500' : 'text-stone-400'
              }`}
            >
              Sentuh & geser untuk menjelajahi inventaris secara manual ↔
            </p>
          </motion.div>
        )}
      </div>
    </section>
  );
}
