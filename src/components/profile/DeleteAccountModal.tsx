import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import { useDeleteAccount } from '../../logics/navbar/useDeleteAccount';

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string | null;
  userEmail?: string | null;
  fotoPublicId?: string | null;
  onDeleted?: () => void;
  isDark?: boolean;
}

export default function DeleteAccountModal({
  isOpen,
  onClose,
  userId,
  userEmail,
  fotoPublicId,
  onDeleted,
  isDark = true,
}: DeleteAccountModalProps) {
  const [confirmText, setConfirmText] = useState('');

  const { isDeleting, errorMessage, clearError, deleteAccount } =
    useDeleteAccount({
      userId,
      fotoPublicId,
      onSuccess: () => {
        onClose();
        onDeleted?.();
      },
    });

  useEffect(() => {
    if (isOpen) {
      setConfirmText('');
      clearError();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const isConfirmed = confirmText.trim().toUpperCase() === 'HAPUS';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmed || isDeleting) return;
    await deleteAccount();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) {
              onClose();
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`relative w-full max-w-[380px] overflow-hidden rounded-[2rem] shadow-2xl ${
              isDark
                ? 'border border-rose-500/25 bg-[#12100f] text-stone-100'
                : 'border border-stone-200 bg-white text-[#1c1917]'
            }`}
          >
            {/* Header */}
            <div
              className={`flex items-center justify-between border-b px-6 py-4 ${
                isDark
                  ? 'border-white/10 bg-[#181513]'
                  : 'border-stone-100 bg-[#fafaf9]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full ${
                    isDark
                      ? 'bg-rose-500/15 text-rose-400'
                      : 'bg-rose-100 text-rose-600'
                  }`}
                >
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <span className="font-['Outfit',sans-serif] text-base font-bold">
                  Hapus{' '}
                  <span className={isDark ? 'text-rose-400' : 'text-rose-600'}>
                    Akun
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={isDeleting}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition disabled:opacity-50 ${
                  isDark
                    ? 'bg-white/10 text-stone-300 hover:bg-white/15 hover:text-white'
                    : 'bg-stone-200/60 text-stone-500 hover:bg-stone-200'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSubmit} className="p-6">
              <div
                className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                  isDark
                    ? 'border-rose-500/20 bg-rose-500/10 text-rose-200/90'
                    : 'border-rose-200/80 bg-rose-50/80 text-rose-700'
                }`}
              >
                Tindakan ini bersifat <strong>permanen</strong>. Data profil
                {userEmail ? ` (${userEmail})` : ''}, foto avatar, dan akses
                peminjaman kamu akan dihapus dan tidak bisa dipulihkan.
              </div>

              <div className="mt-4">
                <label
                  htmlFor="confirm-delete-input"
                  className={`block text-xs font-medium ${
                    isDark ? 'text-stone-300' : 'text-stone-600'
                  }`}
                >
                  Ketik{' '}
                  <span
                    className={`font-extrabold ${
                      isDark ? 'text-rose-400' : 'text-rose-600'
                    }`}
                  >
                    HAPUS
                  </span>{' '}
                  untuk mengonfirmasi:
                </label>
                <input
                  id="confirm-delete-input"
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  disabled={isDeleting}
                  placeholder="HAPUS"
                  autoComplete="off"
                  className={`mt-2 w-full rounded-xl border px-4 py-2.5 text-center text-sm font-bold tracking-widest uppercase outline-none transition disabled:opacity-60 ${
                    isDark
                      ? 'border-white/12 bg-white/[0.05] text-stone-100 placeholder:text-stone-600 focus:border-rose-500 focus:bg-[#1a1614]'
                      : 'border-stone-200 bg-stone-50 text-[#1c1917] placeholder:text-stone-400 focus:border-rose-500 focus:bg-white'
                  }`}
                />
              </div>

              {errorMessage && (
                <p
                  className={`mt-3 rounded-xl border px-3 py-2 text-xs font-medium ${
                    isDark
                      ? 'border-amber-500/25 bg-amber-500/10 text-amber-300'
                      : 'border-amber-200 bg-amber-50 text-amber-700'
                  }`}
                >
                  {errorMessage}
                </p>
              )}

              <div className="mt-6 flex gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isDeleting}
                  className={`flex-1 rounded-full py-2.5 text-xs font-bold transition disabled:opacity-50 ${
                    isDark
                      ? 'border border-white/12 bg-white/[0.06] text-stone-300 hover:bg-white/10'
                      : 'border border-stone-200 bg-stone-100 text-stone-600 hover:bg-stone-200/80'
                  }`}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!isConfirmed || isDeleting}
                  className="flex flex-[1.4] items-center justify-center gap-1.5 rounded-full bg-rose-600 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-600/25 transition hover:bg-rose-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />{' '}
                      Menghapus...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-3.5 w-3.5" /> Hapus Permanen
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
