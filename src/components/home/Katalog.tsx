import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import { motion } from 'framer-motion';
import {
  Aperture,
  Timer,
  Hammer,
  AlertCircle,
  Zap,
  Clock,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { CustomSwal } from '../../lib/CustomSwal';
import { supabase } from '../../lib/supabase';
import { evaluateStudentClearance } from '../../logics/admin/crew.helpers';
import type { BorrowRequestItem, ProfileItem } from '../../types/database';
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

const CARD_REVEAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function Katalog({
  isDark = true,
  onRequireAuth,
}: KatalogProps) {
  const { cameras, queuedCameraIds, loading, refreshQueue } = useKatalogData();

  const [activeFilter, setActiveFilter] = useState<string>('Semua Alat');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedCamera, setSelectedCamera] = useState<CameraItem | null>(null);
  const [checkingClearanceId, setCheckingClearanceId] = useState<string | null>(
    null
  );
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

  const filteredCameras = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return cameras.filter((item) => {
      const matchesCategory = matchesCameraFilter(item, activeFilter);
      if (!matchesCategory) return false;
      if (!query) return true;

      const nama = (item.nama_barang || '').toLowerCase();
      const tipe = (item.tipe || '').toLowerCase();
      return nama.includes(query) || tipe.includes(query);
    });
  }, [cameras, activeFilter, searchQuery]);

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
    resetKey: `${activeFilter}-${searchQuery.trim().toLowerCase()}-${filteredCameras.length}-${isDesktopMd}`,
  });

  // Kunci semua animasi sweep ke titik startTime = 0 agar 100% serempak tanpa drift
  const syncSweepAnimations = useCallback(() => {
    const root = sectionRef.current;
    if (!root || typeof root.getAnimations !== 'function') return;

    const animations = root.getAnimations({ subtree: true });
    for (const anim of animations) {
      if (
        'animationName' in anim &&
        (anim as CSSAnimation).animationName === 'katalogLightSweep'
      ) {
        try {
          anim.startTime = 0;
        } catch {
          // Abaikan jika browser belum siap menyetel startTime
        }
      }
    }
  }, [sectionRef]);

  useLayoutEffect(() => {
    if (isBookingModalOpen) return;
    syncSweepAnimations();
  }, [
    isBookingModalOpen,
    loading,
    activeFilter,
    searchQuery,
    filteredCameras.length,
    isDesktopMd,
    isMarqueeActive,
    isDark,
    failedImages,
    syncSweepAnimations,
  ]);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;

    const handleAnimStart = (e: AnimationEvent) => {
      if (e.animationName === 'katalogLightSweep') {
        syncSweepAnimations();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !isBookingModalOpen) {
        syncSweepAnimations();
      }
    };

    root.addEventListener('animationstart', handleAnimStart, true);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      root.removeEventListener('animationstart', handleAnimStart, true);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [sectionRef, isBookingModalOpen, syncSweepAnimations]);

  const sweepGradient = isDark
    ? 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.52) 50%, rgba(255,255,255,0) 100%)'
    : 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.88) 50%, rgba(255,255,255,0) 100%)';

  const handleOpenBooking = async (item: CameraItem) => {
    if (consumeWasDragged() || checkingClearanceId) return;

    setCheckingClearanceId(item.id);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        onRequireAuth?.();
        return;
      }

      const [profRes, reqRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .maybeSingle(),
        supabase
          .from('borrow_requests')
          .select('*')
          .eq('user_id', session.user.id)
          .eq('status_request', 'Approved'),
      ]);

      const cameraMap = new Map<string, CameraItem>(
        cameras.map((cam) => [cam.id, cam])
      );

      const clearance = evaluateStudentClearance(
        (profRes.data as ProfileItem | null) ?? null,
        (reqRes.data as BorrowRequestItem[]) ?? [],
        cameraMap
      );

      if (!clearance.canBorrow) {
        await CustomSwal.fire({
          icon: 'error',
          title: 'Akun Ditangguhkan (Hold)',
          text:
            clearance.blockReason ||
            'Akun kamu sedang ditangguhkan sementara oleh petugas studio. Silakan konfirmasi ke lab.',
        });
        return;
      }

      setSelectedCamera(item);
      setIsBookingModalOpen(true);
    } finally {
      setCheckingClearanceId(null);
    }
  };

  const handleCloseBookingModal = () => {
    setIsBookingModalOpen(false);
    refreshQueue();
  };

  const renderCameraCard = (
    item: CameraItem,
    keyId: string,
    options: {
      animateReveal?: boolean;
      index?: number;
      extraClass?: string;
    } = {}
  ) => {
    const { animateReveal = false, index = 0, extraClass = '' } = options;
    const isMaintenance = item.status === 'Maintenance';
    const hasQueueToday = queuedCameraIds.has(item.id);
    const isCheckingThisCard = checkingClearanceId === item.id;

    const imgSrc = failedImages[item.id]
      ? '/kamera.webp'
      : item.image_url || '/kamera.webp';

    const cardBody = (
      <div
        style={
          isDark
            ? {
                backgroundImage:
                  'linear-gradient(155deg, rgba(255, 255, 255, 0.065) 0%, rgba(251, 146, 60, 0.03) 38%, rgba(8, 7, 7, 0) 75%)',
              }
            : undefined
        }
        className={`relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-3.5 [backface-visibility:hidden] transition-colors duration-300 sm:rounded-[2rem] sm:p-5 ${
          isDark
            ? 'border border-orange-400/40 bg-[#080707]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_0_0_1px_rgba(251,146,60,0.12)] hover:border-orange-300/65'
            : 'border border-stone-300/90 bg-white shadow-[0_1px_3px_rgba(28,25,23,0.04)] hover:border-orange-400/80'
        }`}
      >
        {/* Baris Atas: Badge Status & Jumlah Stok Unit */}
        <div className="relative z-10 flex w-full items-center justify-between gap-2">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border sm:h-9 sm:w-9 sm:rounded-2xl ${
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

          <span
            className={`rounded-full px-2 py-0.5 text-[9px] font-bold sm:px-2.5 sm:text-[10px] ${
              isDark
                ? 'border border-white/10 bg-white/[0.06] text-stone-300'
                : 'border border-stone-200/80 bg-stone-100/90 text-stone-600'
            }`}
          >
            {Math.max(1, item.stok ?? 1)} Unit
          </span>
        </div>

        {/* Foto Produk di Dalam Kartu + Sweep Ter-masking di Bentuk Fisik Alat */}
        <div className="pointer-events-none relative z-10 mx-auto mt-2 flex h-20 w-24 items-center justify-center sm:mt-3 sm:h-28 sm:w-32">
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

          {/* Lapisan Sweep Khusus Siluet Alat */}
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
                animationDelay: '0s',
                animationPlayState: isBookingModalOpen ? 'paused' : 'running',
              }}
              className="absolute top-1/2 left-1/2 h-[600px] w-[96px]"
            />
          </div>
        </div>

        {/* Nama & Kategori Alat */}
        <div className="relative z-10 mt-2.5 flex w-full flex-col items-center text-center sm:mt-3">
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
        <div className="relative z-10 mt-3.5 flex w-full justify-center sm:mt-5">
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
              disabled={Boolean(checkingClearanceId)}
              onClick={() => handleOpenBooking(item)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-[10.5px] font-bold transition active:scale-95 disabled:opacity-60 sm:gap-2 sm:px-6 sm:py-3 sm:text-xs ${
                isDark
                  ? 'border-[#f26500]/35 bg-[#f26500]/12 text-[#ff9e3d] hover:border-[#ff881a]/55 hover:bg-[#f26500]/20'
                  : 'border-orange-200 bg-orange-50 text-orange-600 hover:border-orange-300 hover:bg-orange-100'
              }`}
            >
              {isCheckingThisCard ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin sm:h-4 sm:w-4" />
              ) : (
                <Clock className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              )}{' '}
              Lihat Antrian
            </button>
          ) : (
            <button
              disabled={Boolean(checkingClearanceId)}
              onClick={() => handleOpenBooking(item)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[10.5px] font-bold text-white transition active:scale-95 disabled:opacity-60 sm:gap-2 sm:px-6 sm:py-3 sm:text-xs ${
                isDark
                  ? 'bg-[#f26500] shadow-md shadow-[#f26500]/30 hover:bg-[#ff7714]'
                  : 'bg-orange-600 shadow-2xs shadow-orange-600/20 hover:bg-orange-500'
              }`}
            >
              {isCheckingThisCard ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin sm:h-4 sm:w-4" />
              ) : (
                <Zap className="h-3.5 w-3.5 shrink-0 fill-white/20 sm:h-4 sm:w-4" />
              )}{' '}
              Pinjam
            </button>
          )}
        </div>

        {/* Sweep Cahaya Khusus Badan Kartu */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-3xl sm:rounded-[2rem]"
        >
          <span
            style={{
              background: sweepGradient,
              animation:
                'katalogLightSweep 5.5s cubic-bezier(0.37, 0, 0.63, 1) infinite',
              animationDelay: '0s',
              animationPlayState: isBookingModalOpen ? 'paused' : 'running',
            }}
            className="absolute top-1/2 left-1/2 h-[600px] w-[96px]"
          />
        </div>
      </div>
    );

    if (!animateReveal) {
      return (
        <div
          key={`${activeFilter}-${keyId}`}
          className={`overflow-hidden rounded-3xl transition-transform duration-300 hover:-translate-y-1 sm:rounded-[2rem] ${extraClass}`}
        >
          {cardBody}
        </div>
      );
    }

    return (
      <motion.div
        key={`${activeFilter}-${keyId}`}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: false, amount: 0.08 }}
        className={`overflow-hidden rounded-3xl transition-transform duration-300 hover:-translate-y-1 sm:rounded-[2rem] ${extraClass}`}
      >
        <motion.div
          variants={{
            hidden: { y: '42%', scale: 0.98, opacity: 0 },
            visible: {
              y: '0%',
              scale: 1,
              opacity: 1,
              transition: {
                duration: 0.48,
                delay: (index % 8) * 0.028,
                ease: CARD_REVEAL_EASE,
                opacity: {
                  duration: 0.28,
                  delay: (index % 8) * 0.028,
                  ease: 'easeOut',
                },
              },
            },
          }}
          className="h-full"
        >
          {cardBody}
        </motion.div>
      </motion.div>
    );
  };

  const marqueeGridClasses =
    'grid shrink-0 grid-flow-col grid-rows-2 auto-cols-[164px] gap-3.5 sm:auto-cols-[220px] sm:gap-5 md:auto-cols-[260px] lg:auto-cols-[288px] lg:gap-6';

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
        isDark={isDark}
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

        {/* KOLOM PENCARIAN ALAT */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.5, delay: 0.12 }}
          className="mx-auto mt-7 max-w-md"
        >
          <div className="relative flex items-center">
            <Search
              className={`pointer-events-none absolute left-4 h-4 w-4 transition-colors ${
                searchQuery
                  ? isDark
                    ? 'text-[#ff881a]'
                    : 'text-orange-600'
                  : isDark
                    ? 'text-stone-500'
                    : 'text-stone-400'
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kamera, lensa, tripod, atau lighting..."
              aria-label="Cari peralatan inventaris"
              className={`w-full rounded-full border py-2.5 pr-10 pl-11 text-xs font-medium outline-none transition-all duration-200 sm:py-3 sm:text-sm ${
                isDark
                  ? 'border-orange-400/25 bg-[#0c0a09]/90 text-stone-100 placeholder:text-stone-500 focus:border-[#f26500] focus:shadow-[0_0_0_3px_rgba(242,101,0,0.16)]'
                  : 'border-stone-300/90 bg-white text-[#1c1917] placeholder:text-stone-400 shadow-2xs focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(234,88,12,0.12)]'
              }`}
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className={`absolute right-3 flex h-6 w-6 items-center justify-center rounded-full transition active:scale-90 ${
                  isDark
                    ? 'bg-white/10 text-stone-300 hover:bg-white/20 hover:text-white'
                    : 'bg-stone-100 text-stone-500 hover:bg-stone-200 hover:text-stone-800'
                }`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-7 flex flex-wrap justify-center gap-5 sm:mt-8 sm:gap-10"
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
          <div className="mt-14 flex flex-col items-center gap-3 text-center">
            <p className="text-sm text-stone-400">
              {searchQuery.trim()
                ? `Tidak ada alat yang cocok dengan "${searchQuery.trim()}".`
                : 'Tidak ada alat ditemukan untuk kategori ini.'}
            </p>
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={`rounded-full border px-4 py-1.5 text-xs font-bold transition active:scale-95 ${
                  isDark
                    ? 'border-[#f26500]/40 bg-[#f26500]/15 text-[#ff9e3d] hover:bg-[#f26500]/25'
                    : 'border-orange-200 bg-orange-50 text-orange-600 hover:bg-orange-100'
                }`}
              >
                Reset Pencarian
              </button>
            )}
          </div>
        ) : !isMarqueeActive ? (
          <div className="mt-6 flex justify-center sm:mt-8">
            <div
              className={`flex w-full flex-wrap justify-center gap-3.5 py-2 sm:gap-5 lg:gap-6 ${
                filteredCameras.length === 3 ? 'max-w-[630px]' : ''
              }`}
            >
              {filteredCameras.map((item, idx) =>
                renderCameraCard(item, item.id, {
                  animateReveal: true,
                  index: idx,
                  extraClass:
                    filteredCameras.length === 3
                      ? 'w-[calc(50%-7px)] sm:w-[calc(50%-10px)]'
                      : 'w-[calc(50%-7px)] sm:w-[calc(50%-10px)] md:w-[calc(25%-18px)]',
                })
              )}
            </div>
          </div>
        ) : (
          /* Animasi reveal vertikal ditempatkan di luar viewportRef agar tidak ikut ter-reset saat marquee bergeser */
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.1 }}
            transition={{ duration: 0.55, ease: CARD_REVEAL_EASE }}
            className="mt-6 sm:mt-8"
          >
            <div ref={viewportRef} className="relative -mx-4 overflow-hidden sm:-mx-8">
              {/* Feather Gradient Halus di Tepi Kiri (0% beban blur GPU) */}
              <div
                aria-hidden="true"
                style={{
                  background: isDark
                    ? 'linear-gradient(to right, #080707 0%, rgba(8,7,7,0.92) 28%, rgba(8,7,7,0.45) 64%, rgba(8,7,7,0) 100%)'
                    : 'linear-gradient(to right, #fafaf9 0%, rgba(250,250,249,0.92) 28%, rgba(250,250,249,0.45) 64%, rgba(250,250,249,0) 100%)',
                }}
                className="pointer-events-none absolute inset-y-0 left-0 z-30 w-8 sm:w-14"
              />

              {/* Feather Gradient Halus di Tepi Kanan (0% beban blur GPU) */}
              <div
                aria-hidden="true"
                style={{
                  background: isDark
                    ? 'linear-gradient(to left, #080707 0%, rgba(8,7,7,0.92) 28%, rgba(8,7,7,0.45) 64%, rgba(8,7,7,0) 100%)'
                    : 'linear-gradient(to left, #fafaf9 0%, rgba(250,250,249,0.92) 28%, rgba(250,250,249,0.45) 64%, rgba(250,250,249,0) 100%)',
                }}
                className="pointer-events-none absolute inset-y-0 right-0 z-30 w-8 sm:w-14"
              />

              <div
                ref={trackRef}
                {...handlers}
                style={{ willChange: 'transform' }}
                className="flex w-max cursor-grab gap-x-3.5 px-4 py-2 select-none active:cursor-grabbing sm:gap-x-5 sm:px-8 lg:gap-x-6"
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
              className={`mt-3 text-center text-[11px] font-medium ${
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
