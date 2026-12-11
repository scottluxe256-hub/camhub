import { useCallback, useEffect, useRef, useState } from 'react';

export interface CircuitTraceItem {
  id: number;
  d: string;
  elbows: Array<[number, number]>;
}

export interface CircuitLayout {
  width: number;
  height: number;
  traces: CircuitTraceItem[];
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

/**
 * Mengambil posisi relatif terhadap container pembungkus berbasis offset layout
 * (kebal terhadap animasi transform Framer Motion & pergeseran scroll).
 */
function getRelativeBox(el: HTMLElement, ancestor: HTMLElement) {
  let left = 0;
  let top = 0;
  let curr: HTMLElement | null = el;

  while (curr && curr !== ancestor) {
    left += curr.offsetLeft;
    top += curr.offsetTop;
    curr = curr.offsetParent as HTMLElement | null;
  }

  return {
    left,
    top,
    width: el.offsetWidth,
    height: el.offsetHeight,
    cx: Math.round(left + el.offsetWidth * 0.5),
    cy: Math.round(top + el.offsetHeight * 0.5),
  };
}

/**
 * Membentuk 6 jalur sirkuit sesuai referensi Alight Motion:
 * - Atas: keluar dari balik bahu -> diagonal naik-luar -> lurus masuk ikon atas
 * - Tengah: keluar dari balik pinggang -> lurus -> tekuk diagonal turun -> lurus masuk ikon tengah
 * - Bawah: keluar dari balik paha -> diagonal turun-luar -> lurus masuk ikon bawah
 */
function buildAlightMotionTrace(
  row: -1 | 0 | 1,
  isDesktop: boolean,
  mascotBox: { left: number; top: number; width: number; height: number; cx: number },
  ex: number,
  ey: number
): { d: string; elbows: Array<[number, number]> } {
  const { cx: hubX, top: mTop, width: mW, height: mH } = mascotBox;
  const dirX = ex < hubX ? -1 : 1;

  if (!isDesktop) {
    // =====================================================
    // 1. TAMPILAN PORTRAIT
    // =====================================================
    if (row === -1) {
      const sx = Math.round(hubX + dirX * mW * 0.14);
      const sy = Math.round(mTop + mH * 0.28);
      const elbowX = Math.round(sx + (ex - sx) * 0.82);
      const elbowY = Math.round(sy + (ey - sy) * 0.44);

      return {
        d: `M ${sx} ${sy} L ${elbowX} ${elbowY} L ${ex} ${ey}`,
        elbows: [[elbowX, elbowY]],
      };
    }

    if (row === 0) {
      const sx = Math.round(hubX + dirX * mW * 0.12);
      const sy = Math.round(ey - 24);
      const p1x = Math.round(sx + (ex - sx) * 0.46);
      const p2x = Math.round(p1x + dirX * 16);

      return {
        d: `M ${sx} ${sy} L ${p1x} ${sy} L ${p2x} ${ey} L ${ex} ${ey}`,
        elbows: [
          [p1x, sy],
          [p2x, ey],
        ],
      };
    }

    const sx = Math.round(hubX + dirX * mW * 0.045);
    const sy = Math.round(mTop + mH * 0.39);
    const rawElbow1X = hubX + dirX * mW * 0.23;
    const maxElbow1X = ex - dirX * 24;
    const elbow1X = Math.round(
      dirX > 0 ? Math.min(rawElbow1X, maxElbow1X) : Math.max(rawElbow1X, maxElbow1X)
    );
    const elbow1Y = Math.round(mTop + mH * 0.675);
    const elbow2X = Math.round(ex - dirX * 5);
    const elbow2Y = Math.round(Math.max(elbow1Y + 24, ey - 58));

    return {
      d: `M ${sx} ${sy} L ${elbow1X} ${elbow1Y} L ${elbow2X} ${elbow2Y} L ${ex} ${ey}`,
      elbows: [
        [elbow1X, elbow1Y],
        [elbow2X, elbow2Y],
      ],
    };
  }

  // =====================================================
  // 2. TAMPILAN LANDSCAPE / DESKTOP (Sama Persis Karakter Jalurnya)
  // =====================================================
  if (row === -1) {
    // Dua Atas: keluar dari balik bahu -> diagonal naik-luar -> belok curam masuk ikon atas
    const sx = Math.round(hubX + dirX * mW * 0.07);
    const sy = Math.round(mTop + mH * 0.29);
    const elbowX = Math.round(sx + (ex - sx) * 0.72);
    const elbowY = Math.round(sy + (ey - sy) * 0.52);

    return {
      d: `M ${sx} ${sy} L ${elbowX} ${elbowY} L ${ex} ${ey}`,
      elbows: [[elbowX, elbowY]],
    };
  }

  if (row === 0) {
    // Dua Tengah: keluar dari balik torso -> lurus -> tekuk diagonal turun -> lurus masuk ikon tengah
    const sx = Math.round(hubX + dirX * mW * 0.06);
    const sy = Math.round(ey - 28);
    const p1x = Math.round(sx + (ex - sx) * 0.54);
    const p2x = Math.round(p1x + dirX * 20);

    return {
      d: `M ${sx} ${sy} L ${p1x} ${sy} L ${p2x} ${ey} L ${ex} ${ey}`,
      elbows: [
        [p1x, sy],
        [p2x, ey],
      ],
    };
  }

  // Dua Bawah: turun curam dari balik punggung (belokan 1) -> diagonal landai menyamping (belokan 2) -> turun miring masuk ikon
  const sx = Math.round(hubX + dirX * mW * 0.04);
  const sy = Math.round(mTop + mH * 0.36);
  const dx = ex - sx;
  const dy = ey - sy;

  const elbow1X = Math.round(sx + dx * 0.44);
  const elbow1Y = Math.round(sy + dy * 0.56);
  const elbow2X = Math.round(sx + dx * 0.83);
  const elbow2Y = Math.round(sy + dy * 0.73);

  return {
    d: `M ${sx} ${sy} L ${elbow1X} ${elbow1Y} L ${elbow2X} ${elbow2Y} L ${ex} ${ey}`,
    elbows: [
      [elbow1X, elbow1Y],
      [elbow2X, elbow2Y],
    ],
  };
}

export function useSessionOne() {
  const isDesktop = useIsDesktop();
  const [inView, setInView] = useState(true);
  const [mascotVisible, setMascotVisible] = useState(false);
  const [scrollDir, setScrollDir] = useState<'down' | 'up'>('down');
  const [circuitLayout, setCircuitLayout] = useState<CircuitLayout | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const mascotRef = useRef<HTMLDivElement | null>(null);
  const iconRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastLayoutSig = useRef<string>('');

  const recomputeTraces = useCallback(() => {
    const wrap = wrapRef.current;
    const mascot = mascotRef.current;
    if (!wrap || !mascot) return;

    const width = wrap.offsetWidth;
    const height = wrap.offsetHeight;
    if (!width || !height) return;

    const mascotBox = getRelativeBox(mascot, wrap);
    const rawIcons: Array<{ idx: number; cx: number; cy: number }> = [];

    for (let idx = 0; idx < 6; idx++) {
      const iconEl = iconRefs.current[idx];
      if (!iconEl) continue;

      const iconBox = getRelativeBox(iconEl, wrap);
      rawIcons.push({ idx, cx: iconBox.cx, cy: iconBox.cy });
    }

    const sortedByY = [...rawIcons].sort((a, b) => a.cy - b.cy);
    const rowByIdx = new Map<number, -1 | 0 | 1>();
    sortedByY.forEach((item, rank) => {
      rowByIdx.set(item.idx, rank < 2 ? -1 : rank < 4 ? 0 : 1);
    });

    const traces: CircuitTraceItem[] = rawIcons.map(({ idx, cx, cy }) => {
      const row = rowByIdx.get(idx) ?? 0;
      const { d, elbows } = buildAlightMotionTrace(
        row,
        isDesktop,
        mascotBox,
        cx,
        cy
      );

      return {
        id: idx,
        d,
        elbows,
      };
    });

    const sig = `${width}x${height}|${traces.map((t) => t.d).join(';')}`;
    if (sig === lastLayoutSig.current) return;
    lastLayoutSig.current = sig;

    setCircuitLayout({
      width,
      height,
      traces,
    });
  }, [isDesktop]);

  // 1. Pause animasi saat section di luar layar
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '250px 0px', threshold: 0 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // 2. Pantau arah scroll untuk entrance Ishaq
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      if (Math.abs(currentY - lastY) < 2) return;
      const nextDir = currentY > lastY ? 'down' : 'up';
      lastY = currentY;
      setScrollDir((prev) => (prev === nextDir ? prev : nextDir));
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // 3. Observer khusus IshaqMascot
  useEffect(() => {
    const mascot = mascotRef.current;
    if (!mascot) return;

    const observer = new IntersectionObserver(
      ([entry]) => setMascotVisible(entry.isIntersecting),
      { threshold: 0.08 }
    );
    observer.observe(mascot);
    return () => observer.disconnect();
  }, [isDesktop]);

  // 4. Hitung koordinat jalur PCB saat mount & resize container
  useEffect(() => {
    lastLayoutSig.current = '';
    recomputeTraces();
    const rafId = requestAnimationFrame(recomputeTraces);
    const timerId = window.setTimeout(recomputeTraces, 250);

    const observer = new ResizeObserver(() => {
      recomputeTraces();
    });

    if (wrapRef.current) observer.observe(wrapRef.current);
    window.addEventListener('resize', recomputeTraces, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      observer.disconnect();
      window.removeEventListener('resize', recomputeTraces);
    };
  }, [recomputeTraces]);

  const setIconRef = useCallback((idx: number) => {
    return (el: HTMLDivElement | null) => {
      iconRefs.current[idx] = el;
    };
  }, []);

  return {
    isDesktop,
    inView,
    mascotVisible,
    scrollDir,
    circuitLayout,
    sectionRef,
    wrapRef,
    mascotRef,
    setIconRef,
  };
}
