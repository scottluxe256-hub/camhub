import { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/layout/Navbar';
import Header from '../components/home/Header';
import SessionOne from '../components/home/SessionOne';
import Katalog from '../components/home/Katalog';
import SessionTwo from '../components/home/SessionTwo';
import Footer from '../components/layout/Footer';
import AuthModal from '../components/auth/AuthModal';

interface LandingPageProps {
  isSplashFinished?: boolean;
}

const LANDING_THEME_KEY = 'camhub_landing_theme_v1';

function readLandingDarkMode(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(LANDING_THEME_KEY) !== 'light';
  } catch {
    return true;
  }
}

export default function LandingPage({ isSplashFinished = true }: LandingPageProps) {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(readLandingDarkMode);

  useEffect(() => {
    try {
      localStorage.setItem(LANDING_THEME_KEY, isDark ? 'dark' : 'light');
      window.dispatchEvent(new Event('camhub:landing-theme-sync'));
    } catch {
      // Abaikan jika storage diblokir
    }
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  const requireAuth = () => {
    setIsAuthOpen(true);
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-300 selection:bg-orange-500 selection:text-white ${isDark ? 'bg-[#080707] text-stone-100' : 'bg-[#fafaf9] text-stone-800'
        }`}
    >
      <Navbar
        isSplashFinished={isSplashFinished}
        onRequireAuth={requireAuth}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
      <main>
        <Header isDark={isDark} />
        <SessionOne isDark={isDark} />
        <Katalog isDark={isDark} onRequireAuth={requireAuth} />
        <SessionTwo isDark={isDark} onRequireAuth={requireAuth} />
      </main>
      <Footer isDark={isDark} />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        defaultView="login"
        isDark={isDark}
      />
    </div>
  );
}