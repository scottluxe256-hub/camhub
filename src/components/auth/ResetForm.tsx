import type { SupabaseClient } from '@supabase/supabase-js';
import { Lock, Loader2, Check } from 'lucide-react';
import type { AuthView } from '../../logics/auth/auth.config';
import { useResetForm } from '../../logics/auth/useResetForm';

interface ResetFormProps {
  email: string;
  recoveryClient: SupabaseClient | null;
  onSwitchView: (view: AuthView) => void;
  onSuccess: () => void;
  isDark?: boolean;
}

export default function ResetForm({
  email,
  recoveryClient,
  onSwitchView,
  onSuccess,
  isDark = true,
}: ResetFormProps) {
  const {
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    setShowPassword,
    isSaving,
    handleSavePassword,
  } = useResetForm({ email, recoveryClient, onSwitchView, onSuccess });

  return (
    <>
      <div
        className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border p-2.5 ${
          isDark
            ? 'border-orange-500/30 bg-orange-500/12'
            : 'border-orange-500/20 bg-orange-500/10'
        }`}
      >
        <img src="/logo.webp" alt="Logo" className="h-full w-full object-contain" />
      </div>
      <h3
        className={`text-center font-['Playfair_Display',serif] text-2xl font-bold sm:text-3xl ${
          isDark ? 'text-stone-100' : 'text-[#1c1917]'
        }`}
      >
        Sandi Baru
      </h3>
      <p
        className={`mb-6 mt-1 text-center text-xs ${
          isDark ? 'text-stone-400' : 'text-stone-500'
        }`}
      >
        Silakan buat kata sandi baru untuk akun Anda.
      </p>

      <form className="space-y-4" onSubmit={handleSavePassword}>
        <div>
          <label
            className={`text-[11px] font-bold tracking-wider uppercase ${
              isDark ? 'text-stone-400' : 'text-stone-500'
            }`}
          >
            Kata Sandi Baru
          </label>
          <div className="relative mt-1.5">
            <Lock className="absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isSaving}
              placeholder="Minimal 6 karakter"
              className={`w-full rounded-2xl border py-3 pr-4 pl-11 text-xs outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 disabled:opacity-60 ${
                isDark
                  ? 'border-white/15 bg-[#141110] text-stone-100 placeholder-stone-500 focus:bg-[#181413]'
                  : 'border-stone-200 bg-stone-50/60 text-stone-800 placeholder-stone-400 focus:bg-white'
              }`}
            />
          </div>
        </div>
        <div>
          <label
            className={`text-[11px] font-bold tracking-wider uppercase ${
              isDark ? 'text-stone-400' : 'text-stone-500'
            }`}
          >
            Ulangi Sandi Baru
          </label>
          <div className="relative mt-1.5">
            <Lock className="absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isSaving}
              placeholder="Ketik ulang sandi"
              className={`w-full rounded-2xl border py-3 pr-4 pl-11 text-xs outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 disabled:opacity-60 ${
                isDark
                  ? 'border-white/15 bg-[#141110] text-stone-100 placeholder-stone-500 focus:bg-[#181413]'
                  : 'border-stone-200 bg-stone-50/60 text-stone-800 placeholder-stone-400 focus:bg-white'
              }`}
            />
          </div>
        </div>

        <div className="mt-2 mb-4 flex items-center gap-2">
          <input
            type="checkbox"
            id="show-pwd"
            checked={showPassword}
            onChange={() => setShowPassword(!showPassword)}
            className={`rounded text-orange-600 focus:ring-orange-500 ${
              isDark ? 'border-white/20 bg-[#141110]' : 'border-stone-300'
            }`}
          />
          <label
            htmlFor="show-pwd"
            className={`text-xs ${isDark ? 'text-stone-400' : 'text-stone-600'}`}
          >
            Tampilkan sandi
          </label>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className={`flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-bold text-white shadow-lg transition active:scale-[0.98] disabled:opacity-60 ${
            isDark
              ? 'bg-[#f26500] shadow-[#f26500]/25 hover:bg-[#ff7714]'
              : 'bg-orange-600 shadow-orange-600/20 hover:bg-orange-500'
          }`}
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Menyimpan & Masuk...
            </>
          ) : (
            <>
              <Check className="h-4 w-4" /> Simpan Sandi & Masuk
            </>
          )}
        </button>
      </form>
    </>
  );
}
