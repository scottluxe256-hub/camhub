import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import type { UserProfileData } from '../../components/profile/ProfileView';
import { getCloudinaryAvatarUrl } from '../../utils/cloudinary';
import {
    DEFAULT_AVATAR_FRAME,
    getAvatarFrame,
    type AvatarFrameId,
} from '../../utils/avatarFrames';

const NAVBAR_CACHE_KEY = 'camhub_navbar_user_cache_v3';

interface CachedNavbarUser {
    userId: string;
    userEmail: string;
    profileData: UserProfileData | null;
}

function readNavbarCache(): CachedNavbarUser | null {
    try {
        const raw = localStorage.getItem(NAVBAR_CACHE_KEY);
        return raw ? (JSON.parse(raw) as CachedNavbarUser) : null;
    } catch {
        return null;
    }
}

function writeNavbarCache(data: CachedNavbarUser | null) {
    try {
        if (!data) {
            localStorage.removeItem(NAVBAR_CACHE_KEY);
        } else {
            localStorage.setItem(NAVBAR_CACHE_KEY, JSON.stringify(data));
        }
    } catch {
        // Abaikan jika storage penuh / private mode
    }
}

export function useNavbarAuthProfile() {
    const initialCache = useMemo(() => readNavbarCache(), []);

    const [userEmail, setUserEmail] = useState<string | null>(initialCache?.userEmail ?? null);
    const [userId, setUserId] = useState<string | null>(initialCache?.userId ?? null);
    const [imageError, setImageError] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [profileData, setProfileData] = useState<UserProfileData | null>(
        initialCache?.profileData ?? null
    );
    const [avatarFrame, setAvatarFrame] = useState<AvatarFrameId>(DEFAULT_AVATAR_FRAME);

    // Dengarkan perubahan bingkai real-time dari ProfileView + baca metadata Supabase
    useEffect(() => {
        const onFrameChanged = (e: Event) => {
            const custom = e as CustomEvent<AvatarFrameId>;
            if (custom.detail) setAvatarFrame(custom.detail);
        };
        window.addEventListener('camhub-avatar-frame-changed', onFrameChanged);

        supabase.auth.getSession().then(({ data: { session } }) => {
            const saved = session?.user?.user_metadata?.avatar_frame as AvatarFrameId | undefined;
            if (saved) setAvatarFrame(saved);
        });

        return () => window.removeEventListener('camhub-avatar-frame-changed', onFrameChanged);
    }, []);

    const optimizedAvatarUrl = useMemo(
        () => getCloudinaryAvatarUrl(profileData?.foto_url, profileData?.foto_public_id),
        [profileData?.foto_url, profileData?.foto_public_id]
    );

    const activeAvatarFrame = useMemo(() => getAvatarFrame(avatarFrame), [avatarFrame]);

    // Preload & decode foto profil di RAM sejak SplashScreen berjalan agar 0 kedip saat navbar mekar
    useEffect(() => {
        if (!optimizedAvatarUrl) {
            setImageLoaded(false);
            return;
        }

        let cancelled = false;
        const img = new Image();
        img.src = optimizedAvatarUrl;

        if (img.complete) {
            setImageLoaded(true);
            setImageError(false);
        } else {
            img.onload = () => {
                if (!cancelled) {
                    setImageLoaded(true);
                    setImageError(false);
                }
            };
            img.onerror = () => {
                if (!cancelled) {
                    setImageError(true);
                }
            };
        }

        return () => {
            cancelled = true;
        };
    }, [optimizedAvatarUrl]);

    // Sinkronisasi auth & realtime profiles (dengan suffix unik anti-bentrok StrictMode)
    useEffect(() => {
        let isMounted = true;
        let currentChannel: ReturnType<typeof supabase.channel> | null = null;

        const fetchProfile = async (uid: string, email: string | null) => {
            const { data, error } = await supabase
                .from('profiles')
                .select('nama_lengkap, nis, kelas, role, admin_pin, foto_url, foto_public_id, is_hold, admin_note')
                .eq('id', uid)
                .single();

            if (isMounted && !error && data) {
                const normalizedProfile: UserProfileData = {
                    ...data,
                    is_hold: Boolean(data.is_hold),
                    admin_note: data.admin_note ?? null,
                };
                setProfileData(normalizedProfile);
                setImageError(false);
                if (email) {
                    writeNavbarCache({ userId: uid, userEmail: email, profileData: normalizedProfile });
                }
            }
        };

        const setupRealtime = (uid: string, email: string | null) => {
            if (!isMounted) return;

            if (currentChannel) {
                void supabase.removeChannel(currentChannel);
                currentChannel = null;
            }

            const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

            currentChannel = supabase
                .channel(`profile_sub_${uid}_${uniqueSuffix}`)
                .on(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: 'profiles',
                        filter: `id=eq.${uid}`,
                    },
                    (payload) => {
                        if (isMounted && payload.new) {
                            const updated = payload.new as UserProfileData;
                            setProfileData(updated);
                            setImageError(false);
                            if (email) {
                                writeNavbarCache({ userId: uid, userEmail: email, profileData: updated });
                            }
                        }
                    }
                )
                .subscribe();
        };

        const initAuth = async () => {
            const {
                data: { session },
            } = await supabase.auth.getSession();
            if (!isMounted) return;

            if (session?.user) {
                const email = session.user.email ?? null;
                const savedFrame = session.user.user_metadata?.avatar_frame as AvatarFrameId | undefined;
                if (savedFrame) setAvatarFrame(savedFrame);

                setUserEmail(email);
                setUserId(session.user.id);
                void fetchProfile(session.user.id, email);
                setupRealtime(session.user.id, email);
            } else {
                setUserEmail(null);
                setUserId(null);
                setProfileData(null);
                writeNavbarCache(null);
            }
        };

        void initAuth();

        const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!isMounted) return;

            if (session?.user) {
                const email = session.user.email ?? null;
                const savedFrame = session.user.user_metadata?.avatar_frame as AvatarFrameId | undefined;
                if (savedFrame) setAvatarFrame(savedFrame);

                setUserEmail(email);
                setUserId(session.user.id);
                void fetchProfile(session.user.id, email);
                setupRealtime(session.user.id, email);
            } else {
                if (currentChannel) {
                    void supabase.removeChannel(currentChannel);
                    currentChannel = null;
                }
                setUserEmail(null);
                setUserId(null);
                setProfileData(null);
                setAvatarFrame(DEFAULT_AVATAR_FRAME);
                writeNavbarCache(null);
            }
        });

        return () => {
            isMounted = false;
            authListener.subscription.unsubscribe();
            if (currentChannel) {
                void supabase.removeChannel(currentChannel);
            }
        };
    }, []);

    const handleProfileUpdate = (updated: UserProfileData) => {
        setProfileData(updated);
        setImageError(false);
        if (userId && userEmail) {
            writeNavbarCache({ userId, userEmail, profileData: updated });
        }
    };

    return {
        userId,
        userEmail,
        profileData,
        imageError,
        setImageError,
        imageLoaded,
        setImageLoaded,
        optimizedAvatarUrl,
        activeAvatarFrame,
        handleProfileUpdate,
    };
}
