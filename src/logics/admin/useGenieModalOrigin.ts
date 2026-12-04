import { useState, useLayoutEffect, type CSSProperties } from 'react';

export type GenieAnchorTarget = 'fab-bottom-right' | 'schedule-top-left';

export type GenieCssVars = CSSProperties &
    Record<'--genie-dx' | '--genie-dy' | '--genie-skew', string>;

export function useGenieModalOrigin(
    isOpen: boolean,
    anchor: GenieAnchorTarget = 'fab-bottom-right'
): GenieCssVars {
    const [vars, setVars] = useState<GenieCssVars>(() =>
        computeGenieVars(anchor)
    );

    useLayoutEffect(() => {
        if (!isOpen) return;
        setVars(computeGenieVars(anchor));
    }, [isOpen, anchor]);

    return vars;
}

function computeGenieVars(anchor: GenieAnchorTarget): GenieCssVars {
    if (typeof window === 'undefined') {
        return {
            '--genie-dx': '140px',
            '--genie-dy': '280px',
            '--genie-skew': '-9deg',
        };
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const centerX = vw / 2;
    const centerY = vh / 2;

    if (anchor === 'fab-bottom-right') {
        const fabEl = document.querySelector<HTMLElement>('[data-studio-fab-trigger]');
        if (fabEl) {
            const rect = fabEl.getBoundingClientRect();
            const originX = rect.left + rect.width / 2;
            const originY = rect.top + rect.height / 2;
            return {
                '--genie-dx': `${Math.round(originX - centerX)}px`, '--genie-dy': `${Math.round(originY - centerY)}px`,
                '--genie-skew': '-9deg',
            };
        }

        const isDesktop = vw >= 640;
        const inset = isDesktop ? 56 : 48; // center dari tombol 56px + offset 28px/20px
        return {
            '--genie-dx': `${Math.round(vw - inset - centerX)}px`, '--genie-dy': `${Math.round(vh - inset - centerY)}px`,
            '--genie-skew': '-9deg',
        };
    }

    const schedEl = document.querySelector<HTMLElement>('[data-studio-schedule-trigger]');
    if (schedEl) {
        const rect = schedEl.getBoundingClientRect();
        const originX = rect.left + rect.width / 2;
        const originY = rect.top + rect.height / 2;
        return {
            '--genie-dx': `${Math.round(originX - centerX)}px`, '--genie-dy': `${Math.round(originY - centerY)}px`,
            '--genie-skew': '9deg',
        };
    }

    return {
        '--genie-dx': `${Math.round(130 - centerX)}px`, '--genie-dy': `${Math.round(34 - centerY)}px`,
        '--genie-skew': '9deg',
    };
}
