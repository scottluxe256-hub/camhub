import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ShieldCheck, KeyRound, UserCheck, ArrowRight, RotateCcw } from 'lucide-react';
import type { ProfileItem } from '../../types/database';

interface AdminPinGateProps {
    profile: ProfileItem | null;
    children: ReactNode;
}

export default function AdminPinGate({ profile, children }: AdminPinGateProps) {
    const storageKey = profile?.id ? `camhub_verified_admin_${profile.id}` : '';

    const [isUnlocked, setIsUnlocked] = useState(false);
    const [savedName, setSavedName] = useState<string>('');
    const [namaInput, setNamaInput] = useState('');
    const [pinInput, setPinInput] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    // Cek apakah nama admin sudah pernah terverifikasi sebelumnya di device ini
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

    // Kunci ulang otomatis saat pindah aplikasi lain, tutup tab, atau keluar halaman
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

        // Jika nama belum tersimpan, cocokkan input nama (case-insensitive)
        if (!savedName) {
            const normalizedInput = namaInput.trim().toLowerCase();
            const normalizedDb = dbName.toLowerCase();

            if (!normalizedInput || normalizedInput !== normalizedDb) {
                setErrorMsg('Nama admin tidak sesuai dengan akun yang login.');
                return;
            }
        }

        // Cocokkan PIN
        if (pinInput.trim() !== dbPin) {
            setErrorMsg('PIN Admin salah. Silakan coba lagi.');
            setPinInput('');
            return;
        }

        // Simpan nama resmi dari database agar berikutnya cukup isi PIN saja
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
            {/* Lapisan Belakang: Dashboard langsung ter-render dari awal, diburamkan & dikunci saat locked */}
            <div
                aria-hidden={!isUnlocked}
                className={`transition-all duration-500 ${isUnlocked
                    ? 'pointer-events-auto blur-0 brightness-100'
                    : 'pointer-events-none h-screen overflow-hidden select-none blur-md brightness-75'
                    }`}
            >
                {children}
            </div>

            {/* Lapisan Depan: Overlay Frosted Glass + Pop-Up Card Putih */}
            {!isUnlocked && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-md">
                    <div className="w-full max-w-sm rounded-3xl bg-white p-7 text-stone-900 shadow-2xl">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600">
                            <ShieldCheck className="h-6 w-6" />
                        </div>

                        <h2 className="text-center font-['Outfit',sans-serif] text-xl font-extrabold text-stone-900">
                            Verifikasi Ruang Kontrol
                        </h2>
                        <p className="mt-1 text-center text-xs font-medium text-stone-500">
                            {savedName
                                ? 'Masukkan PIN Admin untuk membuka kembali dashboard.'
                                : 'Konfirmasi nama admin dan PIN untuk masuk ke dashboard.'}
                        </p>

                        {errorMsg && (
                            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-center text-xs font-semibold text-red-600">
                                {errorMsg}
                            </div>
                        )}

                        <form onSubmit={handleVerify} autoComplete="off" className="mt-5 space-y-4">
                            {/* Kolom 1: Nama Admin */}
                            {savedName ? (
                                <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                                    <div className="flex items-center gap-2.5">
                                        <UserCheck className="h-4 w-4 text-emerald-600" />
                                        <div>
                                            <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
                                                Admin Terdeteksi
                                            </p>
                                            <p className="text-xs font-extrabold text-stone-900">
                                                {savedName}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleResetSavedName}
                                        title="Ganti nama admin"
                                        className="flex items-center gap-1 text-[11px] font-bold text-stone-500 hover:text-stone-800"
                                    >
                                        <RotateCcw className="h-3 w-3" />
                                        Ubah
                                    </button>
                                </div>
                            ) : (
                                <div>
                                    <label className="text-[11px] font-extrabold tracking-wider text-stone-500 uppercase">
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
                                        className="mt-1.5 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs font-semibold text-stone-800 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/20"
                                    />
                                </div>
                            )}

                            {/* Kolom 2: PIN Admin */}
                            <div>
                                <label className="text-[11px] font-extrabold tracking-wider text-stone-500 uppercase">
                                    PIN Admin
                                </label>
                                <div className="relative mt-1.5">
                                    <KeyRound className="absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-stone-400" />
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
                                        className="w-full rounded-2xl border border-stone-200 bg-stone-50 py-3 pr-4 pl-11 text-xs font-bold tracking-widest text-stone-800 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/20"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-orange-600 py-3.5 text-xs font-extrabold text-white transition hover:bg-orange-500 active:scale-95"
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