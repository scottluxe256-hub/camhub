import { useState, useEffect, useRef } from 'react';
import { useScroll } from '../../components/layout/ScrollAnimate';

export const LANDING_NAV_ITEMS = [
    { name: 'Beranda', id: 'hero' },
    { name: 'Katalog', id: 'katalog' },
    { name: 'Panduan', id: 'sop' },
    { name: 'Saran', id: 'feedback' },
] as const;

const SECTION_IDS = LANDING_NAV_ITEMS.map((item) => item.id);

export function useNavbarIsland(isSplashFinished: boolean) {
    const [isExpanded, setIsExpanded] = useState(isSplashFinished);
    const [isAnimating, setIsAnimating] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const prevSplashFinishedRef = useRef(isSplashFinished);

    const { activeSection } = useScroll(SECTION_IDS, 80);

    // Trigger mekarnya Dynamic Island hanya saat transisi dari false -> true (kunjungan pertama)
    useEffect(() => {
        if (!prevSplashFinishedRef.current && isSplashFinished) {
            setIsAnimating(true);
            setIsExpanded(true);
        }
        prevSplashFinishedRef.current = isSplashFinished;
    }, [isSplashFinished]);

    const handleToggleExpand = () => {
        setIsAnimating(true);
        setIsExpanded((prev) => !prev);
    };

    const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        e.preventDefault();
        const targetElement = document.getElementById(id);
        if (targetElement) {
            const headerOffset = 80;
            const offsetPosition =
                targetElement.getBoundingClientRect().top + window.pageYOffset - headerOffset;
            window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
        }
    };

    return {
        navItems: LANDING_NAV_ITEMS,
        activeSection,
        isExpanded,
        isAnimating,
        setIsAnimating,
        isProfileModalOpen,
        setIsProfileModalOpen,
        handleToggleExpand,
        handleNavClick,
    };
}