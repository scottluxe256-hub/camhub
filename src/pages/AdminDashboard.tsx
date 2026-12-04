import AdminNavbar from '../components/admin/AdminNavbar';
import CommandCards from '../components/admin/CommandCards';
import CommandBentoGrid from '../components/admin/CommandBentoGrid';
import StudioCircuitBackground from '../components/admin/StudioCircuitBackground';
import { useAdminNavigation, useAdminTheme } from '../logics/admin';

export default function AdminDashboard() {
    const { isDark, toggleTheme } = useAdminTheme();
    const {
        activeTab,
        setActiveTab,
        isProfileModalOpen,
        setIsProfileModalOpen,
    } = useAdminNavigation('command');

    return (
        <div
            style={{ minHeight: 'var(--studio-circuit-height, 100dvh)' }}
            className={`relative w-full overflow-x-clip transition-colors duration-300 ${
                isDark ? 'text-neutral-100' : 'text-stone-900'
            }`}
        >
            <StudioCircuitBackground isDark={isDark} />

            <AdminNavbar
                activeTab={activeTab}
                onTabChange={setActiveTab}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                isProfileModalOpen={isProfileModalOpen}
                onOpenProfileModal={() => setIsProfileModalOpen(true)}
                onCloseProfileModal={() => setIsProfileModalOpen(false)}
            />

            {/* Area Konten Utama: tinggi minimum otomatis mengikuti proporsi tinggi sirkuit */}
            <main
                style={{ minHeight: 'var(--studio-circuit-height, 100dvh)' }}
                className="relative z-10 mx-auto max-w-[1640px] px-4 pt-24 pb-12 sm:px-8 lg:px-12"
            >
                {activeTab === 'command' && (
                    <div className="space-y-5 sm:space-y-6">
                        <CommandCards isDark={isDark} onNavigateTab={setActiveTab} />
                        <CommandBentoGrid isDark={isDark} onNavigateTab={setActiveTab} />
                    </div>
                )}
            </main>
        </div>
    );
}
