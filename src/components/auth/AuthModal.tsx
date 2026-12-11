import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { SupabaseClient } from '@supabase/supabase-js';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import OtpForm from './OtpForm';
import ResetForm from './ResetForm';
import {
  AUTH_MODAL_CONTENT,
  type AuthView,
} from '../../logics/auth/auth.config';

export type { AuthView };

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultView?: AuthView;
  isDark?: boolean;
}

export default function AuthModal({
  isOpen,
  onClose,
  defaultView = 'login',
  isDark = true,
}: AuthModalProps) {
  const [view, setView] = useState<AuthView>(defaultView);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryClient, setRecoveryClient] = useState<SupabaseClient | null>(
    null
  );

  useEffect(() => {
    if (isOpen) {
      setView(defaultView);
      if (defaultView !== 'otp' && defaultView !== 'reset') {
        setRecoveryEmail('');
        setRecoveryClient(null);
      }
    } else {
      setRecoveryEmail('');
      setRecoveryClient(null);
    }
  }, [isOpen, defaultView]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-colors ${
        isDark ? 'bg-black/75' : 'bg-black/40'
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className={`relative flex h-auto max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2.5rem] border transition-colors md:h-[650px] md:flex-row ${
          isDark
            ? 'border-white/15 bg-[#0c0a09] text-stone-100 shadow-2xl shadow-black/80 ring-1 ring-inset ring-white/[0.08]'
            : 'border-stone-200/80 bg-white text-[#1c1917] shadow-2xl'
        }`}
      >
        {/* Tombol Tutup (X) */}
        <button
          type="button"
          onClick={onClose}
          className={`absolute top-5 right-5 z-30 flex h-9 w-9 items-center justify-center rounded-full border transition ${
            isDark
              ? 'border-white/15 bg-[#141110]/85 text-stone-300 hover:bg-white/15 hover:text-white'
              : 'border-stone-200/70 bg-white/85 text-stone-500 hover:bg-stone-200 hover:text-stone-800'
          }`}
        >
          ✕
        </button>

        {/* ================= SISI GAMBAR ================= */}
        <div
          className={`relative z-20 flex h-48 shrink-0 flex-col justify-center overflow-hidden rounded-[2.5rem] p-6 text-center text-white transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform sm:h-56 md:h-full md:w-1/2 ${
            isDark
              ? 'shadow-[0_0_40px_rgba(0,0,0,0.55)]'
              : 'shadow-[0_0_40px_rgba(0,0,0,0.12)]'
          } ${view === 'register' ? 'md:translate-x-full' : 'md:translate-x-0'}`}
        >
          <img
            src="/sessions2.avif"
            alt="Multimedia Studio"
            className={`absolute inset-0 h-full w-full object-cover object-[72%_center] md:object-[78%_center] ${
              isDark ? 'opacity-80' : 'opacity-100'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/50 to-black/75" />

          <motion.div
            key={view}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="relative z-10 mx-auto flex max-w-[260px] flex-col items-center justify-center drop-shadow-sm"
          >
            <h2 className="font-['Playfair_Display',serif] text-xl font-bold leading-tight text-white md:text-2xl">
              {AUTH_MODAL_CONTENT[view].title}
            </h2>
            <p className="mt-2 text-[11px] leading-relaxed text-stone-200 md:text-xs">
              {AUTH_MODAL_CONTENT[view].desc}
            </p>
          </motion.div>
        </div>

        {/* ================= SISI FORMULIR ================= */}
        <div
          className={`relative z-10 flex flex-1 flex-col overflow-y-auto transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform md:w-1/2 [&::-webkit-scrollbar]:hidden [scrollbar-width:none] ${
            isDark ? 'bg-[#0c0a09]' : 'bg-white'
          } ${view === 'register' ? 'md:-translate-x-full' : 'md:translate-x-0'}`}
        >
          <div className="m-auto flex w-full flex-col px-8 py-10 sm:px-12">
            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0, x: view === 'register' ? -15 : 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: view === 'register' ? 15 : -15 }}
                transition={{ duration: 0.3 }}
                className="flex w-full flex-col"
              >
                {view === 'login' && (
                  <LoginForm
                    isDark={isDark}
                    onSwitchView={setView}
                    onClose={onClose}
                    onGoToOtp={(email) => {
                      setRecoveryEmail(email);
                      setRecoveryClient(null);
                      setView('otp');
                    }}
                  />
                )}
                {view === 'register' && (
                  <RegisterForm
                    isDark={isDark}
                    onSwitchView={setView}
                    onClose={onClose}
                  />
                )}
                {view === 'otp' && (
                  <OtpForm
                    isDark={isDark}
                    email={recoveryEmail}
                    onSwitchView={setView}
                    onVerified={(client) => {
                      setRecoveryClient(client);
                      setView('reset');
                    }}
                  />
                )}
                {view === 'reset' && (
                  <ResetForm
                    isDark={isDark}
                    email={recoveryEmail}
                    recoveryClient={recoveryClient}
                    onSwitchView={setView}
                    onSuccess={onClose}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
