import { useState, useEffect, useCallback } from 'react';

export type ActiveQuickModal = 'scanner' | 'manual-booking' | 'pdf-export' | null;

export function useQuickActionFab(isLocked: boolean) {
    const [isOpen, setIsOpen] = useState(false);
    const [activeModal, setActiveModal] = useState<ActiveQuickModal>(null);

    // Tutup menu & modal otomatis jika dashboard terkunci PIN
    useEffect(() => {
        if (!isLocked) return;
        setIsOpen(false);
        setActiveModal(null);
    }, [isLocked]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen]);

    const toggleMenu = useCallback(() => {
        setIsOpen((prev) => !prev);
    }, []);

    const closeMenu = useCallback(() => {
        setIsOpen(false);
    }, []);

    const openActionModal = useCallback((modal: Exclude<ActiveQuickModal, null>) => {
        setIsOpen(false);
        setActiveModal(modal);
    }, []);

    const closeActionModal = useCallback(() => {
        setActiveModal(null);
    }, []);

    return {
        isOpen,
        activeModal,
        toggleMenu,
        closeMenu,
        openActionModal,
        closeActionModal,
    };
}
