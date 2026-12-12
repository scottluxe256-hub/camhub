import React from 'react';
import { motion } from 'framer-motion';
import IshaqMascot from './IshaqMascot';
import { DESKTOP_ROWS, S1_FEATURES } from '../../logics/S1/s1.data';
import { type CircuitLayout, useSessionOne } from '../../logics/S1/useSessionOne';

interface SessionOneProps {
  isDark?: boolean;
}

const FeatureCircleIcon = React.forwardRef<
  HTMLDivElement,
  {
    icon: React.ReactNode;
    isBell?: boolean;
    size?: 'xs' | 'sm' | 'md';
    paused?: boolean;
    syncDelay?: string;
    isDark?: boolean;
  }
>(({ icon, isBell = false, size = 'md', paused = false, syncDelay = '0ms', isDark = true }, ref) => {
  const dim =
    size === 'xs'
      ? 'h-9 w-9'
      : size === 'sm'
        ? 'h-10 w-10'
        : 'h-12 w-12 lg:h-14 lg:w-14';

  const playState = paused ? 'paused' : 'running';

  const syncedAnimStyle: React.CSSProperties = {
    animationDelay: syncDelay,
    animationPlayState: playState,
  };

  const innerSyncStyle = {
    ...syncedAnimStyle,
    '--s1-sync-delay': syncDelay,
    '--s1-play-state': playState,
  } as React.CSSProperties;

  return (
    <div
      ref={ref}
      className={`relative flex shrink-0 items-center justify-center [contain:layout_style] ${dim}`}
    >
      <span
        aria-hidden="true"
        style={{
          ...syncedAnimStyle,
          visibility: paused ? 'hidden' : 'visible',
        }}
        className="pointer-events-none absolute inset-0 rounded-full border-[1.5px] border-amber-400 animate-[iconRingPulse_4s_ease-out_infinite]"
      />

      <div
        style={syncedAnimStyle}
        className={`relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-full animate-[iconCirclePop_4s_ease-out_infinite] ${
          isDark
            ? 'bg-[#141110] text-orange-400 ring-1 ring-orange-500/45 shadow-[0_0_18px_rgba(249,115,22,0.28)]'
            : 'bg-orange-50 text-orange-600 ring-1 ring-orange-300/80'
        }`}
      >
        <span
          aria-hidden="true"
          style={{
            ...syncedAnimStyle,
            visibility: paused ? 'hidden' : 'visible',
          }}
          className={`pointer-events-none absolute inset-0 rounded-full border animate-[iconGoldOverlayFlash_4s_ease-out_infinite] ${
            isDark
              ? 'border-amber-400/75 bg-amber-500/25'
              : 'border-yellow-500/85 bg-amber-200'
          }`}
        />

        <div
          style={innerSyncStyle}
          className={
            isBell
              ? 's1-sync-scope relative z-10 origin-top animate-[bellRingSwing_4s_ease-in-out_infinite]'
              : 's1-sync-scope relative z-10 animate-[iconMicroShake_4s_ease-in-out_infinite]'
          }
        >
          {icon}
        </div>
      </div>
    </div>
  );
});

