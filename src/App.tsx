import { useEffect, useState } from 'react';
import LandingPage from './pages/LandingPage';
import AdminDashboard from './pages/AdminDashboard';
import InputCamera from './InputCamera';
import OnboardingModal from './components/auth/OnboardingModal';
import AdminPinGate from './components/auth/AdminPinGate';
import SplashScreen, { SPLASH_SESSION_KEY } from './components/layout/SplashScreen';
import { initOneSignal, setOneSignalUser, logoutOneSignal } from './lib/onesignal';
import { useAuth } from './context/AuthContext';

const ADMIN_PATH = '/studio-hub';
const ADMIN_REDIRECT_FLAG = 'camhub_admin_redirected';

function readLandingDarkMode(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem('camhub_landing_theme_v1') !== 'light';
  } catch {
    return true;
  }
}

function checkIsRefreshVisit(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.__CAMHUB_IS_REFRESH__ === 'boolean') {
    return window.__CAMHUB_IS_REFRESH__;
  }
  try {
    return sessionStorage.getItem(SPLASH_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const { user, profile, isAdmin, loadingAuth, refreshProfile } = useAuth();
  const [isRefreshVisit] = useState<boolean>(() => checkIsRefreshVisit());
  const [isSplashFinished, setIsSplashFinished] = useState(false);

  const [isLandingDark, setIsLandingDark] = useState<boolean>(readLandingDarkMode);

  useEffect(() => {
    const syncTheme = () => setIsLandingDark(readLandingDarkMode());
    window.addEventListener('camhub:landing-theme-sync', syncTheme);
    window.addEventListener('storage', syncTheme);
    return () => {
      window.removeEventListener('camhub:landing-theme-sync', syncTheme);
      window.removeEventListener('storage', syncTheme);
    };
  }, []);

  const pathname =
    typeof window !== 'undefined' ? window.location.pathname : '/';
  const isAdminRoute =
    pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`);

  const isEditCameraMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('edit-kamera') === '1';

  // Tutup pre-react boot loader jika masuk ke mode edit kamera atau route /studio-hub
  useEffect(() => {
    if (!isEditCameraMode && !isAdminRoute) return;
    window.__CAMHUB_REACT_READY__ = true;
    document.getElementById('camhub-boot-loader')?.remove();
  }, [isEditCameraMode, isAdminRoute]);

  // Pengaturan akses rute:
  // 1) Logout -> reset flag agar login berikutnya tetap auto-redirect ke /studio-hub
  // 2) Non-admin buka /studio-hub -> lempar balik ke '/'
  // 3) Admin baru login di landing page -> lempar ke /studio-hub SEKALI, setelah itu bebas buka '/'
  useEffect(() => {
    if (loadingAuth) return;

    if (!user) {
      try {
        sessionStorage.removeItem(ADMIN_REDIRECT_FLAG);
      } catch {
        // Ignore
      }
    }

    if (isAdminRoute && (!user || !isAdmin)) {
      window.location.replace('/');
      return;
    }

    if (isAdminRoute && user && isAdmin) {
      try {
        sessionStorage.setItem(ADMIN_REDIRECT_FLAG, '1');
      } catch {
        // Ignore
      }
      return;
    }

    if (!isAdminRoute && !isEditCameraMode && user && isAdmin) {
      let alreadyRedirected = false;
      try {
        alreadyRedirected = sessionStorage.getItem(ADMIN_REDIRECT_FLAG) === '1';
      } catch {
        // Ignore
      }

      if (!alreadyRedirected) {
        try {
          sessionStorage.setItem(ADMIN_REDIRECT_FLAG, '1');
        } catch {
          // Ignore
        }
        window.location.replace(ADMIN_PATH);
      }
    }
  }, [loadingAuth, isAdminRoute, isEditCameraMode, user, isAdmin]);

  useEffect(() => {
    let active = true;

    const syncOneSignal = async () => {
      await initOneSignal();
      if (!active) return;

      if (user?.id) {
        await setOneSignalUser(user.id);
      } else {
        await logoutOneSignal();
      }
    };

    syncOneSignal();

    return () => {
      active = false;
    };
  }, [user?.id]);

  // Route /studio-hub: tahan layar sampai auth terverifikasi, lalu munculkan Pop-Up Nama & PIN
  if (isAdminRoute) {
    if (loadingAuth || !user || !isAdmin) {
      return <div className="min-h-screen bg-neutral-950" />;
    }

    return (
      <AdminPinGate profile={profile}>
        <AdminDashboard />
      </AdminPinGate>
    );
  }

  if (isEditCameraMode) {
    return <InputCamera />;
  }

  // Tahan tampilan sesaat HANYA ketika proses auto-redirect perdana setelah login sedang berjalan
  const shouldHoldForAdminRedirect = (() => {
    if (loadingAuth || !user || !isAdmin || isAdminRoute || isEditCameraMode) {
      return false;
    }
    try {
      return sessionStorage.getItem(ADMIN_REDIRECT_FLAG) !== '1';
    } catch {
      return false;
    }
  })();

  if (shouldHoldForAdminRedirect) {
    return <div className="min-h-screen bg-neutral-950" />;
  }

  const needsOnboarding = !loadingAuth && Boolean(user) && (!profile || !profile.nis);
  const isNavbarReady = isSplashFinished || isRefreshVisit;

  return (
    <>
      {!isSplashFinished && (
        <SplashScreen
          isRefresh={isRefreshVisit}
          onComplete={() => setIsSplashFinished(true)}
        />
      )}

      {isSplashFinished && needsOnboarding && user && (
        <OnboardingModal
          userId={user.id}
          isDark={isLandingDark}
          onComplete={async () => {
            await refreshProfile();
          }}
        />
      )}

      <LandingPage isSplashFinished={isNavbarReady} />
    </>
  );
}