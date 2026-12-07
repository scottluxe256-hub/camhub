import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ShieldCheck, KeyRound, UserCheck, ArrowRight, RotateCcw } from 'lucide-react';
import type { ProfileItem } from '../../types/database';

interface AdminPinGateProps {
    profile: ProfileItem | null;
    children: ReactNode;
}

const ADMIN_THEME_KEY = 'camhub_admin_theme_v1';

const readAdminDarkMode = (): boolean => {
    try {
        return localStorage.getItem(ADMIN_THEME_KEY) !== 'light';
    } catch {
        return true;
    }
};

export default function AdminPinGate({ profile, children }: AdminPinGateProps) {
    const storageKey = profile?.id ? `camhub_verified_admin_${profile.id}` : '';

    const [isUnlocked, setIsUnlocked] = useState(false);
    const [isDark, setIsDark] = useState<boolean>(readAdminDarkMode);
    const [savedName, setSavedName] = useState<string>('');
    const [namaInput, setNamaInput] = useState('');
    const [pinInput, setPinInput] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        const syncTheme = () => setIsDark(readAdminDarkMode());
        syncTheme();

        window.addEventListener('camhub:theme-sync', syncTheme);
        window.addEventListener('storage', syncTheme);
        return () => {
            window.removeEventListener('camhub:theme-sync', syncTheme);
            window.removeEventListener('storage', syncTheme);
        };
    }, [isUnlocked]);

    useEffect(() => {
        if (!storageKey) return;
        try {
            const stored = localStorage.getItem(storageKey);
            if (stored) {
                setSavedName(stored);
            }
        } catch {
            // Abaikan jika storage diblokir browser
        }
    }, [storageKey]);

    useEffect(() => {
        const lockDashboard = () => {
            setIsUnlocked(false);
            setPinInput('');
            setErrorMsg('');
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                lockDashboard();
            }
        };

        window.addEventListener('pagehide', lockDashboard);
        window.addEventListener('camhub:lock-admin', lockDashboard);
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            window.removeEventListener('pagehide', lockDashboard);
            window.removeEventListener('camhub:lock-admin', lockDashboard);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, []);

    const handleResetSavedName = () => {
        if (storageKey) {
            try {
                localStorage.removeItem(storageKey);
            } catch {
                // Ignore
            }
        }
        setSavedName('');
        setNamaInput('');
        setPinInput('');
        setErrorMsg('');
    };

    const handleVerify = (e: FormEvent) => {
        e.preventDefault();
        setErrorMsg('');

        const dbName = (profile?.nama_lengkap ?? '').trim();
        const dbPin = (profile?.admin_pin ?? '').trim();

        if (!dbName) {
            setErrorMsg('Nama lengkap admin belum diisi di tabel profiles Supabase.');
            return;
        }

        if (!dbPin) {
            setErrorMsg('PIN Admin belum diatur di kolom admin_pin Supabase.');
            return;
        }

        if (!savedName) {
            const normalizedInput = namaInput.trim().toLowerCase();
            const normalizedDb = dbName.toLowerCase();

            if (!normalizedInput || normalizedInput !== normalizedDb) {
                setErrorMsg('Nama admin tidak sesuai dengan akun yang login.');
                return;
            }
        }

        if (pinInput.trim() !== dbPin) {
            setErrorMsg('PIN Admin salah. Silakan coba lagi.');
            setPinInput('');
            return;
        }

        if (storageKey) {
            try {
                localStorage.setItem(storageKey, dbName);
            } catch {
                // Ignore
            }
        }

        setSavedName(dbName);
        setPinInput('');
        setIsUnlocked(true);
    };

    return (
        <div className="relative min-h-screen w-full overflow-x-hidden">
            <div
                aria-hidden={!isUnlocked}
                className={`transition-all duration-500 ${isUnlocked
                    ? 'pointer-events-auto blur-0 brightness-100'
                    : `pointer-events-none h-screen overflow-hidden select-none blur-md ${isDark ? 'brightness-50' : 'brightness-75'}`
                    }`}
            >
                {children}
            </div>

            {!isUnlocked && (
                <div
                    className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-colors duration-300 ${isDark ? 'bg-black/65' : 'bg-black/35 backdrop-blur-md'
                        }`}
                >
                    <div
                        className={`w-full max-w-sm rounded-3xl border p-7 transition-colors duration-300 [transform:translateZ(0)] ${isDark
                            ? 'border-orange-500/20 bg-[#080707]/88 text-stone-100 shadow-[0_4px_14px_-3px_rgba(249,115,22,0.22)]'
                            : 'border-transparent bg-white text-stone-900 shadow-2xl'
                            }`}
                    >
                        <div
                            className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border ${isDark
                                ? 'border-orange-500/25 bg-orange-500/15 text-orange-400'
                                : 'border-transparent bg-orange-500/10 text-orange-600'
                                }`}
                        >
                            <ShieldCheck className="h-6 w-6" />
                        </div>

                        <h2
                            className={`text-center font-['Outfit',sans-serif] text-xl font-extrabold ${isDark ? 'text-stone-100' : 'text-stone-900'
                                }`}
                        >
                            Verifikasi Ruang Kontrol
                        </h2>
                        <p
                            className={`mt-1 text-center text-xs font-medium ${isDark ? 'text-stone-400' : 'text-stone-500'
                                }`}
                        >
                            {savedName
                                ? 'Masukkan PIN Admin untuk membuka kembali dashboard.'
                                : 'Konfirmasi nama admin dan PIN untuk masuk ke dashboard.'}
                        </p>

                        {errorMsg && (
                            <div
                                className={`mt-4 rounded-xl border p-3 text-center text-xs font-semibold ${isDark
                                    ? 'border-red-500/30 bg-red-950/50 text-red-300'
                                    : 'border-red-200 bg-red-50 text-red-600'
                                    }`}
                            >
                                {errorMsg}
                            </div>
                        )}

                        <form onSubmit={handleVerify} autoComplete="off" className="mt-5 space-y-4">
                            {savedName ? (
                                <div
                                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${isDark
                                        ? 'border-emerald-500/25 bg-emerald-950/35'
                                        : 'border-emerald-200 bg-emerald-50/70'
                                        }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <UserCheck
                                            className={`h-4 w-4 ${isDark ? 'text-emerald-400' : 'text-emerald-600'
                                                }`}
                                        />
                                        <div>
                                            <p
                                                className={`text-[10px] font-bold tracking-wider uppercase ${isDark ? 'text-emerald-400' : 'text-emerald-700'
                                                    }`}
                                            >
                                                Admin Terdeteksi
                                            </p>
                                            <p
                                                className={`text-xs font-extrabold ${isDark ? 'text-stone-100' : 'text-stone-900'
                                                    }`}
                                            >
                                                {savedName}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleResetSavedName}
                                        title="Ganti nama admin"
                                        className={`flex items-center gap-1 text-[11px] font-bold transition ${isDark
                                            ? 'text-stone-400 hover:text-orange-400'
                                            : 'text-stone-500 hover:text-stone-800'
                                            }`}
                                    >
                                        <RotateCcw className="h-3 w-3" />
                                        Ubah
                                    </button>
                                </div>
                            ) : (
                                <div>
                                    <label
                                        className={`text-[11px] font-extrabold tracking-wider uppercase ${isDark ? 'text-stone-400' : 'text-stone-500'
                                            }`}
                                    >
                                        Nama Admin
                                    </label>
                                    <input
                                        type="text"
                                        name="camhub_admin_verify_name"
                                        autoComplete="off"
                                        required
                                        autoFocus
                                        value={namaInput}
                                        onChange={(e) => setNamaInput(e.target.value)}
                                        placeholder="Masukkan nama admin"
                                        className={`mt-1.5 w-full rounded-2xl border px-4 py-3 text-xs font-semibold outline-none transition focus:ring-2 focus:ring-orange-500/20 ${isDark
                                            ? 'border-orange-500/20 bg-stone-950/90 text-stone-100 placeholder:text-stone-500 focus:border-orange-500/60 focus:bg-stone-950'
                                            : 'border-stone-200 bg-stone-50 text-stone-800 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white'
                                            }`}
                                    />
                                </div>
                            )}

                            <div>
                                <label
                                    className={`text-[11px] font-extrabold tracking-wider uppercase ${isDark ? 'text-stone-400' : 'text-stone-500'
                                        }`}
                                >
                                    PIN Admin
                                </label>
                                <div className="relative mt-1.5">
                                    <KeyRound
                                        className={`absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 ${isDark ? 'text-stone-500' : 'text-stone-400'
                                            }`}
                                    />
                                    <input
                                        type="password"
                                        name="camhub_admin_verify_pin"
                                        autoComplete="new-password"
                                        inputMode="numeric"
                                        required
                                        autoFocus={Boolean(savedName)}
                                        value={pinInput}
                                        onChange={(e) => setPinInput(e.target.value)}
                                        placeholder="Masukkan PIN"
                                        className={`w-full rounded-2xl border py-3 pr-4 pl-11 text-xs font-bold tracking-widest outline-none transition focus:ring-2 focus:ring-orange-500/20 ${isDark
                                            ? 'border-orange-500/20 bg-stone-950/90 text-stone-100 placeholder:text-stone-500 focus:border-orange-500/60 focus:bg-stone-950'
                                            : 'border-stone-200 bg-stone-50 text-stone-800 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white'
                                            }`}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className={`mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-orange-600 py-3.5 text-xs font-extrabold text-white transition hover:bg-orange-500 active:scale-95 ${isDark ? 'shadow-[0_4px_14px_-3px_rgba(249,115,22,0.35)]' : ''
                                    }`}
                            >
                                Buka Dashboard <ArrowRight className="h-4 w-4" />
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}