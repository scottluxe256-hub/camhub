import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { CustomSwal, Toast } from '../../lib/CustomSwal';

interface UseDeleteAccountOptions {
  userId: string | null;
  userEmail?: string | null;
  fotoPublicId?: string | null;
  isDark?: boolean;
  onBeforeOpen?: () => void;
  onSuccess?: () => void;
}

export function useDeleteAccount({
  userId,
  userEmail,
  fotoPublicId,
  isDark = true,
  onBeforeOpen,
  onSuccess,
}: UseDeleteAccountOptions) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAccount = () => {
    if (!userId || isDeleting) return;

    // Tutup modal profil terlebih dahulu (sama seperti alur Keluar Akun)
    onBeforeOpen?.();

    CustomSwal.fire({
      title: 'Hapus Akun Permanen?',
      html: `
        <p class="leading-relaxed">
          Data profil${userEmail ? ` (<strong class="${isDark ? 'text-stone-200' : 'text-stone-800'}">${userEmail}</strong>)` : ''}, foto avatar, dan akses peminjaman kamu akan dihapus permanen dan tidak dapat dipulihkan.
        </p>
        <p class="mt-3 text-xs font-semibold ${isDark ? 'text-stone-300' : 'text-stone-600'}">
          Ketik <span class="font-extrabold ${isDark ? 'text-rose-400' : 'text-rose-600'}">HAPUS</span> di bawah untuk mengonfirmasi:
        </p>
      `,
      icon: 'warning',
      input: 'text',
      inputPlaceholder: 'HAPUS',
      inputAttributes: {
        autocapitalize: 'off',
        autocorrect: 'off',
        autocomplete: 'off',
      },
      showCancelButton: true,
      reverseButtons: true,
      confirmButtonText: 'Ya, Hapus Akun',
      cancelButtonText: 'Batal',
      showLoaderOnConfirm: true,
      allowOutsideClick: () => !CustomSwal.isLoading(),
      customClass: {
        popup: isDark
          ? 'rounded-[2rem] bg-[#12100f] shadow-2xl border border-rose-500/25 p-2 sm:p-4 font-["Outfit",sans-serif]'
          : 'rounded-[2rem] bg-white shadow-2xl border border-stone-100 p-2 sm:p-4 font-["Outfit",sans-serif]',
        title: isDark
          ? 'text-xl font-black text-stone-100 pt-4'
          : 'text-xl font-black text-[#1c1917] pt-4',
        htmlContainer: isDark
          ? 'text-sm font-medium text-stone-400'
          : 'text-sm font-medium text-stone-500',
        input: isDark
          ? 'mx-auto mt-3 w-full max-w-[240px] rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-center text-sm font-bold tracking-widest uppercase text-stone-100 placeholder:text-stone-600 focus:border-rose-500 focus:outline-none'
          : 'mx-auto mt-3 w-full max-w-[240px] rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-center text-sm font-bold tracking-widest uppercase text-[#1c1917] placeholder:text-stone-400 focus:border-rose-500 focus:bg-white focus:outline-none',
        validationMessage: isDark
          ? 'mt-3 rounded-xl border border-amber-500/25 bg-amber-500/10 text-xs font-semibold text-amber-300'
          : 'mt-3 rounded-xl border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-700',
        actions: 'mt-6 gap-3 w-full flex-col sm:flex-row px-4 pb-4',
        confirmButton:
          'flex-1 w-full rounded-full bg-rose-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-rose-600/30 transition hover:bg-rose-500 active:scale-95 m-0',
        cancelButton: isDark
          ? 'flex-1 w-full rounded-full border border-white/12 bg-white/[0.06] px-6 py-3.5 text-sm font-bold text-stone-300 transition hover:bg-white/10 active:scale-95 m-0'
          : 'flex-1 w-full rounded-full border border-stone-200 bg-stone-50 px-6 py-3.5 text-sm font-bold text-stone-600 transition hover:bg-stone-100 active:scale-95 m-0',
      },
      preConfirm: async (inputValue) => {
        if ((inputValue || '').trim().toUpperCase() !== 'HAPUS') {
          CustomSwal.showValidationMessage('Ketik HAPUS untuk mengonfirmasi.');
          return false;
        }

        setIsDeleting(true);
        try {
          // 1. Cek apakah masih ada peminjaman aktif / menunggu ACC
          const { data: activeLoans } = await supabase
            .from('peminjaman')
            .select('id')
            .eq('user_id', userId)
            .in('status', ['Pending', 'Approved', 'Dipinjam', 'Terlambat'])
            .limit(1);

          if (activeLoans && activeLoans.length > 0) {
            CustomSwal.showValidationMessage(
              'Akun tidak dapat dihapus karena masih memiliki peminjaman aktif atau menunggu konfirmasi admin.'
            );
            return false;
          }

          // 2. Hapus foto profil di Cloudinary jika ada
          if (fotoPublicId) {
            try {
              await fetch('/api/delete-image', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ public_id: fotoPublicId }),
              });
            } catch {
              // Abaikan jika endpoint tidak aktif di localhost
            }
          }

          // 3. Hapus akun lewat RPC Supabase (auth.users + cascade profiles)
          const { error: rpcError } = await supabase.rpc('delete_user_account');

          if (rpcError) {
            const { error: profileError } = await supabase
              .from('profiles')
              .delete()
              .eq('id', userId);

            if (profileError) {
              throw new Error(
                rpcError.message || profileError.message || 'Gagal menghapus akun.'
              );
            }
          }

          // 4. Keluarkan sesi lokal
          await supabase.auth.signOut();
          return true;
        } catch (err: unknown) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Terjadi kesalahan saat menghapus akun.';
          CustomSwal.showValidationMessage(msg);
          return false;
        } finally {
          setIsDeleting(false);
        }
      },
    }).then((result) => {
      if (result.isConfirmed) {
        Toast.fire({
          icon: 'success',
          title: 'Akun berhasil dihapus permanen',
        });
        onSuccess?.();
      }
    });
  };

  return {
    isDeleting,
    handleDeleteAccount,
  };
}
