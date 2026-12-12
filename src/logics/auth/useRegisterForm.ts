import { useState, type ChangeEvent, type FormEvent } from 'react';
import OneSignal from 'react-onesignal';
import { supabase } from '../../lib/supabase';
import { CustomSwal } from '../../lib/CustomSwal';
import { getAuthErrorMessage } from './auth.config';

interface UseRegisterFormParams {
  onClose: () => void;
}

export function useRegisterForm({ onClose }: UseRegisterFormParams) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    const cleanEmail = formData.email.trim().toLowerCase();

    try {
      const { data: providerStatus } = await supabase.rpc(
        'check_auth_provider',
        { p_email: cleanEmail }
      );

      if (providerStatus === 'google') {
        setErrorMsg(
          'Email ini sudah terdaftar melalui Google. Silakan masuk lewat tombol Google.'
        );
        setLoading(false);
        return;
      }

      if (providerStatus === 'email') {
        setErrorMsg('Email ini sudah terdaftar. Silakan langsung masuk.');
        setLoading(false);
        return;
      }

      const { error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password: formData.password,
      });

      if (authError) throw authError;

      try {
        await OneSignal.Notifications.requestPermission();
      } catch (err) {
        console.error('Gagal memuat pop-up OneSignal:', err);
      }

      setLoading(false);
      onClose();

      CustomSwal.fire({
        icon: 'success',
        title: 'Pendaftaran Berhasil!',
        text: 'Akun CamHub kamu sudah aktif dan siap digunakan.',
        timer: 2500,
        showConfirmButton: false,
      });
    } catch (err) {
      setErrorMsg(getAuthErrorMessage(err, 'Terjadi kesalahan saat mendaftar.'));
      setLoading(false);
    }
  };

  return {
    formData,
    showPassword,
    setShowPassword,
    loading,
    errorMsg,
    handleChange,
    handleRegister,
  };
}
