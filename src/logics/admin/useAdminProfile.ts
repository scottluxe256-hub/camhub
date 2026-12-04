import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { CustomSwal, Toast } from '../../lib/CustomSwal';
import { uploadToCloudinary } from '../../utils/cloudinary';
import {
    DEFAULT_AVATAR_FRAME,
    getAvatarFrame,
    type AvatarFrameId,
} from '../../utils/avatarFrames';
import type { UserProfileData } from '../../components/profile/ProfileView';
import { useAuth } from '../../context/AuthContext';

export interface CroppedArea {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface UseAdminProfileOptions {
    isOpen: boolean;
    onClose: () => void;
    userId?: string | null;
    userEmail?: string | null;
    profileData?: UserProfileData | null;
    onProfileUpdate?: (updated: UserProfileData) => void;
}

const PIN_COLUMNS = ['pin_admin', 'admin_pin', 'pin'] as const;

function extractCurrentPin(
    profile: Record<string, unknown> | null,
    userMeta?: Record<string, unknown>
): string {
    if (profile) {
        for (const col of PIN_COLUMNS) {
            const val = profile[col];
            if (typeof val === 'string' && val.trim()) return val.trim();
            if (typeof val === 'number') return String(val);
        }
    }
    const metaPin = userMeta?.admin_pin ?? userMeta?.pin_admin ?? userMeta?.pin;
    if (typeof metaPin === 'string' && metaPin.trim()) return metaPin.trim();
    if (typeof metaPin === 'number') return String(metaPin);
    return '';
}

async function getCroppedBlob(src: string, pixelCrop: CroppedArea): Promise<Blob> {
    const image = new Image();
    image.src = src;
    await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
    });

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak didukung browser.');

    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;

    ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        pixelCrop.width,
        pixelCrop.height
    );

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (blob) resolve(blob);
                else reject(new Error('Gagal memproses potongan gambar.'));
            },
            'image/jpeg',
            0.92
        );
    });
}

