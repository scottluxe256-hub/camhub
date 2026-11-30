import AdminNavbar from '../components/admin/AdminNavbar';
import CommandCards from '../components/admin/CommandCards';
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
            className={`relative min-h-screen w-full overflow-x-hidden transition-colors duration-300 ${isDark ? 'text-neutral-100' : 'text-stone-900'
                }`}
        >
            <img
                src={isDark ? '/bg-studio-dark.avif' : '/bg-studio-light.avif'}
                alt=""
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-0 h-full w-full select-none object-cover object-center transition-opacity duration-300"
            />

            <AdminNavbar
                activeTab={activeTab}
                onTabChange={setActiveTab}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                isProfileModalOpen={isProfileModalOpen}
                onOpenProfileModal={() => setIsProfileModalOpen(true)}
                onCloseProfileModal={() => setIsProfileModalOpen(false)}
            />

            {/* Area Konten Utama: diperlebar ke 1640px agar penuh di monitor PC maupun laptop */}
            <main className="relative z-10 mx-auto min-h-screen max-w-[1640px] px-4 pt-24 pb-12 sm:px-8 lg:px-12">
                {activeTab === 'command' && (
                    <div className="space-y-6">
                        <CommandCards isDark={isDark} onNavigateTab={setActiveTab} />
                    </div>
                )}
            </main>
        </div>
    );
}