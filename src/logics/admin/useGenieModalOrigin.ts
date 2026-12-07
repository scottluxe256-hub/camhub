import { useState, useLayoutEffect, type CSSProperties } from 'react';

export type GenieAnchorTarget =
    | 'fab-bottom-right'
    | 'schedule-top-left'
    | 'schedule-top-right'
    | 'profile-top-right';

export type GenieCssVars = CSSProperties &
    Partial<
        Record<
            | '--genie-dx'
            | '--genie-dy'
            | '--genie-ox'
            | '--genie-oy'
            | '--genie-ang'
            | '--genie-neg-ang'
            | '--genie-sx'
            | '--genie-sy',
            string
        >
    >;

const MODAL_SELECTOR =
    '.studio-genie-modal, .studio-pdf-fan-modal, .studio-sched-modal, .studio-profile-modal';

function computeAngleDeg(dx: number, dy: number): number {
    if (Math.hypot(dx, dy) < 4) return 0;
    return Math.round(Math.atan2(dy, dx) * (180 / Math.PI) * 10) / 10;
}

function computeAdaptiveTailScale(
    vw: number,
    vh: number,
    rect?: DOMRect | null
): { sx: number; sy: number } {
    const isPortrait = vh > vw;
    const width = rect && rect.width > 0 ? rect.width : Math.min(vw * 0.92, 540);
    const height =
        rect && rect.height > 0
            ? rect.height
            : isPortrait
              ? vh * 0.82
              : vh * 0.78;

    const diag = Math.max(1, Math.hypot(width, height));
    const minSide = Math.max(1, Math.min(width, height));

    // Jaga panjang visual ekor tetap proporsional (~62px di potret, ~74px di lanskap)
    const targetTailPx = isPortrait ? 62 : 74;
    const targetPinchPx = isPortrait ? 14 : 11;

    const sx = Math.max(0.08, Math.min(0.2, +(targetTailPx / diag).toFixed(3)));
    const sy = Math.max(
        0.016,
        Math.min(0.055, +(targetPinchPx / minSide).toFixed(3))
    );

    return { sx, sy };
}

export function useGenieModalOrigin(
    isOpen: boolean,
    anchor: GenieAnchorTarget = 'fab-bottom-right'
): GenieCssVars {
    const [vars, setVars] = useState<GenieCssVars>(() =>
        computeFallbackVars(anchor)
    );
    const [isArmed, setIsArmed] = useState(false);

    useLayoutEffect(() => {
        if (!isOpen) {
            setIsArmed(false);
            return;
        }

        document.body.dataset.studioModalOpen = 'true';

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const triggerPt = getTriggerCenterPoint(anchor);
        const dx = Math.round(triggerPt.x - vw / 2);
        const dy = Math.round(triggerPt.y - vh / 2);
        const ang = computeAngleDeg(dx, dy);

        const modals = document.querySelectorAll<HTMLElement>(MODAL_SELECTOR);
        const modalEl = modals.length > 0 ? modals[modals.length - 1] : null;
        const rect = modalEl ? modalEl.getBoundingClientRect() : null;
        const { sx, sy } = computeAdaptiveTailScale(vw, vh, rect);

        const nextVars: GenieCssVars = {
            '--genie-dx': `${dx}px`,
            '--genie-dy': `${dy}px`,
            '--genie-ang': `${ang}deg`,
            '--genie-neg-ang': `${-ang}deg`,
            '--genie-sx': `${sx}`,
            '--genie-sy': `${sy}`,
        };

        if (rect && rect.width > 0 && rect.height > 0) {
            nextVars['--genie-ox'] = `${Math.round(triggerPt.x - rect.left)}px`;
            nextVars['--genie-oy'] = `${Math.round(triggerPt.y - rect.top)}px`;
        }

        setVars(nextVars);
        setIsArmed(true);

        return () => {
            delete document.body.dataset.studioModalOpen;
        };
    }, [isOpen, anchor]);

    if (isOpen && !isArmed) {
        return {
            ...vars,
            opacity: 0,
            transform: 'none',
            animation: 'none',
        };
    }

    return vars;
}

function getTriggerCenterPoint(anchor: GenieAnchorTarget): {
    x: number;
    y: number;
} {
    if (typeof window === 'undefined') {
        return { x: 180, y: 640 };
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const selectorMap: Record<GenieAnchorTarget, string> = {
        'fab-bottom-right': '[data-studio-fab-trigger]',
        'schedule-top-right': '[data-studio-schedule-right-trigger]',
        'profile-top-right': '[data-studio-profile-trigger]',
        'schedule-top-left': '[data-studio-schedule-trigger]',
    };

    const el = document.querySelector<HTMLElement>(selectorMap[anchor]);
    if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            return {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
            };
        }
    }

    if (anchor === 'fab-bottom-right') {
        const inset = vw >= 640 ? 56 : 48;
        return { x: vw - inset, y: vh - inset };
    }
    if (anchor === 'schedule-top-right') {
        return { x: vw - 140, y: 34 };
    }
    if (anchor === 'profile-top-right') {
        return { x: vw - 44, y: 34 };
    }
    return { x: 130, y: 34 };
}

function computeFallbackVars(anchor: GenieAnchorTarget): GenieCssVars {
    if (typeof window === 'undefined') {
        return {
            '--genie-dx': '140px',
            '--genie-dy': '280px',
            '--genie-ang': '63.4deg',
            '--genie-neg-ang': '-63.4deg',
            '--genie-sx': '0.09',
            '--genie-sy': '0.04',
        };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pt = getTriggerCenterPoint(anchor);
    const dx = Math.round(pt.x - vw / 2);
    const dy = Math.round(pt.y - vh / 2);
    const ang = computeAngleDeg(dx, dy);
    const { sx, sy } = computeAdaptiveTailScale(vw, vh, null);

    return {
        '--genie-dx': `${dx}px`,
        '--genie-dy': `${dy}px`,
        '--genie-ang': `${ang}deg`,
        '--genie-neg-ang': `${-ang}deg`,
        '--genie-sx': `${sx}`,
        '--genie-sy': `${sy}`,
    };
}
