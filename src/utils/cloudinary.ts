export const uploadToCloudinary = async (
  file: File,
  mode: 'avatar' | 'product' = 'avatar'
) => {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    const msg = "VITE_CLOUDINARY_CLOUD_NAME atau VITE_CLOUDINARY_UPLOAD_PRESET belum terpasang di file .env!";
    console.error(msg);
    throw new Error(msg);
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Detail Error Cloudinary:", data);
      throw new Error(data.error?.message || "Gagal mengunggah ke Cloudinary.");
    }

    // Produk pakai c_limit agar rasio asli kamera/paket tidak terpotong kotak
    const transform =
      mode === 'product'
        ? 'c_limit,w_600,q_auto,f_auto'
        : 'c_fill,w_400,h_400,q_auto,f_auto';

    const optimizedUrl = data.secure_url.replace(
      '/upload/',
      `/upload/${transform}/`
    );

    return {
      imageUrl: optimizedUrl,
      publicId: data.public_id as string,
    };
  } catch (error) {
    console.error('Error uploading to Cloudinary:', error);
    throw error;
  }
};

/**
 * Helper thumbnail avatar ringan (96x96, auto face-crop, AVIF/WebP otomatis)
 * tanpa menumpuk transformasi 400x400 bawaan saat upload.
 */
export const getCloudinaryAvatarUrl = (
  url?: string | null,
  publicId?: string | null
): string | null => {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;

  if (publicId && cloudName) {
    return `https://res.cloudinary.com/${cloudName}/image/upload/c_scale,w_96,h_96,q_auto,f_avif/${publicId}`;
  }

  if (!url) return null;
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }

  if (url.includes('/image/upload/c_fill,w_400,h_400,q_auto,f_auto/')) {
    return url.replace(
      '/image/upload/c_fill,w_400,h_400,q_auto,f_auto/',
      '/image/upload/c_scale,w_96,h_96,q_auto,f_avif/'
    );
  }

  return url.replace(
    '/image/upload/',
    '/image/upload/c_scale,w_96,h_96,q_auto,f_avif/'
  );
};
