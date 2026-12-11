import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LogOut,
    Camera,
    ShieldCheck,
    Mail,
    Loader2,
    Pencil,
    Check,
    X,
    Palette,
    Sparkles,
    KeyRound,
    Lock,
    Home,
    UserCog,
} from 'lucide-react';
import type { UserProfileData } from '../profile/ProfileView';
import { useAdminProfile } from '../../logics/admin';
import { useGenieModalOrigin } from '../../logics/admin/useGenieModalOrigin';
import AdminAvatarFrameModal from './AdminAvatarFrameModal';
import AdminChangePasswordModal from './AdminChangePasswordModal';

const Cropper = lazy(() => import('react-easy-crop'));

interface AdminProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    userId?: string | null;
    userEmail?: string | null;
    profileData?: UserProfileData | null;
    onProfileUpdate?: (updated: UserProfileData) => void;
    isDark: boolean;
}

export default function AdminProfileModal({
    isOpen,
    onClose,
    userId,
    userEmail,
    profileData,
    onProfileUpdate,
    isDark,
}: AdminProfileModalProps) {
    const [isClosing, setIsClosing] = useState(false);
    const ignoreSubmodalUntilRef = useRef<number>(0);
    const isPickingFileRef = useRef<boolean>(false);

    useEffect(() => {
        if (isOpen) {
            setIsClosing(false);
            isPickingFileRef.current = false;
        }
    }, [isOpen]);

        const requestClose = useCallback(() => {
        if (isClosing) return;
        setIsClosing(true);
        window.setTimeout(() => {
            setIsClosing(false);
            onClose();
        }, 330);
    }, [isClosing, onClose]);

    const genieVars = useGenieModalOrigin(isOpen, 'profile-top-right');

    const {
        effectiveUserEmail,
        effectiveProfile,
        editName,
        setEditName,
        editPin,
        isSavingPin,
        isUploadingPhoto,
        imageError,
        setImageError,
        cropImageSrc,
        crop,
        setCrop,
        zoom,
        setZoom,
        fileInputRef,
        selectedFrame,
        setSelectedFrame,
        activeFrame,
        avatarInitial,
        isAvatarMenuOpen,
        setIsAvatarMenuOpen,
        isFrameModalOpen,
        setIsFrameModalOpen,
        canResetPassword,
        isSendingResetOtp,
        isPasswordModalOpen,
        setIsPasswordModalOpen,
        onCropCompleteCallback,
        handleFileSelect,
        handleCancelCrop,
        handleSaveCroppedPhoto,
        handleNameBlur,
        handlePinChange,
        handlePinBlur,
        handleStartPasswordReset,
        handleLockScreen,
        handleGoHome,
        handleLogout,
    } = useAdminProfile({
        isOpen,
        onClose: requestClose,
        userId,
        userEmail,
        profileData,
        onProfileUpdate,
    });

    useEffect(() => {
        if (isFrameModalOpen || isPasswordModalOpen) {
            ignoreSubmodalUntilRef.current = Date.now() + 600;
        }
    }, [isFrameModalOpen, isPasswordModalOpen]);

    useEffect(() => {
        if (!isOpen) return;

        const forceCloseImmediately = () => {
            isPickingFileRef.current = false;
            setIsAvatarMenuOpen(false);
            setIsFrameModalOpen(false);
            setIsPasswordModalOpen(false);
            if (cropImageSrc) handleCancelCrop();
            setIsClosing(false);
            onClose();
        };

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isUploadingPhoto) {
                if (cropImageSrc) handleCancelCrop();
                else requestClose();
            }
        };

        const onWindowFocus = () => {
            window.setTimeout(() => {
                isPickingFileRef.current = false;
            }, 400);
        };

        const onVisibilityChange = () => {
            if (document.hidden && !isPickingFileRef.current) {
                forceCloseImmediately();
            }
        };

        const isFullScreenGate = (el: HTMLElement) => {
            if (
                el.classList.contains('studio-profile-backdrop') ||
                el.closest('.studio-profile-backdrop') ||
                el.classList.contains('studio-sched-backdrop') ||
                el.classList.contains('studio-pdf-backdrop') ||
                el.classList.contains('studio-genie-backdrop') ||
                el.classList.contains('swal2-container') ||
                el.closest('.swal2-container')
            ) {
                return false;
            }
            const style = window.getComputedStyle(el);
            if (style.position !== 'fixed' || style.pointerEvents === 'none') {
                return false;
            }
            const rect = el.getBoundingClientRect();
            const coversViewport =
                rect.width >= window.innerWidth * 0.9 &&
                rect.height >= window.innerHeight * 0.9;
            const zIndex = Number.parseInt(style.zIndex || '0', 10);
            return coversViewport && (Number.isNaN(zIndex) || zIndex >= 40);
        };

        const observer = new MutationObserver((mutations) => {
            if (
                document.body.dataset.studioLocked === 'true' ||
                document.body.dataset.pinLocked === 'true' ||
                document.documentElement.dataset.studioLocked === 'true'
            ) {
                forceCloseImmediately();
                return;
            }

            if (Date.now() < ignoreSubmodalUntilRef.current) return;

            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (!(node instanceof HTMLElement)) continue;
                    const candidates = [
                        node,
                        ...Array.from(node.querySelectorAll<HTMLElement>('*')),
                    ];
                    if (candidates.some(isFullScreenGate)) {
                        forceCloseImmediately();
                        return;
                    }
                }
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['data-studio-locked', 'data-pin-locked'],
        });

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('focus', onWindowFocus);
        window.addEventListener('camhub:pin-lock', forceCloseImmediately);
        window.addEventListener('studio:pin-lock', forceCloseImmediately);
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            observer.disconnect();
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('focus', onWindowFocus);
            window.removeEventListener('camhub:pin-lock', forceCloseImmediately);
            window.removeEventListener('studio:pin-lock', forceCloseImmediately);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [
        isOpen,
        isUploadingPhoto,
        cropImageSrc,
        handleCancelCrop,
        requestClose,
        onClose,
        setIsAvatarMenuOpen,
        setIsFrameModalOpen,
        setIsPasswordModalOpen,
    ]);

    if (!isOpen || typeof document === 'undefined') return null;

    const modalNode = (
        <div
            className={`studio-profile-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 ${
                isClosing ? 'is-closing' : ''
            }`}
            onClick={(e) => {
                if (e.target === e.currentTarget && !isUploadingPhoto) {
                    if (cropImageSrc) handleCancelCrop();
                    else requestClose();
                }
            }}
        >
            {cropImageSrc ? (
                <div className="relative w-full max-w-sm overflow-hidden rounded-[2rem] border border-stone-800 bg-[#1c1917]">
                    <div className="flex items-center justify-between border-b border-stone-800 px-6 py-4">
                        <span className="font-['Outfit',sans-serif] text-base font-bold text-white">
                            Sesuaikan <span className="text-orange-500">Foto</span>
                        </span>
                        <button
                            type="button"
                            onClick={handleCancelCrop}
                            disabled={isUploadingPhoto}
                            className="rounded-full p-1 text-stone-400 transition hover:bg-stone-800 hover:text-white disabled:opacity-50"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="relative h-[300px] w-full bg-black">
                        <Suspense
                            fallback={
                                <div className="flex h-full w-full items-center justify-center">
                                    <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
                                </div>
                            }
                        >
                            <Cropper
                                image={cropImageSrc}
                                crop={crop}
                                zoom={zoom}
                                aspect={1}
                                cropShape="round"
                                showGrid={false}
                                onCropChange={setCrop}
                                onZoomChange={setZoom}
                                onCropComplete={onCropCompleteCallback}
                            />
                        </Suspense>
                    </div>

                    <div className="p-6">
                        <div className="mb-6 flex items-center gap-4">
                            <span className="text-xs font-bold text-stone-400">Zoom</span>
                            <input
                                type="range"
                                value={zoom}
                                min={1}
                                max={3}
                                step={0.05}
                                aria-label="Zoom foto"
                                onChange={(e) => setZoom(Number(e.target.value))}
                                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-stone-700 accent-orange-500 outline-none"
                            />
                        </div>

                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={handleCancelCrop}
                                disabled={isUploadingPhoto}
                                className="flex-1 rounded-full border border-stone-700 py-3 text-xs font-bold text-stone-300 transition hover:bg-stone-800 disabled:opacity-50"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveCroppedPhoto}
                                disabled={isUploadingPhoto}
                                className="flex flex-[2] items-center justify-center gap-2 rounded-full bg-orange-600 py-3 text-xs font-extrabold text-white transition hover:bg-orange-500 active:scale-95 disabled:opacity-50"
                            >
                                {isUploadingPhoto ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" /> Menyimpan...
                                    </>
                                ) : (
                                    <>
                                        <Check className="h-4 w-4" /> Terapkan Foto
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div
                    style={genieVars}
                    className={`studio-profile-modal relative flex max-h-[88vh] w-full max-w-[400px] flex-col overflow-hidden rounded-[2rem] border transition-colors ${
                        isClosing ? 'is-closing' : ''
                    } ${
                        isDark
                            ? 'border-white/12 bg-[#161312] text-neutral-100'
                            : 'border-stone-300/90 bg-[#f8f7f5] text-[#1c1917]'
                    }`}
                >
                    <div
                        className={`studio-profile-inner flex min-h-0 flex-1 flex-col ${
                            isClosing ? 'is-closing' : ''
                        }`}
                    >
                        <input
                            type="file"
                            id="admin-avatar-file-input"
                            ref={fileInputRef}
                            onChange={handleFileSelect}
                            accept="image/*,.png,.jpg,.jpeg,.webp,.avif,.heic,.heif,.gif,.bmp"
                            className="hidden"
                        />

                        {/* HEADER */}
                        <div
                            className={`flex shrink-0 items-center justify-between border-b px-6 py-4 ${
                                isDark
                                    ? 'border-white/10 bg-[#12100f]'
                                    : 'border-stone-200/80 bg-[#f2f0ed]'
                            }`}
                        >
                            <span className="font-['Outfit',sans-serif] text-base font-bold">
                                Profil <span className="text-orange-500">Admin</span>
                            </span>
                            <button
                                type="button"
                                onClick={requestClose}
                                className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                                    isDark
                                        ? 'bg-white/10 text-neutral-400 hover:bg-white/15 hover:text-white'
                                        : 'bg-stone-200/70 text-stone-600 hover:bg-stone-200'
                                }`}
                            >
                                ✕
                            </button>
                        </div>

                        {/* BODY */}
                        <div className="custom-scrollbar flex-1 overflow-y-auto p-6">
                            <div className="mb-6 flex flex-col items-center">
                                <div className="relative mb-3">
                                    <div
                                        onClick={() => setIsAvatarMenuOpen((prev) => !prev)}
                                        className="relative flex h-[104px] w-[104px] cursor-pointer items-center justify-center overflow-hidden rounded-full p-[4px] shadow-md"
                                    >
                                        <motion.div
                                            animate={activeFrame.isAnimated ? { rotate: 360 } : { rotate: 0 }}
                                            transition={
                                                activeFrame.isAnimated
                                                    ? { duration: 5, repeat: Infinity, ease: 'linear' }
                                                    : { duration: 0.2 }
                                            }
                                            style={{ background: activeFrame.background }}
                                            className="absolute inset-0 rounded-full"
                                        />
                                        <div
                                            className={`relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-orange-100 text-3xl font-black uppercase text-orange-700 ring-2 ${isDark ? 'ring-neutral-900' : 'ring-white'
                                                }`}
                                        >
                                            {effectiveProfile?.foto_url && !imageError ? (
                                                <img
                                                    src={effectiveProfile.foto_url}
                                                    alt="Avatar Admin"
                                                    className="h-full w-full object-cover"
                                                    onError={() => setImageError(true)}
                                                />
                                            ) : (
                                                avatarInitial
                                            )}
                                        </div>
                                    </div>

                                    <AnimatePresence>
                                        {isAvatarMenuOpen && (
                                            <>
                                                <motion.button
                                                    type="button"
                                                    title="Ganti Foto Profil"
                                                    initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                                                    animate={{ x: 34, y: -38, scale: 1, opacity: 1 }}
                                                    exit={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                                                    transition={{
                                                        type: 'spring',
                                                        stiffness: 420,
                                                        damping: 24,
                                                    }}
                                                        onClick={() => {
                                                        isPickingFileRef.current = true;
                                                        setIsAvatarMenuOpen(false);
                                                        fileInputRef.current?.click();
                                                    }}
                                                    className="absolute bottom-0.5 right-0.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-white text-orange-600 shadow-lg ring-1 ring-orange-200 transition-colors hover:bg-orange-50 active:scale-90"
                                                >
                                                    <Camera className="h-4 w-4" />
                                                </motion.button>

                                                <motion.button
                                                    type="button"
                                                    title="Ganti Bingkai Profil"
                                                    initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                                                    animate={{ x: -44, y: 20, scale: 1, opacity: 1 }}
                                                    exit={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                                                    transition={{
                                                        type: 'spring',
                                                        stiffness: 420,
                                                        damping: 24,
                                                        delay: 0.04,
                                                    }}
                                                    onClick={() => {
                                                        setIsAvatarMenuOpen(false);
                                                        setIsFrameModalOpen(true);
                                                    }}
                                                    className="absolute bottom-0.5 right-0.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-white text-stone-800 shadow-lg ring-1 ring-stone-200 transition-colors hover:bg-stone-100 active:scale-90"
                                                >
                                                    <Palette className="h-4 w-4" />
                                                </motion.button>
                                            </>
                                        )}
                                    </AnimatePresence>

                                    <motion.button
                                        type="button"
                                        title={isAvatarMenuOpen ? 'Tutup Menu' : 'Sesuaikan Foto & Bingkai'}
                                        animate={{ rotate: isAvatarMenuOpen ? 90 : 0 }}
                                        transition={{ duration: 0.2 }}
                                        onClick={() => setIsAvatarMenuOpen((prev) => !prev)}
                                        className={`absolute bottom-0.5 right-0.5 z-30 flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-md transition-colors active:scale-95 ${isDark ? 'border-neutral-900' : 'border-white'
                                            } ${isAvatarMenuOpen
                                                ? 'bg-stone-900 text-white'
                                                : 'bg-orange-600 text-white hover:bg-orange-500'
                                            }`}
                                    >
                                        {isAvatarMenuOpen ? (
                                            <X className="h-4 w-4" />
                                        ) : (
                                            <Sparkles className="h-4 w-4" />
                                        )}
                                    </motion.button>
                                </div>

                                {/* INPUT NAMA ADMIN */}
                                <div className="group relative mt-1 w-full max-w-[260px]">
                                    <input
                                        type="text"
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        onBlur={handleNameBlur}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                        }}
                                        placeholder="Masukkan nama..."
                                        className={`w-full rounded-xl border px-7 py-1.5 text-center font-['Outfit',sans-serif] text-base font-bold outline-none transition focus:border-orange-500 focus:ring-1 focus:ring-orange-500/20 ${isDark
                                                ? 'border-white/10 bg-white/5 text-white focus:bg-neutral-800'
                                                : 'border-stone-200/70 bg-stone-50/60 text-[#1c1917] focus:bg-white'
                                            }`}
                                    />
                                    <Pencil className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400 transition-colors group-focus-within:text-orange-500" />
                                </div>

                                <span
                                    className={`mt-2 flex items-center gap-1 text-xs font-medium ${isDark ? 'text-neutral-400' : 'text-stone-500'
                                        }`}
                                >
                                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Admin Studio
                                </span>
                            </div>

                            {/* DETAIL INFO ADMIN (EMAIL + AKSES & PIN LAYAR EDITABLE) */}
                            <div className="space-y-3">
                                <div>
                                    <label
                                        className={`ml-1 text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-stone-400'
                                            }`}
                                    >
                                        Email
                                    </label>
                                    <div
                                        className={`mt-1 flex cursor-not-allowed items-center gap-3 rounded-xl border px-4 py-2.5 ${isDark
                                                ? 'border-white/10 bg-white/5 text-neutral-300'
                                                : 'border-stone-200/80 bg-stone-50 text-stone-600'
                                            }`}
                                    >
                                        <Mail className="h-4 w-4 shrink-0 text-neutral-400" />
                                        <span className="truncate text-sm font-medium">
                                            {effectiveUserEmail}
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label
                                            className={`ml-1 text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-stone-400'
                                                }`}
                                        >
                                            Akses
                                        </label>
                                        <div
                                            className={`mt-1 flex cursor-not-allowed items-center gap-2 rounded-xl border px-3 py-2.5 ${isDark
                                                    ? 'border-white/10 bg-white/5 text-neutral-300'
                                                    : 'border-stone-200/80 bg-stone-50 text-stone-600'
                                                }`}
                                        >
                                            <UserCog className="h-4 w-4 shrink-0 text-orange-500" />
                                            <span className="truncate text-sm font-medium">Admin Lab</span>
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="admin-pin-input"
                                            className={`ml-1 text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-stone-400'
                                                }`}
                                        >
                                            PIN Layar
                                        </label>
                                        <div
                                            className={`group relative mt-1 flex items-center gap-2 rounded-xl border px-3 py-2.5 transition focus-within:border-orange-500 focus-within:ring-1 focus-within:ring-orange-500/20 ${isDark
                                                    ? 'border-white/10 bg-white/5 text-neutral-100 focus-within:bg-neutral-800'
                                                    : 'border-stone-200/80 bg-stone-50 text-[#1c1917] focus-within:bg-white'
                                                }`}
                                        >
                                            <Lock className="h-4 w-4 shrink-0 text-emerald-500 transition-colors group-focus-within:text-orange-500" />
                                            <input
                                                id="admin-pin-input"
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={6}
                                                value={editPin}
                                                disabled={isSavingPin}
                                                onChange={(e) => handlePinChange(e.target.value)}
                                                onBlur={handlePinBlur}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                                }}
                                                placeholder="••••"
                                                className="w-full min-w-0 bg-transparent font-['Outfit',sans-serif] text-sm font-bold tracking-widest outline-none disabled:opacity-60"
                                            />
                                            {isSavingPin ? (
                                                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-orange-500" />
                                            ) : (
                                                <Pencil className="pointer-events-none h-3.5 w-3.5 shrink-0 text-neutral-400 transition-colors group-focus-within:text-orange-500" />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* FOOTER AKSI ADMIN */}
                        <div
                            className={`shrink-0 space-y-2.5 border-t p-6 ${isDark ? 'border-white/10' : 'border-stone-100'
                                }`}
                        >
                            <div className="grid grid-cols-2 gap-2.5">
                                <button
                                    type="button"
                                    onClick={handleLockScreen}
                                    className={`flex items-center justify-center gap-1.5 rounded-full border py-2.5 text-xs font-bold transition active:scale-95 ${isDark
                                            ? 'border-white/10 bg-white/5 text-neutral-200 hover:bg-white/10'
                                            : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                                        }`}
                                >
                                    <Lock className="h-3.5 w-3.5 text-amber-500" /> Kunci Layar
                                </button>
                                <button
                                    type="button"
                                    onClick={handleGoHome}
                                    className={`flex items-center justify-center gap-1.5 rounded-full border py-2.5 text-xs font-bold transition active:scale-95 ${isDark
                                            ? 'border-white/10 bg-white/5 text-neutral-200 hover:bg-white/10'
                                            : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                                        }`}
                                >
                                    <Home className="h-3.5 w-3.5 text-sky-500" /> Ke Beranda
                                </button>
                            </div>

                            {canResetPassword && (
                                <button
                                    type="button"
                                    onClick={handleStartPasswordReset}
                                    disabled={isSendingResetOtp}
                                    className={`flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold transition active:scale-95 disabled:opacity-60 ${isDark
                                            ? 'bg-orange-500/15 text-orange-400 hover:bg-orange-500/25'
                                            : 'bg-orange-50 text-orange-600 hover:bg-orange-100'
                                        }`}
                                >
                                    {isSendingResetOtp ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" /> Mengirim Kode OTP...
                                        </>
                                    ) : (
                                        <>
                                            <KeyRound className="h-4 w-4" /> Reset Kata Sandi
                                        </>
                                    )}
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleLogout}
                                className={`flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold transition active:scale-95 ${isDark
                                        ? 'bg-rose-500/15 text-rose-400 hover:bg-rose-500/25'
                                        : 'bg-red-50 text-red-600 hover:bg-red-100'
                                    }`}
                            >
                                <LogOut className="h-4 w-4" /> Keluar Akun
                            </button>
                        </div>
                    </div>
                </div>
            )}

                <AdminAvatarFrameModal
                    isOpen={isFrameModalOpen}
                    onClose={() => setIsFrameModalOpen(false)}
                    currentFrame={selectedFrame}
                    onSaved={(newFrame) => setSelectedFrame(newFrame)}
                    avatarUrl={effectiveProfile?.foto_url}
                    avatarInitial={avatarInitial}
                    imageError={imageError}
                    isDark={isDark}
                />

                <AdminChangePasswordModal
                    isOpen={isPasswordModalOpen}
                    onClose={() => setIsPasswordModalOpen(false)}
                    email={effectiveUserEmail || ''}
                    isDark={isDark}
                />
            </div>
        );

        return createPortal(modalNode, document.body);
    }
