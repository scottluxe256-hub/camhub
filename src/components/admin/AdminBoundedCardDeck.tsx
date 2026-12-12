import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { useKatalogMarquee } from '../../logics/katalog/useKatalogMarquee';

export type BoundedDeckVariant = '4x3' | '4x2' | '3x3';

type DeckBreakpoint = 'mobile' | 'sm' | 'md' | 'lg';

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
    const [bp, setBp] = useState<DeckBreakpoint>(() => {
        if (typeof window === 'undefined') return 'lg';
        if (window.innerWidth >= 1024) return 'lg';
        if (window.innerWidth >= 768) return 'md';
        if (window.innerWidth >= 640) return 'sm';
        return 'mobile';
    });

    useEffect(() => {
        const mqLg = window.matchMedia('(min-width: 1024px)');
        const mqMd = window.matchMedia('(min-width: 768px)');
        const mqSm = window.matchMedia('(min-width: 640px)');

        const syncBreakpoint = () => {
            if (mqLg.matches) setBp('lg');
            else if (mqMd.matches) setBp('md');
            else if (mqSm.matches) setBp('sm');
            else setBp('mobile');
        };

        syncBreakpoint();
        mqLg.addEventListener('change', syncBreakpoint);
        mqMd.addEventListener('change', syncBreakpoint);
        mqSm.addEventListener('change', syncBreakpoint);
        return () => {
            mqLg.removeEventListener('change', syncBreakpoint);
            mqMd.removeEventListener('change', syncBreakpoint);
            mqSm.removeEventListener('change', syncBreakpoint);
        };
    }, []);

    const isMdUp = bp === 'md' || bp === 'lg';

    // Di potret (< sm), maksimal 2 kartu vertikal; >= 3 otomatis geser samping 2 baris
    const maxStaticItems =
        variant === '4x2'
            ? isMdUp
                ? 8
                : 4
            : variant === '4x3'
              ? isMdUp
                  ? 12
                  : 6
              : isMdUp
                ? 9
                : bp === 'sm'
                  ? 6
                  : 2;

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

    const isFourCol = variant === '4x3' || variant === '4x2';

    const getStaticCardWidthClass = () => {
        if (items.length === 1) {
            return isFourCol
                ? 'w-full max-w-[320px]'
                : 'w-full max-w-[400px]';
        }
        if (isFourCol) {
            return 'w-[calc(50%-7px)] md:w-[calc(25%-11px)]';
        }
        return 'w-full sm:w-[calc(50%-7px)] md:w-[calc(33.333%-10px)]';
    };

    // Mengisi menyamping (grid-flow-row) lebih dulu agar slot kanan terisi sebelum turun baris
    const maxRows =
        variant === '4x2'
            ? 2
            : bp === 'mobile'
              ? 2
              : 3;
    const colCount = Math.max(1, Math.ceil(items.length / maxRows));
    const cardColWidth = isFourCol
        ? bp === 'lg'
            ? '260px'
            : bp === 'sm' || bp === 'md'
              ? '235px'
              : '205px'
        : bp === 'lg'
          ? '345px'
          : bp === 'sm' || bp === 'md'
            ? '315px'
            : '285px';

    const marqueeGridStyle = {
        gridTemplateColumns: `repeat(${colCount}, ${cardColWidth})`,
        gridAutoRows: '1fr',
    };

    return (
        <div ref={sectionRef as RefObject<HTMLDivElement>} className="w-full">
            {!isMarqueeActive ? (
                <div className="flex w-full flex-wrap justify-center gap-3.5">
                    {items.map((item) => {
                        const key = getItemKey(item);
                        return (
                            <div
                                key={key}
                                className={`flex min-h-0 flex-col [contain:layout] ${getStaticCardWidthClass()}`}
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
                                style={marqueeGridStyle}
                                className="grid shrink-0 grid-flow-row gap-3.5"
                            >
                                {items.map((item) => {
                                    const key = getItemKey(item);
                                    return (
                                        <div
                                            key={`setA-${key}`}
                                            className="flex min-h-0 flex-col [contain:layout]"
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
                                style={marqueeGridStyle}
                                className="grid shrink-0 grid-flow-row gap-3.5"
                            >
                                {items.map((item) => {
                                    const key = getItemKey(item);
                                    return (
                                        <div
                                            key={`setB-${key}`}
                                            className="flex min-h-0 flex-col [contain:layout]"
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
                        className={`mt-2 text-center text-[11px] font-medium ${
                            isDark ? 'text-neutral-500' : 'text-stone-400'
                        }`}
                    >
                        Geser ke samping untuk menelusuri seluruh data ↔
                    </p>
                </div>
            )}
        </div>
    );
}
