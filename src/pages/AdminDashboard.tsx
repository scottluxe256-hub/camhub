import { memo, useCallback, useEffect } from 'react';
import AdminNavbar from '../components/admin/AdminNavbar';
import CommandCards from '../components/admin/CommandCards';
import CommandBentoGrid from '../components/admin/CommandBentoGrid';
import AdminCatalogSection from '../components/admin/AdminCatalogSection';
import AdminHistorySection from '../components/admin/AdminHistorySection';
import AdminCrewSection from '../components/admin/AdminCrewSection';
import StudioCircuitBackground from '../components/admin/StudioCircuitBackground';
import { useAdminNavigation, useAdminTheme } from '../logics/admin';

const MemoCircuitBackground = memo(StudioCircuitBackground);
const MemoAdminNavbar = memo(AdminNavbar);
const MemoCommandCards = memo(CommandCards);
const MemoCommandBentoGrid = memo(CommandBentoGrid);
const MemoAdminCatalogSection = memo(AdminCatalogSection);
const MemoAdminHistorySection = memo(AdminHistorySection);
const MemoAdminCrewSection = memo(AdminCrewSection);

export default function AdminDashboard() {
    const { isDark, toggleTheme } = useAdminTheme();
    const {
        activeTab,
        setActiveTab,
        isProfileModalOpen,
        setIsProfileModalOpen,
    } = useAdminNavigation('command');

    // Sinkronkan tema jika diubah dari tombol mode gelap di AdminPinGate
    useEffect(() => {
        const syncThemeFromGate = () => {
            try {
                const storedDark = localStorage.getItem('camhub_admin_theme_v1') === 'dark';
                if (storedDark !== isDark) {
                    toggleTheme();
                }
            } catch {
                // Abaikan jika storage diblokir
            }
        };

        window.addEventListener('camhub:theme-sync', syncThemeFromGate);
        return () => window.removeEventListener('camhub:theme-sync', syncThemeFromGate);
    }, [isDark, toggleTheme]);

    const handleOpenProfile = useCallback(
        () => setIsProfileModalOpen(true),
        [setIsProfileModalOpen]
    );

    const handleCloseProfile = useCallback(
        () => setIsProfileModalOpen(false),
        [setIsProfileModalOpen]
    );

    return (
        <div
            style={
                activeTab === 'command'
                    ? { minHeight: 'var(--studio-circuit-height, 100dvh)' }
                    : undefined
            }
            className={`relative min-h-dvh w-full overflow-x-clip transition-colors duration-300 ${isDark ? 'text-neutral-100' : 'text-stone-900'
                }`}
        >
            <MemoCircuitBackground isDark={isDark} />

            <MemoAdminNavbar
                activeTab={activeTab}
                onTabChange={setActiveTab}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                isProfileModalOpen={isProfileModalOpen}
                onOpenProfileModal={handleOpenProfile}
                onCloseProfileModal={handleCloseProfile}
            />

            {/* Area Konten Utama: tinggi minimum otomatis mengikuti proporsi tinggi sirkuit */}
            <main className="relative z-10 mx-auto max-w-[1640px] px-4 pt-24 pb-5 sm:px-8 sm:pb-6 lg:px-12">
                {activeTab === 'command' && (
                    <div className="space-y-5 sm:space-y-6">
                        <MemoCommandCards isDark={isDark} onNavigateTab={setActiveTab} />
                        <MemoCommandBentoGrid isDark={isDark} onNavigateTab={setActiveTab} />
                    </div>
                )}

                {activeTab === 'catalog' && (
                    <MemoAdminCatalogSection isDark={isDark} />
                )}

                {activeTab === 'history' && (
                    <MemoAdminHistorySection isDark={isDark} />
                )}

                {activeTab === 'students' && (
                    <MemoAdminCrewSection isDark={isDark} />
                )}
            </main>
        </div>
    );
}