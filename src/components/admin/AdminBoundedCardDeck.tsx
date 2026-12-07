import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { useKatalogMarquee } from '../../logics/katalog/useKatalogMarquee';

export type BoundedDeckVariant = '4x3' | '3x3';

interface AdminBoundedCardDeckProps<T> {
    items: T[];
    variant: BoundedDeckVariant;
    resetKey: string;
    isPaused?: boolean;
    isDark: boolean;
    getItemKey: (item: T) => string;
    renderItem: (
        item: T,
        renderKey: string,
        consumeWasDragged: () => boolean
    ) => ReactNode;
    emptyState?: ReactNode;
}

export default function AdminBoundedCardDeck<T>({
    items,
    variant,
    resetKey,
    isPaused = false,
    isDark,
    getItemKey,
    renderItem,
    emptyState = null,
}: AdminBoundedCardDeckProps<T>) {
    const [bp, setBp] = useState<'mobile' | 'sm' | 'md'>(() => {
        if (typeof window === 'undefined') return 'md';
        if (window.innerWidth >= 768) return 'md';
        if (window.innerWidth >= 640) return 'sm';
        return 'mobile';
    });

    useEffect(() => {
        const mqMd = window.matchMedia('(min-width: 768px)');
        const mqSm = window.matchMedia('(min-width: 640px)');

        const syncBreakpoint = () => {
            if (mqMd.matches) setBp('md');
            else if (mqSm.matches) setBp('sm');
            else setBp('mobile');
        };

        syncBreakpoint();
        mqMd.addEventListener('change', syncBreakpoint);
        mqSm.addEventListener('change', syncBreakpoint);
        return () => {
            mqMd.removeEventListener('change', syncBreakpoint);
            mqSm.removeEventListener('change', syncBreakpoint);
        };
    }, []);

    // Kapasitas maksimal 3 baris sebelum beralih ke infinite marquee:
    // - 4x3 (Katalog): 12 kartu di layar >= 768px, 6 kartu di potret sempit
    // - 3x3 (Riwayat & Member): 9 kartu di layar >= 768px, 6 di sm, 3 di potret sempit
    const maxStaticItems =
        variant === '4x3'
            ? bp === 'md'
                ? 12
                : 6
            : bp === 'md'
                ? 9
                : bp === 'sm'
                    ? 6
                    : 3;

    const isMarqueeActive = items.length > maxStaticItems;

    const {
        sectionRef,
        viewportRef,
        trackRef,
        primarySetRef,
        cloneSetRef,
        consumeWasDragged,
        handlers,
    } = useKatalogMarquee({
        active: isMarqueeActive && !isPaused,
        resetKey: `${variant}-${resetKey}-${items.length}-${bp}`,
    });

    if (items.length === 0) {
        return <>{emptyState}</>;
    }

    // Lebar kartu saat mode statis agar 1, 2, atau 3 kartu tetap rata tengah & proporsional
    const getStaticCardWidthClass = () => {
        if (items.length === 1) {
            return variant === '4x3'
                ? 'w-full max-w-[320px]'
                : 'w-full max-w-[400px]';
        }
        if (variant === '4x3') {
            return 'w-[calc(50%-7px)] md:w-[calc(25%-11px)]';
        }
        return 'w-full sm:w-[calc(50%-7px)] md:w-[calc(33.333%-10px)]';
    };

    const marqueeGridClasses =
        variant === '4x3'
            ? 'grid shrink-0 grid-flow-col grid-rows-3 auto-cols-[205px] gap-3.5 sm:auto-cols-[235px] lg:auto-cols-[260px]'
            : 'grid shrink-0 grid-flow-col grid-rows-3 auto-cols-[285px] gap-3.5 sm:auto-cols-[315px] lg:auto-cols-[345px]';

    return (
        <div ref={sectionRef as RefObject<HTMLDivElement>} className="w-full">
            {!isMarqueeActive ? (
                <div className="flex w-full flex-wrap justify-center gap-3.5">
                    {items.map((item) => {
                        const key = getItemKey(item);
                        return (
                            <div
                                key={key}
                                className={`flex flex-col ${getStaticCardWidthClass()}`}
                            >
                                {renderItem(item, key, consumeWasDragged)}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div>
                    <div
                        ref={viewportRef}
                        style={{
                            maskImage:
                                'linear-gradient(to right, transparent 0%, black 2.5%, black 97.5%, transparent 100%)',
                            WebkitMaskImage:
                                'linear-gradient(to right, transparent 0%, black 2.5%, black 97.5%, transparent 100%)',
                        }}
                        className="relative overflow-hidden py-0.5"
                    >
                        <div
                            ref={trackRef}
                            {...handlers}
                            style={{ willChange: 'transform' }}
                            className="flex w-max cursor-grab gap-3.5 select-none active:cursor-grabbing"
                        >
                            {/* Set Asli */}
                            <div
                                ref={primarySetRef}
                                className={marqueeGridClasses}
                            >
                                {items.map((item) => {
                                    const key = getItemKey(item);
                                    return (
                                        <div
                                            key={`setA-${key}`}
                                            className="flex flex-col"
                                        >
                                            {renderItem(
                                                item,
                                                `setA-${key}`,
                                                consumeWasDragged
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Set Kloningan untuk Loop Seamless */}
                            <div
                                ref={cloneSetRef}
                                aria-hidden="true"
                                className={marqueeGridClasses}
                            >
                                {items.map((item) => {
                                    const key = getItemKey(item);
                                    return (
                                        <div
                                            key={`setB-${key}`}
                                            className="flex flex-col"
                                        >
                                            {renderItem(
                                                item,
                                                `setB-${key}`,
                                                consumeWasDragged
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <p
                        className={`mt-2 text-center text-[11px] font-medium ${isDark ? 'text-neutral-500' : 'text-stone-400'
                            }`}
                    >
                        Geser ke samping untuk menelusuri seluruh data ↔
                    </p>
                </div>
            )}
        </div>
    );
}