function SessionOneCircuitSvg({
  layout,
  isDark,
  paused,
  syncDelay = '0ms',
  isDesktop = false,
}: {
  layout: CircuitLayout | null;
  isDark: boolean;
  paused: boolean;
  syncDelay?: string;
  isDesktop?: boolean;
}) {
  if (!layout) return null;

  const baseTraceStroke = isDark
    ? isDesktop
      ? '#3e3530'
      : '#38302b'
    : isDesktop
      ? '#dad5cf'
      : '#dfdad5';
  const nodeBg = isDark ? '#080707' : '#fafaf9';
  const nodeStroke = isDark ? '#524741' : '#cfc9c3';

  const animStyle: React.CSSProperties = {
    animationDelay: syncDelay,
    animationPlayState: paused ? 'paused' : 'running',
  };

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible [backface-visibility:hidden] [contain:layout_style_paint] [transform:translateZ(0)]"
    >
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {layout.traces.map((t) => (
          <path
            key={t.id}
            d={t.d}
            stroke={baseTraceStroke}
            strokeWidth={isDesktop ? 3.5 : 2.2}
          />
        ))}
      </g>

      <g
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        shapeRendering="optimizeSpeed"
      >
        {layout.traces.map((t) => (
          <g key={t.id}>
            <path
              d={t.d}
              pathLength={100}
              stroke={isDark ? '#ea580c' : '#ef4444'}
              strokeWidth={
                isDesktop ? (isDark ? 28 : 22) : isDark ? 15.5 : 11.5
              }
              strokeOpacity={
                isDesktop ? (isDark ? 0.25 : 0.18) : isDark ? 0.16 : 0.12
              }
              className="s1-beam-halo"
              style={animStyle}
            />
            <path
              d={t.d}
              pathLength={100}
              stroke="#f97316"
              strokeWidth={
                isDesktop ? (isDark ? 18 : 14) : isDark ? 9.8 : 7.3
              }
              strokeOpacity={
                isDesktop ? (isDark ? 0.48 : 0.36) : isDark ? 0.34 : 0.26
              }
              className="s1-beam-aura"
              style={animStyle}
            />
            <path
              d={t.d}
              pathLength={100}
              stroke={isDark ? '#fbbf24' : '#fb923c'}
              strokeWidth={
                isDesktop ? (isDark ? 10.5 : 8.5) : isDark ? 5.4 : 4.4
              }
              strokeOpacity={
                isDesktop ? (isDark ? 0.82 : 0.68) : isDark ? 0.68 : 0.52
              }
              className="s1-beam-glow"
              style={animStyle}
            />
            <path
              d={t.d}
              pathLength={100}
              stroke={isDark ? '#fde047' : '#f97316'}
              strokeWidth={
                isDesktop ? (isDark ? 5.4 : 4.8) : isDark ? 2.75 : 2.5
              }
              strokeOpacity={1}
              className="s1-beam-body"
              style={animStyle}
            />
            <path
              d={t.d}
              pathLength={100}
              stroke={isDark ? '#ffffff' : '#fffbeb'}
              strokeWidth={
                isDesktop ? (isDark ? 2.7 : 2.4) : isDark ? 1.4 : 1.25
              }
              strokeOpacity={1}
              className="s1-beam-core"
              style={animStyle}
            />
          </g>
        ))}
      </g>

      <g>
        {layout.traces.map((t) =>
          t.elbows.map(([cx, cy], i) => (
            <circle
              key={`${t.id}-${i}`}
              cx={cx}
              cy={cy}
              r={isDesktop ? 5 : 3.4}
              fill={nodeBg}
              stroke={nodeStroke}
              strokeWidth={isDesktop ? 1.9 : 1.4}
            />
          ))
        )}
      </g>
    </svg>
  );
}

