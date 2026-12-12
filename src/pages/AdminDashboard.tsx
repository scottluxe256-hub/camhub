import {
    memo,
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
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
                const storedDark =
                    localStorage.getItem('camhub_admin_theme_v1') === 'dark';
                if (storedDark !== isDark) {
                    toggleTheme();
                }
            } catch {
                // Abaikan jika storage diblokir
            }
        };

        window.addEventListener('camhub:theme-sync', syncThemeFromGate);
        return () =>
            window.removeEventListener('camhub:theme-sync', syncThemeFromGate);
    }, [isDark, toggleTheme]);

    // Kunci warna latar html & body agar tidak pernah muncul celah putih saat overscroll
    useEffect(() => {
        const bgColor = isDark ? '#080707' : '#fafaf9';
        const prevHtmlBg = document.documentElement.style.backgroundColor;
        const prevBodyBg = document.body.style.backgroundColor;
        const prevOverscroll = document.body.style.overscrollBehaviorY;

        document.documentElement.style.backgroundColor = bgColor;
        document.body.style.backgroundColor = bgColor;
        document.body.style.overscrollBehaviorY = 'none';

        return () => {
            document.documentElement.style.backgroundColor = prevHtmlBg;
            document.body.style.backgroundColor = prevBodyBg;
            document.body.style.overscrollBehaviorY = prevOverscroll;
        };
    }, [isDark]);

    const mainRef = useRef<HTMLElement | null>(null);
    const isSingleScreenTab =
        activeTab === 'students' || activeTab === 'history';

    const [pageLockState, setPageLockState] = useState<{
        height: number;
        isScrollable: boolean;
    }>({
        height: typeof window !== 'undefined' ? window.innerHeight : 0,
        isScrollable: false,
    });

    const recalculatePageBounds = useCallback(() => {
        if (typeof window === 'undefined') return;
        const viewportH = Math.max(
            window.innerHeight,
            document.documentElement.clientHeight
        );
        const circuitH = Number(
            document.documentElement.dataset.studioCircuitHeight || 0
        );
        const contentH = mainRef.current
            ? Math.ceil(mainRef.current.getBoundingClientRect().height)
            : 0;

        const isCircuitTallerThanViewport = circuitH > viewportH + 1;

        const targetH = isSingleScreenTab
            ? isCircuitTallerThanViewport
                ? Math.max(circuitH, contentH)
                : viewportH
            : Math.max(viewportH, circuitH, contentH);

        const isScrollable = targetH > viewportH + 1;
        if (!isScrollable && window.scrollY !== 0) {
            window.scrollTo(0, 0);
        }

        setPageLockState((prev) =>
            prev.height === targetH && prev.isScrollable === isScrollable
                ? prev
                : { height: targetH, isScrollable }
        );
    }, [isSingleScreenTab]);

    useLayoutEffect(() => {
        window.scrollTo(0, 0);
        recalculatePageBounds();
    }, [activeTab, recalculatePageBounds]);

    useEffect(() => {
        const htmlEl = document.documentElement;
        const bodyEl = document.body;

        if (pageLockState.isScrollable) {
            htmlEl.style.overflowY = '';
            bodyEl.style.overflowY = '';
        } else {
            window.scrollTo(0, 0);
            htmlEl.style.overflowY = 'hidden';
            bodyEl.style.overflowY = 'hidden';
        }

        return () => {
            htmlEl.style.overflowY = '';
            bodyEl.style.overflowY = '';
        };
    }, [pageLockState.isScrollable]);

    useEffect(() => {
        const mainEl = mainRef.current;
        const observer =
            typeof ResizeObserver !== 'undefined' && mainEl
                ? new ResizeObserver(() => recalculatePageBounds())
                : null;

        if (observer && mainEl) {
            observer.observe(mainEl);
        }

        const vv = window.visualViewport;
        window.addEventListener('resize', recalculatePageBounds);
        vv?.addEventListener('resize', recalculatePageBounds);
        window.addEventListener('camhub:circuit-resize', recalculatePageBounds);
        recalculatePageBounds();

        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', recalculatePageBounds);
            vv?.removeEventListener('resize', recalculatePageBounds);
            window.removeEventListener(
                'camhub:circuit-resize',
                recalculatePageBounds
            );
        };
    }, [activeTab, recalculatePageBounds]);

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
                pageLockState.height > 0
                    ? pageLockState.isScrollable
                        ? { minHeight: `max(${pageLockState.height}px, 100dvh)` }
                        : {
                              height: `${pageLockState.height}px`,
                              minHeight: '100dvh',
                          }
                    : { minHeight: '100dvh' }
            }
            className={`relative w-full overflow-x-clip transition-colors duration-300 ${
                pageLockState.isScrollable ? '' : 'overflow-y-hidden'
            } ${isDark ? 'text-neutral-100' : 'text-stone-900'}`}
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

            {/* Area Konten Utama: selalu aliran normal atas-ke-bawah */}
            <main
                ref={mainRef}
                className="relative z-10 mx-auto flow-root w-full max-w-[1640px] px-3.5 pt-[66px] pb-2 sm:px-8 sm:pt-[84px] sm:pb-4 lg:px-12"
            >

                {activeTab === 'command' && (
                    <div className="space-y-5 sm:space-y-6">
                        <MemoCommandCards
                            isDark={isDark}
                            onNavigateTab={setActiveTab}
                        />
                        <MemoCommandBentoGrid
                            isDark={isDark}
                            onNavigateTab={setActiveTab}
                        />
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