export function useAdminProfile({
    isOpen,
    onClose,
    userId,
    userEmail,
    profileData,
    onProfileUpdate,
}: UseAdminProfileOptions) {
    const { user: authUser, profile: authProfile, refreshProfile } = useAuth();

    const effectiveUserId = authUser?.id ?? userId ?? null;
    const effectiveUserEmail = authUser?.email ?? userEmail ?? null;
    const effectiveProfile = authProfile ?? profileData ?? null;

    const currentPin = extractCurrentPin(
        effectiveProfile as Record<string, unknown> | null,
        authUser?.user_metadata as Record<string, unknown> | undefined
    );

    const [editName, setEditName] = useState('');
    const [editPin, setEditPin] = useState('');
    const [isSavingPin, setIsSavingPin] = useState(false);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const [imageError, setImageError] = useState(false);

    const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<CroppedArea | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const [selectedFrame, setSelectedFrame] = useState<AvatarFrameId>(DEFAULT_AVATAR_FRAME);
    const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
    const [isFrameModalOpen, setIsFrameModalOpen] = useState(false);

    const [canResetPassword, setCanResetPassword] = useState(false);
    const [isSendingResetOtp, setIsSendingResetOtp] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            setIsAvatarMenuOpen(false);
            setIsFrameModalOpen(false);
            setIsPasswordModalOpen(false);
            if (cropImageSrc) {
                URL.revokeObjectURL(cropImageSrc);
                setCropImageSrc(null);
                setZoom(1);
                setCrop({ x: 0, y: 0 });
            }
            return;
        }
        if (!authUser) return;

        const saved = authUser.user_metadata?.avatar_frame as AvatarFrameId | undefined;
        if (saved) setSelectedFrame(saved);

        const isEmailLogin = Boolean(
            authUser.identities?.some((identity) => identity.provider === 'email') ||
            authUser.app_metadata?.provider === 'email'
        );
        setCanResetPassword(isEmailLogin);
    }, [isOpen, authUser]);

    useEffect(() => {
        setEditName(effectiveProfile?.nama_lengkap || '');
        setImageError(false);
    }, [effectiveProfile]);

    useEffect(() => {
        setEditPin(currentPin);
    }, [currentPin]);

    const onCropCompleteCallback = useCallback(
        (_croppedArea: CroppedArea, croppedPixels: CroppedArea) => {
            setCroppedAreaPixels(croppedPixels);
        },
        []
    );

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const isImageMime = file.type.startsWith('image/');
        const isImageExt = /\.(png|jpe?g|webp|avif|heic|heif|gif|bmp)$/i.test(file.name);

        if (!isImageMime && !isImageExt) {
            e.target.value = '';
            Toast.fire({
                icon: 'error',
                title: 'Hanya file gambar yang diperbolehkan!',
            });
            return;
        }

        if (cropImageSrc) URL.revokeObjectURL(cropImageSrc);
        const previewUrl = URL.createObjectURL(file);
        setCropImageSrc(previewUrl);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        e.target.value = '';
    };

    const handleCancelCrop = () => {
        if (cropImageSrc) URL.revokeObjectURL(cropImageSrc);
        setCropImageSrc(null);
        setZoom(1);
        setCrop({ x: 0, y: 0 });
    };

    const handleSaveCroppedPhoto = async () => {
        if (!cropImageSrc || !croppedAreaPixels || !effectiveUserId || !effectiveProfile) return;

        setIsUploadingPhoto(true);
        try {
            const croppedBlob = await getCroppedBlob(cropImageSrc, croppedAreaPixels);
            const croppedFile = new File([croppedBlob], `avatar-admin-\${Date.now()}.jpg`, {
                type: 'image/jpeg',
            });

            const uploadResult = await uploadToCloudinary(croppedFile);
            if (!uploadResult) throw new Error('Gagal mengunggah foto ke Cloudinary.');

            const oldPublicId = effectiveProfile.foto_public_id;

            const { error: updateError } = await supabase
                .from('profiles')
                .update({
                    foto_url: uploadResult.imageUrl,
                    foto_public_id: uploadResult.publicId,
                })
                .eq('id', effectiveUserId);

            if (updateError) throw updateError;

            if (oldPublicId) {
                try {
                    const delRes = await fetch('/api/delete-image', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ public_id: oldPublicId }),
                    });
                    const contentType = delRes.headers.get('content-type') || '';
                    if (contentType.includes('application/json')) {
                        const delData = await delRes.json();
                        if (!delRes.ok || delData.result !== 'ok') {
                            console.warn('Cloudinary gagal menghapus foto lama:', delData);
                        }
                    }
                } catch (delErr) {
                    console.warn('Gagal menghubungi /api/delete-image:', delErr);
                }
            }

            const updatedProfile: UserProfileData = {
                ...effectiveProfile,
                foto_url: uploadResult.imageUrl,
                foto_public_id: uploadResult.publicId,
            };

            onProfileUpdate?.(updatedProfile);
            await refreshProfile();
            setImageError(false);
            handleCancelCrop();

            Toast.fire({
                icon: 'success',
                title: 'Foto profil admin diperbarui!',
            });
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses gambar.';
            CustomSwal.fire({
                icon: 'error',
                title: 'Gagal Ganti Foto',
                text: message,
            });
        } finally {
            setIsUploadingPhoto(false);
        }
    };

    const handleNameBlur = async () => {
        const trimmed = editName.trim();
        if (!trimmed || trimmed === effectiveProfile?.nama_lengkap) {
            setEditName(effectiveProfile?.nama_lengkap || '');
            return;
        }
        if (!effectiveUserId || !effectiveProfile) return;

        try {
            const { error } = await supabase
                .from('profiles')
                .update({ nama_lengkap: trimmed })
                .eq('id', effectiveUserId);

            if (error) throw error;

            onProfileUpdate?.({
                ...effectiveProfile,
                nama_lengkap: trimmed,
            });
            await refreshProfile();

            Toast.fire({
                icon: 'success',
                title: 'Nama admin berhasil diubah!',
            });
        } catch {
            setEditName(effectiveProfile?.nama_lengkap || '');
            Toast.fire({
                icon: 'error',
                title: 'Gagal mengubah nama',
            });
        }
    };

    const handlePinChange = (rawValue: string) => {
        const digitsOnly = rawValue.replace(/\D/g, '').slice(0, 6);
        setEditPin(digitsOnly);
    };

    const handlePinBlur = async () => {
        const trimmed = editPin.trim();
        if (!trimmed || trimmed === currentPin) {
            setEditPin(currentPin);
            return;
        }

        if (!/^\d{4,6}$/.test(trimmed)) {
            setEditPin(currentPin);
            Toast.fire({
                icon: 'warning',
                title: 'PIN layar harus 4–6 digit angka',
            });
            return;
        }

        if (!effectiveUserId || isSavingPin) return;

        setIsSavingPin(true);
        try {
            const detectedCol = effectiveProfile
                ? PIN_COLUMNS.find((col) =>
                    Object.prototype.hasOwnProperty.call(effectiveProfile, col)
                )
                : undefined;

            if (detectedCol) {
                const { error } = await supabase
                    .from('profiles')
                    .update({ [detectedCol]: trimmed } as never)
                    .eq('id', effectiveUserId);

                if (error) throw error;
            } else {
                const { error } = await supabase.auth.updateUser({
                    data: { admin_pin: trimmed },
                });
                if (error) throw error;
            }

            await refreshProfile();

            Toast.fire({
                icon: 'success',
                title: 'PIN layar berhasil diperbarui!',
            });
        } catch {
            setEditPin(currentPin);
            Toast.fire({
                icon: 'error',
                title: 'Gagal mengubah PIN layar',
            });
        } finally {
            setIsSavingPin(false);
        }
    };

    const handleStartPasswordReset = async () => {
        if (!effectiveUserEmail || isSendingResetOtp) return;

        setIsSendingResetOtp(true);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(effectiveUserEmail);
            if (error) throw error;

            Toast.fire({
                icon: 'success',
                title: 'Kode OTP 6 digit terkirim ke email!',
            });
            setIsPasswordModalOpen(true);
        } catch (err: unknown) {
            const errMessage = err instanceof Error ? err.message : '';
            const msg = errMessage.toLowerCase();
            CustomSwal.fire({
                icon: 'error',
                title: 'Gagal Mengirim OTP',
                text: msg.includes('rate limit')
                    ? 'Terlalu banyak permintaan. Tunggu 60 detik lalu coba lagi.'
                    : errMessage || 'Gagal mengirim kode OTP ke email.',
            });
        } finally {
            setIsSendingResetOtp(false);
        }
    };

    const handleLockScreen = () => {
        onClose();
        window.dispatchEvent(new Event('camhub:lock-admin'));
    };

    const handleGoHome = () => {
        onClose();
        window.location.href = '/';
    };

    const handleLogout = () => {
        onClose();
        CustomSwal.fire({
            title: 'Keluar dari CamHub?',
            text: 'Anda harus masuk kembali untuk mengakses ruang admin.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Ya, Keluar',
            cancelButtonText: 'Batal',
        }).then(async (result) => {
            if (result.isConfirmed) {
                await supabase.auth.signOut();
                Toast.fire({
                    icon: 'success',
                    title: 'Berhasil keluar',
                });
                window.location.replace('/');
            }
        });
    };

    const activeFrame = getAvatarFrame(selectedFrame);
    const avatarInitial = (effectiveProfile?.nama_lengkap || effectiveUserEmail || 'A').charAt(0);

    return {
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
    };
}