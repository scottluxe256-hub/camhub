import { useState } from 'react';
import { LayoutGrid, Camera, History, Users } from 'lucide-react';

export type AdminTabId = 'command' | 'catalog' | 'history' | 'students';

export const ADMIN_NAV_ITEMS = [
    { name: 'Utama', id: 'command' as const, icon: LayoutGrid },
    { name: 'Katalog', id: 'catalog' as const, icon: Camera },
    { name: 'Riwayat', id: 'history' as const, icon: History },
    { name: 'Siswa', id: 'students' as const, icon: Users },
];

export function useAdminNavigation(initialTab: AdminTabId = 'command') {
    const [activeTab, setActiveTab] = useState<AdminTabId>(initialTab);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

    return {
        navItems: ADMIN_NAV_ITEMS,
        activeTab,
        setActiveTab,
        isProfileModalOpen,
        setIsProfileModalOpen,
    };
}