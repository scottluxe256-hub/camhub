import { useState } from 'react';
import { motion } from 'framer-motion';
import { AudioWaveform, Aperture } from 'lucide-react';
import type { HistogramDayPoint, RadarCategoryPoint } from '../../logics/admin/useCommandBento';

interface CommandChartsProps {
    isDark: boolean;
    histogramWeek: HistogramDayPoint[];
    radarCategories: RadarCategoryPoint[];
    isLoading: boolean;
}

function buildSmoothSplinePath(points: Array<{ x: number; y: number }>): string {
    if (points.length === 0) return '';
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i === 0 ? i : i - 1];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;

        path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(
            1
        )}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return path;
}

export default function CommandCharts({
    isDark,
    histogramWeek,
    radarCategories,
    isLoading,
}: CommandChartsProps) {
    const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
    const [hoveredRadarIdx, setHoveredRadarIdx] = useState<number | null>(null);

    // =========================================================================
    // 1. GRAFIK MINGGUAN (SENIN – JUM'AT SAJA, SABTU & MINGGU LIBUR)
    // =========================================================================
    const schoolWeekDays = histogramWeek.filter((item) => {
        const short = item.dayShort.trim().toLowerCase();
        if (short === 'sab' || short === 'min' || short === 'sat' || short === 'sun') {
            return false;
        }
        if (item.dateStr) {
            const parsed = new Date(`${item.dateStr}T00:00:00`);
            if (!Number.isNaN(parsed.getTime())) {
                const dayOfWeek = parsed.getDay();
                if (dayOfWeek === 0 || dayOfWeek === 6) return false;
            }
        }
        return true;
    });

    const histWidth = 360;
    const histHeight = 148;
    const padX = 28;
    const padTop = 22;
    const padBottom = 26;
    const plotW = histWidth - padX * 2;
    const plotH = histHeight - padTop - padBottom;

    const maxCount = Math.max(...schoolWeekDays.map((d) => d.count), 4);
    const histPoints = schoolWeekDays.map((item, idx) => {
        const x =
            schoolWeekDays.length > 1
                ? padX + (idx / (schoolWeekDays.length - 1)) * plotW
                : histWidth / 2;
        const normalized = isLoading ? 0 : item.count / maxCount;
        const y = padTop + plotH - normalized * plotH;
        return { ...item, x, y };
    });

    const splinePath = buildSmoothSplinePath(histPoints);
    const areaPath =
        histPoints.length > 0
            ? `${splinePath} L ${histPoints[histPoints.length - 1].x.toFixed(1)} ${(
                  padTop + plotH
              ).toFixed(1)} L ${histPoints[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
            : '';

    const activeDayPoint =
        hoveredDayIdx !== null ? (histPoints[hoveredDayIdx] ?? null) : null;

    const totalWeeklySessions = schoolWeekDays.reduce((acc, d) => acc + d.count, 0);

    // =========================================================================
    // 2. GEAR UTILIZATION RADAR (5 SUMBU DIAFRAGMA)
    // =========================================================================
    const radarSize = 188;
    const cx = radarSize / 2;
    const cy = radarSize / 2 + 2;
    const maxRadius = 56;
    const ringLevels = [0.33, 0.66, 1];
    const axisCount = Math.max(radarCategories.length, 5);

    const getPolarPoint = (index: number, radiusRatio: number) => {
        const angle = -Math.PI / 2 + (index * 2 * Math.PI) / axisCount;
        return {
            x: cx + Math.cos(angle) * maxRadius * radiusRatio,
            y: cy + Math.sin(angle) * maxRadius * radiusRatio,
        };
    };

    const dataPolygonPoints = radarCategories.map((cat, idx) => {
        const ratio = isLoading ? 0.15 : Math.max(0.14, cat.score / 100);
        return { ...cat, ...getPolarPoint(idx, ratio) };
    });

    const dataPolygonStr = dataPolygonPoints
        .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
        .join(' ');

    const focusedRadar =
        hoveredRadarIdx !== null
            ? radarCategories[hoveredRadarIdx]
            : [...radarCategories].sort((a, b) => b.score - a.score)[0];

    const matteCardClass = isDark ? 'border-white/10' : 'border-stone-300/85';

    const matteInnerClass = isDark
        ? 'bg-[#141211]/88 ring-1 ring-inset ring-white/8'
        : 'bg-[#f6f5f3]/90 ring-1 ring-inset ring-white/75';

    return (
        <>
            {/* =================================================================
                BARIS 2 KIRI (4 KOLOM): GRAFIK MINGGUAN SENIN – JUM'AT
               ================================================================= */}
            <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.14 }}
                className={`relative flex h-full flex-col justify-between overflow-hidden rounded-[1.85rem] border p-4 sm:p-5 lg:col-span-4 ${matteCardClass}`}
            >
                <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 rounded-[1.85rem] transition-colors duration-300 ${matteInnerClass}`}
                />

                {/* Header */}
                <div
                    className={`relative z-10 flex items-start justify-between gap-2 border-b pb-3 ${
                        isDark ? 'border-white/12' : 'border-stone-900/12'
                    }`}
                >
                    <div>
                        <div className="flex items-center gap-1.5">
                            <Aperture
                                className={`h-3.5 w-3.5 ${
                                    isDark ? 'text-orange-400' : 'text-orange-600'
                                }`}
                            />
                            <h3
                                className={`font-['Plus_Jakarta_Sans',sans-serif] text-[13px] font-bold tracking-tight sm:text-sm ${
                                    isDark ? 'text-neutral-100' : 'text-[#1c1917]'
                                }`}
                            >
                                Radar Utilitas Alat
                            </h3>
                        </div>
                        <p
                            className={`mt-0.5 text-[10px] font-medium sm:text-[11px] ${
                                isDark ? 'text-neutral-400' : 'text-stone-600'
                            }`}
                        >
                            {focusedRadar
                                ? `${focusedRadar.category}: ${focusedRadar.loanCount}x dipinjam (${focusedRadar.unitCount} unit)`
                                : 'Sebaran kategori inventaris'}
                        </p>
                    </div>

                    <span
                        className={`font-['Space_Grotesk',sans-serif] text-xs font-bold tabular-nums ${
                            isDark ? 'text-amber-400' : 'text-orange-600'
                        }`}
                    >
                        {focusedRadar ? `${focusedRadar.score}%` : ''}
                    </span>
                </div>

                {/* SVG Grafik Mingguan (Sen - Jum) */}
                <div className="relative z-10 mt-2 flex items-center justify-center">
                    <svg
                        viewBox={`0 0 ${histWidth} ${histHeight}`}
                        className="h-[154px] w-full overflow-visible select-none"
                    >
                        <defs>
                            <linearGradient id="hist-area-grad" x1="0" y1="0" x2="0" y2="1">
                                <stop
                                    offset="0%"
                                    stopColor={isDark ? '#f59e0b' : '#e11d48'}
                                    stopOpacity={isDark ? '0.32' : '0.22'}
                                />
                                <stop
                                    offset="100%"
                                    stopColor={isDark ? '#ea580c' : '#f97316'}
                                    stopOpacity="0.0"
                                />
                            </linearGradient>

                            <linearGradient id="hist-stroke-grad" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor={isDark ? '#fbbf24' : '#e11d48'} />
                                <stop offset="50%" stopColor="#f97316" />
                                <stop offset="100%" stopColor={isDark ? '#fde047' : '#ea580c'} />
                            </linearGradient>
                        </defs>

                        {/* Garis Grid Horizontal pada Grafik */}
                        {[0, 0.5, 1].map((step) => {
                            const y = padTop + plotH * step;
                            return (
                                <line
                                    key={step}
                                    x1={padX}
                                    y1={y}
                                    x2={histWidth - padX}
                                    y2={y}
                                    stroke={
                                        isDark ? 'rgba(255,255,255,0.22)' : 'rgba(28,25,23,0.20)'
                                    }
                                    strokeDasharray="3 3"
                                    strokeWidth="1.15"
                                />
                            );
                        })}

                        {areaPath && <path d={areaPath} fill="url(#hist-area-grad)" />}

                        {splinePath && (
                            <motion.path
                                initial={{ pathLength: 0, opacity: 0.4 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                                d={splinePath}
                                fill="none"
                                stroke="url(#hist-stroke-grad)"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                            />
                        )}

                        {histPoints.map((pt, idx) => {
                            const isSelected = hoveredDayIdx === idx;
                            return (
                                <g
                                    key={pt.dateStr}
                                    onMouseEnter={() => setHoveredDayIdx(idx)}
                                    onMouseLeave={() => setHoveredDayIdx(null)}
                                    onClick={() =>
                                        setHoveredDayIdx((prev) => (prev === idx ? null : idx))
                                    }
                                    className="cursor-pointer"
                                >
                                    <rect
                                        x={pt.x - 22}
                                        y={padTop - 8}
                                        width={44}
                                        height={plotH + 28}
                                        fill="transparent"
                                    />

                                    {/* Garis vertikal hanya muncul saat titik disentuh/hover & berhenti tepat di kurva grafik */}
                                    {isSelected && (
                                        <line
                                            x1={pt.x}
                                            y1={pt.y}
                                            x2={pt.x}
                                            y2={padTop + plotH}
                                            stroke={
                                                isDark
                                                    ? 'rgba(251,191,36,0.6)'
                                                    : 'rgba(225,29,72,0.48)'
                                            }
                                            strokeWidth="1.4"
                                        />
                                    )}

                                    <circle
                                        cx={pt.x}
                                        cy={pt.y}
                                        r={isSelected ? 4.5 : 3.2}
                                        fill={
                                            isSelected
                                                ? isDark
                                                    ? '#fde047'
                                                    : '#e11d48'
                                                : isDark
                                                  ? '#1c1917'
                                                  : '#ffffff'
                                        }
                                        stroke={isDark ? '#f59e0b' : '#ea580c'}
                                        strokeWidth="1.8"
                                    />

                                    <text
                                        x={pt.x}
                                        y={histHeight - 5}
                                        textAnchor="middle"
                                        className={`font-['Space_Grotesk',sans-serif] text-[10.5px] font-bold ${
                                            isSelected
                                                ? isDark
                                                    ? 'fill-amber-400'
                                                    : 'fill-rose-600'
                                                : isDark
                                                  ? 'fill-neutral-400'
                                                  : 'fill-stone-600'
                                        }`}
                                    >
                                        {pt.dayShort}
                                    </text>
                                </g>
                            );
                        })}
                    </svg>
                </div>
            </motion.div>

            {/* =================================================================
                BARIS 2 TENGAH (4 KOLOM): GEAR UTILIZATION RADAR (DI TENGAH)
               ================================================================= */}
            <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.18 }}
                className={`relative flex h-full flex-col justify-between overflow-hidden rounded-[1.85rem] border p-4 sm:p-5 lg:col-span-4 ${matteCardClass}`}
            >
                <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 rounded-[1.85rem] transition-colors duration-300 ${matteInnerClass}`}
                />

                {/* Header */}
                <div
                    className={`relative z-10 flex items-start justify-between gap-2 border-b pb-3 ${
                        isDark ? 'border-white/12' : 'border-stone-900/12'
                    }`}
                >
                    <div>
                        <div className="flex items-center gap-1.5">
                            <AudioWaveform
                                className={`h-3.5 w-3.5 ${
                                    isDark ? 'text-amber-400' : 'text-rose-600'
                                }`}
                            />
                            <h3
                                className={`font-['Plus_Jakarta_Sans',sans-serif] text-[13px] font-bold tracking-tight sm:text-sm ${
                                    isDark ? 'text-neutral-100' : 'text-[#1c1917]'
                                }`}
                            >
                                Histogram Beban Lab
                            </h3>
                        </div>
                        <p
                            className={`mt-0.5 text-[10px] font-medium sm:text-[11px] ${
                                isDark ? 'text-neutral-400' : 'text-stone-600'
                            }`}
                        >
                            {activeDayPoint
                                ? `${activeDayPoint.dayFull}: ${activeDayPoint.count} sesi peminjaman`
                                : 'Distribusi pekan berjalan (Sen – Jum)'}
                        </p>
                    </div>

                    <span
                        className={`font-['Space_Grotesk',sans-serif] text-xs font-bold tabular-nums ${
                            isDark ? 'text-amber-400' : 'text-orange-600'
                        }`}
                    >
                        {isLoading ? '--' : `${totalWeeklySessions} Sesi`}
                    </span>
                </div>

                {/* SVG Radar Pentagon Terpusat */}
                <div className="relative z-10 mt-2.5 flex w-full items-center justify-center">
                    <svg
                        viewBox={`0 0 ${radarSize} ${radarSize}`}
                        className="mx-auto block h-[154px] w-full max-w-[230px] overflow-visible select-none"
                    >
                        {ringLevels.map((lvl) => {
                            const ringPts = Array.from({ length: axisCount }, (_, idx) => {
                                const p = getPolarPoint(idx, lvl);
                                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                            }).join(' ');

                            return (
                                <polygon
                                    key={lvl}
                                    points={ringPts}
                                    fill="none"
                                    stroke={
                                        isDark ? 'rgba(255,255,255,0.14)' : 'rgba(28,25,23,0.15)'
                                    }
                                    strokeWidth="1"
                                />
                            );
                        })}

                        {radarCategories.map((cat, idx) => {
                            const outer = getPolarPoint(idx, 1);
                            const labelPos = getPolarPoint(idx, 1.32);
                            const isHighlighted = hoveredRadarIdx === idx;

                            return (
                                <g
                                    key={cat.category}
                                    onMouseEnter={() => setHoveredRadarIdx(idx)}
                                    onMouseLeave={() => setHoveredRadarIdx(null)}
                                    onClick={() => setHoveredRadarIdx(idx)}
                                    className="cursor-pointer"
                                >
                                    <line
                                        x1={cx}
                                        y1={cy}
                                        x2={outer.x}
                                        y2={outer.y}
                                        stroke={
                                            isDark
                                                ? 'rgba(255,255,255,0.14)'
                                                : 'rgba(28,25,23,0.14)'
                                        }
                                        strokeWidth="1"
                                    />
                                    <text
                                        x={labelPos.x}
                                        y={labelPos.y + 3}
                                        textAnchor="middle"
                                        className={`font-['Plus_Jakarta_Sans',sans-serif] text-[9.5px] font-bold transition-colors ${
                                            isHighlighted
                                                ? isDark
                                                    ? 'fill-amber-400'
                                                    : 'fill-rose-600'
                                                : isDark
                                                  ? 'fill-neutral-300'
                                                  : 'fill-stone-700'
                                        }`}
                                    >
                                        {cat.category}
                                    </text>
                                </g>
                            );
                        })}

                        {dataPolygonStr && (
                            <motion.polygon
                                initial={{ opacity: 0, scale: 0.6 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                                style={{ transformOrigin: `${cx}px ${cy}px` }}
                                points={dataPolygonStr}
                                fill={
                                    isDark
                                        ? 'rgba(245, 158, 11, 0.24)'
                                        : 'rgba(225, 29, 72, 0.18)'
                                }
                                stroke={isDark ? '#fbbf24' : '#e11d48'}
                                strokeWidth="2"
                                strokeLinejoin="round"
                            />
                        )}

                        {dataPolygonPoints.map((pt, idx) => (
                            <circle
                                key={pt.category}
                                cx={pt.x}
                                cy={pt.y}
                                r={hoveredRadarIdx === idx ? 4.2 : 3}
                                fill={isDark ? '#fde047' : '#e11d48'}
                                stroke={isDark ? '#0c0a09' : '#ffffff'}
                                strokeWidth="1.4"
                                onMouseEnter={() => setHoveredRadarIdx(idx)}
                                onMouseLeave={() => setHoveredRadarIdx(null)}
                                className="cursor-pointer"
                            />
                        ))}
                    </svg>
                </div>
            </motion.div>
        </>
    );
}