export default function SessionOne({ isDark = true }: SessionOneProps) {
  const {
    isDesktop,
    inView,
    mascotVisible,
    scrollDir,
    circuitLayout,
    sectionRef,
    wrapRef,
    mascotRef,
    setIconRef,
  } = useSessionOne();

  const [isMascotTransitioning, setIsMascotTransitioning] = React.useState(false);

  React.useEffect(() => {
    setIsMascotTransitioning(true);
    const timer = window.setTimeout(() => {
      setIsMascotTransitioning(false);
    }, 580);
    return () => window.clearTimeout(timer);
  }, [mascotVisible]);

  const paused = !inView || !circuitLayout;
  const syncDelay = '0ms';

  // Kunci seluruh animasi cahaya sirkuit, getaran ikon, & jarum jam ke startTime = 0
  const syncSessionOneAnimations = React.useCallback(() => {
    const root = sectionRef.current;
    if (!root || typeof root.getAnimations !== 'function') return;

    const mascotEl = mascotRef.current;
    const animations = root.getAnimations({ subtree: true });

    for (const anim of animations) {
      if (!('animationName' in anim) || !(anim as CSSAnimation).animationName) {
        continue;
      }

      const target = (anim.effect as KeyframeEffect | null)?.target;
      if (mascotEl && target instanceof Node && mascotEl.contains(target)) {
        continue;
      }

      try {
        anim.startTime = 0;
      } catch {
        // Abaikan jika browser belum siap menyetel startTime
      }
    }
  }, [sectionRef, mascotRef]);

  React.useLayoutEffect(() => {
    if (paused) return;
    syncSessionOneAnimations();
  }, [paused, circuitLayout, isDesktop, isDark, syncSessionOneAnimations]);

  React.useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;

    const handleAnimStart = () => {
      if (!paused) {
        syncSessionOneAnimations();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !paused) {
        syncSessionOneAnimations();
      }
    };

    root.addEventListener('animationstart', handleAnimStart, true);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      root.removeEventListener('animationstart', handleAnimStart, true);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [sectionRef, paused, syncSessionOneAnimations]);

  return (
    <section
      ref={sectionRef}
      id="fitur"
      className={`relative w-full overflow-x-clip transition-colors duration-300 ${
        isDark ? 'bg-[#080707]' : 'bg-white'
      }`}
    >

      {/* AREA ATAS: SOROT STUDIO DAYLIGHT HALUS BERPUSAT DI PUNGGUNG TENGAH ISHAQ */}
      <div className="relative w-full">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-44 bottom-0 z-[5] overflow-hidden [--s1-cy:58%] [backface-visibility:hidden] [contain:paint] [transform:translateZ(0)] sm:-top-36 md:[--s1-cy:54%]"
        >
          {isDark && (
            <>
              {/* 1. Inti Pendar Studio Daylight Tepat di Belakang Punggung Tengah Ishaq */}
              <div
                style={{
                  background:
                    'radial-gradient(52% 40% at 50% var(--s1-cy), rgba(255, 255, 255, 0.15) 0%, rgba(241, 245, 249, 0.085) 32%, rgba(226, 232, 240, 0.032) 60%, rgba(8, 7, 7, 0) 88%)',
                }}
                className="absolute inset-0"
              />

              {/* 2. Pancaran Sorot Halus Menyebar dari Belakang Punggung Tengah */}
              <div
                style={{
                  background:
                    'conic-gradient(from 0deg at 50% var(--s1-cy), rgba(255, 255, 255, 0) 0deg, rgba(255, 255, 255, 0.055) 28deg, rgba(255, 255, 255, 0) 56deg, rgba(255, 255, 255, 0.065) 90deg, rgba(255, 255, 255, 0) 124deg, rgba(255, 255, 255, 0.05) 152deg, rgba(255, 255, 255, 0) 180deg, rgba(255, 255, 255, 0.05) 208deg, rgba(255, 255, 255, 0) 236deg, rgba(255, 255, 255, 0.065) 270deg, rgba(255, 255, 255, 0) 304deg, rgba(255, 255, 255, 0.055) 332deg, rgba(255, 255, 255, 0) 360deg)',
                  WebkitMaskImage:
                    'radial-gradient(56% 48% at 50% var(--s1-cy), rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.55) 44%, rgba(0, 0, 0, 0.14) 72%, transparent 94%)',
                  maskImage:
                    'radial-gradient(56% 48% at 50% var(--s1-cy), rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.55) 44%, rgba(0, 0, 0, 0.14) 72%, transparent 94%)',
                }}
                className="absolute inset-0 [backface-visibility:hidden] [contain:paint]"
              />

              {/* 3. Pendar Studio Daylight di Bibir Atas /sessions1.avif (Dipanjangkan Sedikit) */}
              <div
                style={{
                  background:
                    'radial-gradient(120% 84% at 50% 100%, rgba(244, 247, 252, 0.135) 0%, rgba(226, 232, 240, 0.075) 30%, rgba(203, 213, 225, 0.03) 58%, rgba(8, 7, 7, 0) 88%)',
                }}
                className="absolute inset-x-0 bottom-0 h-[315px] sm:h-[410px]"
              />
            </>
          )}
        </div>

        {/* KONTEN ATAS (z-20 agar selalu berada di depan background) */}
        <div className="relative z-20 mx-auto max-w-7xl px-3 pt-12 pb-14 sm:px-8 sm:pt-14 md:pb-0">
          <div className="mx-auto max-w-2xl text-center md:translate-y-3">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.6 }}
              className={`font-['Outfit',sans-serif] text-3xl font-extrabold sm:text-4xl ${
                isDark ? 'text-stone-100' : 'text-[#1c1917]'
              }`}
            >
              Mekanisme Sistem CamHub
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className={`mt-3 text-sm font-medium ${
                isDark ? 'text-stone-300' : 'text-stone-600'
              }`}
            >
              Aplikasi inventaris terintegrasi yang mendigitalkan{' '}
              <br className="hidden sm:block" />
              proses perizinan dan pendataan alat produksi di sekolah.
            </motion.p>
          </div>

          {!isDesktop ? (
            /* =========================================================
                1. TAMPILAN PORTRAIT (< md): 2 ATAS - 2 TENGAH - 2 BAWAH
               ========================================================= */
            <div
              ref={wrapRef}
              className="relative mx-auto mt-8 flex max-w-[440px] flex-col items-center"
            >
              <SessionOneCircuitSvg
                layout={circuitLayout}
                isDark={isDark}
                paused={paused}
                syncDelay={syncDelay}
              />

              {/* BARIS 1: 2 FITUR ATAS */}
              <div className="relative z-20 pt-8 -mb-11 grid w-full grid-cols-2 gap-5 px-0 sm:pt-10 sm:-mb-12">
                {S1_FEATURES.slice(0, 2).map((feat, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: -12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.15 }}
                    transition={{ duration: 0.4, delay: idx * 0.08 }}
                    className="flex flex-col items-center text-center"
                  >
                    <FeatureCircleIcon
                      ref={setIconRef(idx)}
                      icon={feat.icon}
                      isBell={feat.isBell}
                      size="sm"
                      paused={paused}
                      syncDelay={syncDelay}
                      isDark={isDark}
                    />
                    <h3
                      className={`mt-2 font-['Outfit',sans-serif] text-[12px] font-extrabold leading-tight ${
                        isDark ? 'text-stone-100' : 'text-[#1c1917]'
                      }`}
                    >
                      {feat.title}
                    </h3>
                    <p
                      className={`mt-1 max-w-[144px] text-justify [hyphens:auto] text-[10px] font-medium leading-snug sm:max-w-[164px] ${
                        isDark ? 'text-stone-300' : 'text-stone-600'
                      }`}
                    >
                      {feat.desc}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* BARIS 2 (TENGAH): FITUR KIRI - KARAKTER ISHAQ - FITUR KANAN */}
              <div className="relative z-10 flex w-full items-center justify-between gap-1">
                <motion.div
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: false, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  className="relative z-20 flex min-w-0 flex-1 flex-col items-center text-center"
                >
                  <FeatureCircleIcon
                    ref={setIconRef(2)}
                    icon={S1_FEATURES[2].icon}
                    isBell={S1_FEATURES[2].isBell}
                    size="xs"
                    paused={paused}
                    syncDelay={syncDelay}
                    isDark={isDark}
                  />
                  <h3
                    className={`mt-1.5 font-['Outfit',sans-serif] text-[11px] font-extrabold leading-tight ${
                      isDark ? 'text-stone-100' : 'text-[#1c1917]'
                    }`}
                  >
                    {S1_FEATURES[2].title}
                  </h3>
                  <p
                    className={`mt-1 max-w-[104px] text-justify [hyphens:auto] text-[9.5px] font-medium leading-snug sm:max-w-[120px] ${
                      isDark ? 'text-stone-300' : 'text-stone-600'
                    }`}
                  >
                    {S1_FEATURES[2].desc}
                  </p>
                </motion.div>

                <div
                  ref={mascotRef}
                  className="pointer-events-none relative -mx-7 flex h-[396px] w-[228px] shrink-0 items-center justify-center sm:-mx-6 sm:h-[440px] sm:w-[252px]"
                >
                  <div
                    style={{
                      transform: mascotVisible
                        ? 'translate3d(0, 0, 0)'
                        : `translate3d(0, ${scrollDir === 'down' ? '16px' : '-16px'}, 0)`,
                      opacity: mascotVisible ? 1 : 0,
                      willChange: isMascotTransitioning ? 'transform, opacity' : 'auto',
                    }}
                    className={`relative z-20 h-full w-full [backface-visibility:hidden] [contain:layout_style] transition-[transform,opacity] ease-out ${
                      mascotVisible ? 'duration-[550ms]' : 'duration-[250ms]'
                    }`}
                  >
                    <IshaqMascot className="relative top-[18px] z-20 h-full w-full sm:top-[22px]" />
                  </div>
                </div>

                <motion.div
                  initial={{ opacity: 0, x: 12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: false, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  className="relative z-20 flex min-w-0 flex-1 flex-col items-center text-center"
                >
                  <FeatureCircleIcon
                    ref={setIconRef(3)}
                    icon={S1_FEATURES[3].icon}
                    isBell={S1_FEATURES[3].isBell}
                    size="xs"
                    paused={paused}
                    syncDelay={syncDelay}
                    isDark={isDark}
                  />
                  <h3
                    className={`mt-1.5 font-['Outfit',sans-serif] text-[11px] font-extrabold leading-tight ${
                      isDark ? 'text-stone-100' : 'text-[#1c1917]'
                    }`}
                  >
                    {S1_FEATURES[3].title}
                  </h3>
                  <p
                    className={`mt-1 max-w-[104px] text-justify [hyphens:auto] text-[9.5px] font-medium leading-snug sm:max-w-[120px] ${
                      isDark ? 'text-stone-300' : 'text-stone-600'
                    }`}
                  >
                    {S1_FEATURES[3].desc}
                  </p>
                </motion.div>
              </div>

              {/* BARIS 3: 2 FITUR BAWAH */}
              <div className="relative z-20 -mt-7 grid w-full grid-cols-2 gap-5 px-0 sm:-mt-8">
                {S1_FEATURES.slice(4, 6).map((feat, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.15 }}
                    transition={{ duration: 0.4, delay: idx * 0.08 }}
                    className="flex flex-col items-center text-center"
                  >
                    <FeatureCircleIcon
                      ref={setIconRef(4 + idx)}
                      icon={feat.icon}
                      isBell={feat.isBell}
                      size="sm"
                      paused={paused}
                      syncDelay={syncDelay}
                      isDark={isDark}
                    />
                    <h3
                      className={`mt-2 font-['Outfit',sans-serif] text-[12px] font-extrabold leading-tight ${
                        isDark ? 'text-stone-100' : 'text-[#1c1917]'
                      }`}
                    >
                      {feat.title}
                    </h3>
                    <p
                      className={`mt-1 max-w-[144px] text-justify [hyphens:auto] text-[10px] font-medium leading-snug sm:max-w-[164px] ${
                        isDark ? 'text-stone-300' : 'text-stone-600'
                      }`}
                    >
                      {feat.desc}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            /* =========================================================
                2. TAMPILAN LANDSCAPE / DESKTOP (md+): 3 BARIS SEJAJAR SIMETRIS
               ========================================================= */
            <div
              ref={wrapRef}
              className="relative mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-x-4 gap-y-5 lg:gap-x-8 lg:gap-y-7"
            >
              <SessionOneCircuitSvg
                layout={circuitLayout}
                isDark={isDark}
                paused={paused}
                syncDelay={syncDelay}
                isDesktop
              />

              <div
                ref={mascotRef}
                className="pointer-events-none relative z-10 col-start-2 row-span-3 row-start-1 -mx-6 flex h-[675px] w-[380px] shrink-0 items-end justify-center self-end lg:-mx-10 lg:h-[1000px] lg:w-[562px]"
              >
                <div
                  style={{
                    transform: mascotVisible
                      ? 'translate3d(0, 0, 0)'
                      : `translate3d(0, ${scrollDir === 'down' ? '18px' : '-18px'}, 0)`,
                    opacity: mascotVisible ? 1 : 0,
                    willChange: isMascotTransitioning ? 'transform, opacity' : 'auto',
                  }}
                  className={`relative z-20 h-full w-full [backface-visibility:hidden] [contain:layout_style] transition-[transform,opacity] ease-out ${
                    mascotVisible ? 'duration-[600ms]' : 'duration-[250ms]'
                  }`}
                >
                  <IshaqMascot className="relative top-[15px] z-20 h-full w-full lg:top-[21px]" />
                </div>
              </div>

              {DESKTOP_ROWS.map(({ leftIdx, rightIdx }, rowIndex) => {
                const leftFeat = S1_FEATURES[leftIdx];
                const rightFeat = S1_FEATURES[rightIdx];
                const rowClass =
                  rowIndex === 0
                    ? 'row-start-1'
                    : rowIndex === 1
                      ? 'row-start-2'
                      : 'row-start-3';

                return (
                  <React.Fragment key={rowIndex}>
                    <motion.div
                      initial={{ opacity: 0, x: -24 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: false, amount: 0.15 }}
                      transition={{ duration: 0.4, delay: rowIndex * 0.1 }}
                      className={`relative z-20 col-start-1 ${rowClass} flex items-start justify-end gap-3.5 self-start lg:gap-4`}
                    >
                      <div className="max-w-[245px] lg:max-w-[300px]">
                        <h3
                          className={`text-right font-['Outfit',sans-serif] text-base font-extrabold lg:text-xl ${
                            isDark ? 'text-stone-100' : 'text-[#1c1917]'
                          }`}
                        >
                          {leftFeat.title}
                        </h3>
                        <p
                          className={`mt-1 text-right text-xs font-medium leading-relaxed lg:mt-1.5 lg:text-sm ${
                            isDark ? 'text-stone-300' : 'text-stone-600'
                          }`}
                        >
                          {leftFeat.desc}
                        </p>
                      </div>
                      <FeatureCircleIcon
                        ref={setIconRef(leftIdx)}
                        icon={leftFeat.icon}
                        isBell={leftFeat.isBell}
                        size="md"
                        paused={paused}
                        syncDelay={syncDelay}
                        isDark={isDark}
                      />
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, x: 24 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: false, amount: 0.15 }}
                      transition={{ duration: 0.4, delay: rowIndex * 0.1 }}
                      className={`relative z-20 col-start-3 ${rowClass} flex items-start justify-start gap-3.5 self-start lg:gap-4`}
                    >
                      <FeatureCircleIcon
                        ref={setIconRef(rightIdx)}
                        icon={rightFeat.icon}
                        isBell={rightFeat.isBell}
                        size="md"
                        paused={paused}
                        syncDelay={syncDelay}
                        isDark={isDark}
                      />
                      <div className="max-w-[245px] lg:max-w-[300px]">
                        <h3
                          className={`text-left font-['Outfit',sans-serif] text-base font-extrabold lg:text-xl ${
                            isDark ? 'text-stone-100' : 'text-[#1c1917]'
                          }`}
                        >
                          {rightFeat.title}
                        </h3>
                        <p
                          className={`mt-1 text-left text-xs font-medium leading-relaxed lg:mt-1.5 lg:text-sm ${
                            isDark ? 'text-stone-300' : 'text-stone-600'
                          }`}
                        >
                          {rightFeat.desc}
                        </p>
                      </div>
                    </motion.div>
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* BANNER BAWAH (/sessions1.avif — BIBIR ATAS MENJADI BATAS BAWAH BACKGROUND) */}
      <div
        className={`relative z-10 w-full border-t ${
          isDark ? 'border-white/15' : 'border-stone-200'
        }`}
      >
        <div
          className={`relative h-auto w-full overflow-hidden py-16 sm:h-[400px] sm:py-0 ${
            isDark ? 'bg-[#080707]' : 'bg-[#292524]'
          }`}
        >
          <img
            src="/sessions1.avif"
            alt="Latar Ruang Server & Studio"
            loading="lazy"
            decoding="async"
            className={`pointer-events-none absolute inset-0 z-0 h-full w-full object-cover transition-opacity duration-300 [transform:translateZ(0)] ${
              isDark ? 'opacity-75' : 'opacity-100'
            }`}
          />

          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-[1] ${
              isDark ? 'bg-black/10' : 'bg-stone-950/30'
            }`}
          />

          {/* DUA KARTU GLASS POLOS (TANPA GRAIN / BINTIK-BINTIK) */}
          <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col items-center justify-center gap-6 px-5 sm:flex-row sm:gap-8 sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              style={{
                willChange: 'transform, opacity',
                backgroundImage: isDark
                  ? 'linear-gradient(145deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.015) 55%, rgba(0, 0, 0, 0.24) 100%)'
                  : 'linear-gradient(145deg, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.07) 52%, rgba(255, 255, 255, 0.02) 100%)',
              }}
              className={`relative flex w-full max-w-md flex-col justify-between overflow-hidden rounded-2xl border p-6 sm:h-[220px] ${
                isDark
                  ? 'border-white/18 bg-[#0c0a09]/[0.76] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_34px_rgba(0,0,0,0.62)]'
                  : 'border-white/35 bg-stone-950/[0.50] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-1px_0_rgba(0,0,0,0.22),0_14px_30px_rgba(0,0,0,0.32)]'
              }`}
            >
              <div className="relative z-10">
                <span className="text-[10px] font-bold tracking-wider text-orange-300 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                  Peruntukan
                </span>
                <h4 className="mt-1 font-['Outfit',sans-serif] text-xl font-extrabold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
                  Khusus Internal Sekolah
                </h4>
                <p className="mt-2 text-xs font-medium leading-relaxed text-stone-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                  Platform ini didedikasikan murni untuk siswa multimedia. Semua riwayat transaksi terikat dengan NIS dan terintegrasi untuk kebutuhan Ujikom, tugas praktik, atau dokumentasi OSIS.
                </p>
              </div>
              <div
                className={`relative z-10 mt-5 w-fit rounded-full border px-5 py-2 text-[11px] font-bold ${
                  isDark
                    ? 'border-white/20 bg-white/[0.10] text-stone-100'
                    : 'border-white/30 bg-white/[0.14] text-stone-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]'
                }`}
              >
                Data Terenkripsi
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.5, delay: 0.12, ease: 'easeOut' }}
              style={{
                willChange: 'transform, opacity',
                backgroundImage: isDark
                  ? 'linear-gradient(145deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.015) 55%, rgba(0, 0, 0, 0.24) 100%)'
                  : 'linear-gradient(145deg, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.07) 52%, rgba(255, 255, 255, 0.02) 100%)',
              }}
              className={`relative flex w-full max-w-md flex-col justify-between overflow-hidden rounded-2xl border p-6 sm:h-[220px] ${
                isDark
                  ? 'border-white/18 bg-[#0c0a09]/[0.76] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_34px_rgba(0,0,0,0.62)]'
                  : 'border-white/35 bg-stone-950/[0.50] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-1px_0_rgba(0,0,0,0.22),0_14px_30px_rgba(0,0,0,0.32)]'
              }`}
            >
              <div className="relative z-10">
                <span className="text-[10px] font-bold tracking-wider text-amber-300 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                  Transparansi
                </span>
                <h4 className="mt-1 font-['Outfit',sans-serif] text-xl font-extrabold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
                  Sinkronisasi & QC Terpadu
                </h4>
                <p className="mt-2 text-xs font-medium leading-relaxed text-stone-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                  Web CamHub mengunci slot jadwal secara presisi untuk mencegah bentrok, namun serah-terima alat fisik wajib dibarengi Quality Control (cek sensor/baterai) bersama admin lab.
                </p>
              </div>
              <div
                className={`relative z-10 mt-5 w-fit rounded-full border px-5 py-2 text-[11px] font-bold ${
                  isDark
                    ? 'border-white/20 bg-white/[0.10] text-stone-100'
                    : 'border-white/30 bg-white/[0.14] text-stone-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]'
                }`}
              >
                Pencatatan Realtime
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
