import type { Database } from '../../types/database';

export type CameraRow = Database['public']['Tables']['cameras']['Row'];
export type CameraInsert = Database['public']['Tables']['cameras']['Insert'];
export type CameraUpdate = Database['public']['Tables']['cameras']['Update'];
export type CameraStatus = CameraRow['status'];

export const INVENTORY_CATEGORIES = [
    'Semua Alat',
    'Paket Bundling',
    'Kamera',
    'Lensa',
    'Aksesoris',
] as const;

export type InventoryCategoryFilter = (typeof INVENTORY_CATEGORIES)[number];

export const INVENTORY_STATUS_FILTERS: Array<'Semua' | CameraStatus> = [
    'Semua',
    'Tersedia',
    'Dipinjam',
    'Maintenance',
];

export const CAMERA_TYPE_PRESETS = [
    'Kamera Mirrorless',
    'Kamera DSLR',
    'Lensa',
    'Paket Bundling',
    'Lighting',
    'Audio & Mic',
    'Gimbal & Tripod',
    'Aksesoris',
] as const;

export function matchesInventoryCategory(
    item: CameraRow,
    category: InventoryCategoryFilter
): boolean {
    if (category === 'Semua Alat') return true;
    if (!item.tipe) return false;
    const t = item.tipe.toLowerCase();

    if (category === 'Kamera') return t.includes('kamera');
    if (category === 'Lensa') return t.includes('lensa');
    if (category === 'Paket Bundling') {
        return t.includes('paket') || t.includes('bundling');
    }
    if (category === 'Aksesoris') {
        return (
            t.includes('gimbal') ||
            t.includes('stabilizer') ||
            t.includes('mic') ||
            t.includes('audio') ||
            t.includes('tripod') ||
            t.includes('aksesoris') ||
            t.includes('lighting')
        );
    }
    return t.includes(category.toLowerCase());
}

export function generateNextInventoryCode(
    tipe: string,
    existingCodes: string[]
): string {
    const t = tipe.toLowerCase();
    let prefix = 'CAM';

    if (t.includes('paket') || t.includes('bundling')) prefix = 'PKT';
    else if (t.includes('lensa')) prefix = 'LNS';
    else if (t.includes('light')) prefix = 'LGT';
    else if (t.includes('audio') || t.includes('mic')) prefix = 'AUD';
    else if (
        t.includes('aksesoris') ||
        t.includes('gimbal') ||
        t.includes('tripod')
    ) {
        prefix = 'AKS';
    }

    const pattern = new RegExp(`^${prefix}-(\\d+)$`, 'i');
    let maxNum = 0;

    for (const code of existingCodes) {
        const match = code.trim().match(pattern);
        if (match) {
            const parsed = Number.parseInt(match[1], 10);
            if (!Number.isNaN(parsed) && parsed > maxNum) {
                maxNum = parsed;
            }
        }
    }

    return `${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
}
