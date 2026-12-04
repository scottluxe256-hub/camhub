import { motion } from 'framer-motion';
import {
    Aperture,
    ArrowLeftRight,
    CalendarRange,
    Wrench,
    Layers,
    Timer,
    AlertTriangle,
    CalendarClock,
    ShieldAlert,
    type LucideIcon,
} from 'lucide-react';
import { useCommandCenter } from '../../logics/admin/useCommandCenter';
import type { AdminTabId } from '../../logics/admin';

interface CommandCardsProps {
    isDark: boolean;
    onNavigateTab?: (tab: AdminTabId) => void;
}

interface CommandCardItem {
    id: string;
    title: string;
    subtitle: string;
    badge: string;
    value: number;
    unitLabel: string;
    rightFraction: string;
    barLabel: string;
    ratio: number;
    icon: LucideIcon;
    footerIcon: LucideIcon;
    pulse: boolean;
    onClick?: () => void;
    accent: {
        iconBox: string;
        barGradient: string;
        tipGlow: string;
        footerIconColor: string;
    };
}

const EXPOSURE_TICKS = Array.from({ length: 13 }, (_, i) => i);

export default function CommandCards({ isDark, onNavigateTab }: CommandCardsProps) {
    const { isLoading, stats } = useCommandCenter();

    const totalFormatted = String(stats.totalCameras).padStart(2, '0');

    const cards: CommandCardItem[] = [
        {
            id: 'ready',
            title: 'Unit Siap',
            subtitle: stats.readySubtitle,
            badge: stats.readyBadge,
            value: stats.readyCount,
            unitLabel: 'Unit',
            rightFraction: `${String(stats.readyCount).padStart(2, '0')}/${totalFormatted}`,
            barLabel: `${stats.readyCount} dari ${stats.totalCameras} unit`,
            ratio: stats.readyRatio,
            icon: Aperture,
            footerIcon: Layers,
            pulse: false,
            onClick: () => onNavigateTab?.('catalog'),
            accent: {
                iconBox: isDark
                    ? 'border-white/12 bg-white/[0.05] text-emerald-400'
                    : 'border-stone-900/10 bg-white/45 text-emerald-600',
                barGradient: 'from-emerald-600 to-emerald-400',
                tipGlow: 'shadow-[0_0_8px_rgba(16,185,129,0.9)]',
                footerIconColor: isDark ? 'text-emerald-400' : 'text-emerald-600',
            },
        },
        {
            id: 'borrowed',
            title: 'Sedang Dipinjam',
            subtitle: stats.borrowedSubtitle,
            badge: stats.borrowedBadge,
            value: stats.borrowedCount,
            unitLabel: 'Unit',
            rightFraction: `${String(stats.borrowedCount).padStart(2, '0')}/${totalFormatted}`,
            barLabel: `${stats.borrowedCount} dari ${stats.totalCameras} unit`,
            ratio: stats.borrowedRatio,
            icon: ArrowLeftRight,
            footerIcon: stats.hasOverdue ? AlertTriangle : Timer,
            pulse: stats.hasOverdue,
            onClick: () => onNavigateTab?.('history'),
            accent: {
                iconBox: stats.hasOverdue
                    ? isDark
                        ? 'border-rose-500/35 bg-rose-500/12 text-rose-400'
                        : 'border-rose-400/50 bg-rose-500/10 text-rose-600'
                    : isDark
                        ? 'border-white/12 bg-white/[0.05] text-amber-400'
                        : 'border-stone-900/10 bg-white/45 text-amber-600',
                barGradient: stats.hasOverdue
                    ? 'from-rose-600 to-rose-400'
                    : 'from-amber-500 to-amber-300',
                tipGlow: stats.hasOverdue
                    ? 'shadow-[0_0_8px_rgba(244,63,94,0.9)]'
                    : 'shadow-[0_0_8px_rgba(245,158,11,0.9)]',
                footerIconColor: stats.hasOverdue
                    ? isDark
                        ? 'text-rose-400'
                        : 'text-rose-600'
                    : isDark
                        ? 'text-amber-400'
                        : 'text-amber-600',
            },
        },
        {
            id: 'upcoming',
            title: 'Booking Mendatang',
            subtitle: stats.upcomingSubtitle,
            badge: stats.upcomingBadge,
            value: stats.upcomingCount,
            unitLabel: 'Sesi',
            rightFraction: `${String(stats.upcomingCount).padStart(2, '0')}/${totalFormatted}`,
            barLabel: stats.upcomingBarLabel,
            ratio: stats.upcomingRatio,
            icon: CalendarRange,
            footerIcon: CalendarClock,
            pulse: stats.hasUpcomingPending || stats.isUpcomingSoon,
            onClick: () => onNavigateTab?.('history'),
            accent: {
                iconBox: isDark
                    ? 'border-white/12 bg-white/[0.05] text-sky-400'
                    : 'border-stone-900/10 bg-white/45 text-sky-600',
                barGradient: 'from-sky-600 to-sky-400',
                tipGlow: 'shadow-[0_0_8px_rgba(14,165,233,0.9)]',
                footerIconColor: stats.isUpcomingSoon
                    ? isDark
                        ? 'text-amber-400'
                        : 'text-amber-600'
                    : isDark
                        ? 'text-sky-400'
                        : 'text-sky-600',
            },
        },
        {
            id: 'maintenance',
            title: 'Maintenance',
            subtitle: stats.maintenanceSubtitle,
            badge: stats.maintenanceBadge,
            value: stats.maintenanceCount,
            unitLabel: 'Unit',
            rightFraction: `${String(stats.maintenanceCount).padStart(2, '0')}/${totalFormatted}`,
            barLabel: `${stats.maintenanceCount} dari ${stats.totalCameras} unit`,
            ratio: stats.maintenanceRatio,
            icon: Wrench,
            footerIcon: ShieldAlert,
            pulse: stats.maintenanceCount > 0,
            onClick: () => onNavigateTab?.('catalog'),
            accent: {
                iconBox: isDark
                    ? 'border-white/12 bg-white/[0.05] text-rose-400'
                    : 'border-stone-900/10 bg-white/45 text-rose-600',
                barGradient: 'from-rose-600 to-rose-400',
                tipGlow: 'shadow-[0_0_8px_rgba(244,63,94,0.9)]',
                footerIconColor: isDark ? 'text-rose-400' : 'text-rose-600',
            },
        },
    ];

    const hatchPattern = isDark
        ? 'repeating-linear-gradient(-45deg, rgba(255,255,255,0.03), rgba(255,255,255,0.03) 4px, rgba(255,255,255,0.08) 4px, rgba(255,255,255,0.08) 8px)'
        : 'repeating-linear-gradient(-45deg, rgba(28,25,23,0.025), rgba(28,25,23,0.025) 4px, rgba(28,25,23,0.065) 4px, rgba(28,25,23,0.065) 8px)';

    return (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {cards.map((card, idx) => {
                const Icon = card.icon;
                const FooterIcon = card.footerIcon;

                return (
                    <motion.div
                        key={card.id}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: idx * 0.06, ease: 'easeOut' }}
                        onClick={card.onClick}
                        role={card.onClick ? 'button' : undefined}
                        tabIndex={card.onClick ? 0 : undefined}
                        onKeyDown={(e) => {
                            if (card.onClick && (e.key === 'Enter' || e.key === ' ')) {
                                e.preventDefault();
                                card.onClick();
                            }
                        }}
                        className={`group relative flex flex-col justify-between overflow-hidden rounded-[1.85rem] border p-4 transition-all duration-300 hover:-translate-y-0.5 sm:p-5 ${
                            card.onClick ? 'cursor-pointer' : ''
                        } ${
                            isDark
                                ? 'border-white/12 shadow-[0_10px_30px_rgba(0,0,0,0.45),0_2px_14px_rgba(234,88,12,0.12)] hover:border-orange-500/40'
                                : 'border-stone-900/10 shadow-[0_8px_28px_rgba(234,88,12,0.10),0_2px_12px_rgba(0,0,0,0.07)] hover:border-orange-500/45'
                        }`}
                    >
                            {/* LAPISAN KACA MATTE / DOFF TIPIS + PANTULAN BIBIR KACA (IDENTIK NAVBAR) */}
                            <div
                                aria-hidden="true"
                                    className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[1.85rem] backdrop-blur-[3.5px] backdrop-saturate-[135%] transition-colors duration-300 ${
                                        isDark
                                ? 'bg-neutral-950/65 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),inset_0_-1px_1px_rgba(0,0,0,0.45)]'
                                : 'bg-white/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.65),inset_0_-1px_1px_rgba(28,25,23,0.08)]'
                       }`}
                    >
                            {/* Tekstur micro-grain etched matte super halus */}
                            <div
                                style={{
                                    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='${
                                        isDark ? '0.055' : '0.035'
                                    }'/%3E%3C/svg%3E")`,
                                }}
                                className="h-full w-full"
                            />
                        </div>

                        {/* 1. HEADER: Judul, Subjudul & Wadah Ikon */}
                        <div className="relative z-10 flex items-start justify-between gap-2">
                            <div className="flex min-w-0 flex-col">
                                <h3
                                    className={`font-['Plus_Jakarta_Sans',sans-serif] text-[13px] font-bold tracking-tight sm:text-sm ${
                                        isDark ? 'text-neutral-100' : 'text-[#1c1917]'
                                    }`}
                                >
                                    {card.title}
                                </h3>
                                <p
                                    className={`mt-0.5 truncate text-[10px] font-medium sm:text-[11px] ${
                                        isDark ? 'text-neutral-400' : 'text-stone-600'
                                    }`}
                                >
                                    {isLoading ? 'Sinkronisasi...' : card.subtitle}
                                </p>
                            </div>

                            <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105 ${card.accent.iconBox}`}
                            >
                                <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                            </div>
                        </div>

                        {/* 2. ANGKA UTAMA & PECAHAN KAPASITAS */}
                        <div className="relative z-10 mt-4 flex items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-1.5">
                                <span
                                    className={`font-['Space_Grotesk',sans-serif] text-3xl font-bold leading-none tracking-tight tabular-nums sm:text-[34px] ${
                                        isDark ? 'text-white' : 'text-[#1c1917]'
                                    }`}
                                >
                                    {isLoading ? '--' : String(card.value).padStart(2, '0')}
                                </span>
                                <span
                                    className={`font-['Plus_Jakarta_Sans',sans-serif] text-[10px] font-bold uppercase tracking-wider sm:text-[11px] ${
                                        isDark ? 'text-neutral-400' : 'text-stone-500'
                                    }`}
                                >
                                    {card.unitLabel}
                                </span>
                            </div>

                            <span
                                className={`font-['Space_Grotesk',sans-serif] text-xs font-semibold tracking-tight tabular-nums ${
                                    isDark ? 'text-neutral-400' : 'text-stone-500'
                                }`}
                            >
                                {isLoading ? '--/--' : card.rightFraction}
                            </span>
                        </div>

                        {/* 3. PROGRESS BAR ARSIR DIAGONAL + VIEWFINDER EXPOSURE TICKS */}
                        <div className="relative z-10 mt-3.5">
                            <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium">
                                <span className={isDark ? 'text-neutral-400' : 'text-stone-600'}>
                                    {isLoading ? 'Menghitung...' : card.barLabel}
                                </span>
                                <span
                                    className={`font-['Space_Grotesk',sans-serif] font-bold tabular-nums ${
                                        isDark ? 'text-neutral-300' : 'text-stone-800'
                                    }`}
                                >
                                    {isLoading ? '0%' : `${card.ratio}%`}
                                </span>
                            </div>

                            {/* Grooved Track dengan Diagonal Hatch */}
                            <div
                                style={{ backgroundImage: hatchPattern }}
                                className={`relative h-2 w-full overflow-hidden rounded-full p-[1.5px] shadow-inner ${
                                    isDark
                                        ? 'bg-neutral-950/45 ring-1 ring-white/10'
                                        : 'bg-stone-900/[0.06] ring-1 ring-stone-900/10'
                                }`}
                            >
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: isLoading ? '0%' : `${card.ratio}%` }}
                                    transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                                    className={`relative flex h-full items-center justify-end rounded-full bg-gradient-to-r ${card.accent.barGradient}`}
                                >
                                    {!isLoading && card.ratio > 0 && (
                                        <span
                                            className={`mr-[1px] h-1 w-1 shrink-0 rounded-full bg-white ${card.accent.tipGlow}`}
                                        />
                                    )}
                                </motion.div>
                            </div>

                            {/* Skala Exposure Viewfinder Kamera */}
                            <div
                                aria-hidden="true"
                                className="mt-1.5 flex items-center justify-between px-0.5"
                            >
                                {EXPOSURE_TICKS.map((tick) => {
                                    const isMajor = tick % 4 === 0;
                                    return (
                                        <span
                                            key={tick}
                                            className={`w-[1px] rounded-full ${
                                                isMajor
                                                    ? isDark
                                                        ? 'h-1.5 bg-neutral-600'
                                                        : 'h-1.5 bg-stone-500/80'
                                                    : isDark
                                                        ? 'h-1 bg-neutral-800'
                                                        : 'h-1 bg-stone-400/70'
                                            }`}
                                        />
                                    );
                                })}
                            </div>
                        </div>

                        {/* 4. FOOTER STRIP: MICRO-ICON + TEKS POLOS */}
                        <div
                            className={`relative z-10 mt-3 flex items-center gap-2 border-t pt-2.5 ${
                                isDark ? 'border-white/10' : 'border-stone-900/10'
                            }`}
                        >
                            <FooterIcon
                                className={`h-3.5 w-3.5 shrink-0 ${card.accent.footerIconColor} ${
                                    card.pulse ? 'animate-pulse' : ''
                                }`}
                            />
                            <span
                                className={`truncate text-[11px] font-medium ${
                                    isDark ? 'text-neutral-300' : 'text-stone-700'
                                }`}
                            >
                                {isLoading ? 'Memuat status...' : card.badge}
                            </span>
                        </div>
                    </motion.div>
                );
            })}
        </div>
    );
}
