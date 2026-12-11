import type { CameraRow, CameraStatus } from './inventory.config';
import type { ModalAnchorOffset } from './useInventoryCatalog';

export type CategoryFilter =
    | 'Semua Alat'
    | 'Paket Bundling'
    | 'Kamera'
    | 'Lensa'
    | 'Aksesoris';

export type StatusFilter = 'Semua' | CameraStatus;

export const CATEGORY_TABS: CategoryFilter[] = [
    'Semua Alat',
    'Paket Bundling',
    'Kamera',
    'Lensa',
    'Aksesoris',
];

export const STATUS_TABS: StatusFilter[] = [
    'Semua',
    'Tersedia',
    'Dipinjam',
    'Maintenance',
];

export const MAINTENANCE_CONDITION_PRESETS = [
    'Dalam pengecekan & servis',
    'Kendala lensa / fokus',
    'Baterai / slot bermasalah',
    'Kalibrasi & pembersihan sensor',
];

export const AVAILABLE_CONDITION_PRESETS = [
    'Mulus & Siap Pakai',
    'Selesai servis, fungsi normal',
    'Baik & kelengkapan lengkap',
];

export const MATTE_GRAIN_DARK = `url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.022'/%3E%3C/svg%3E")`;
export const MATTE_GRAIN_LIGHT = `url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E")`;

const SWEEP_CYCLE_MS = 5500;

const sweepClock = {
    accumulatedMs: 0,
    lastResumedAt: typeof performance !== 'undefined' ? performance.now() : 0,
    isPaused: false,
};

export function setSweepClockPaused(paused: boolean): void {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    if (paused && !sweepClock.isPaused) {
        sweepClock.accumulatedMs += Math.max(0, now - sweepClock.lastResumedAt);
        sweepClock.isPaused = true;
    } else if (!paused && sweepClock.isPaused) {
        sweepClock.lastResumedAt = now;
        sweepClock.isPaused = false;
    }
}

export function getSyncedSweepDelay(): string {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const elapsed = sweepClock.isPaused
        ? sweepClock.accumulatedMs
        : sweepClock.accumulatedMs + Math.max(0, now - sweepClock.lastResumedAt);
    return `-${((elapsed % SWEEP_CYCLE_MS) / 1000).toFixed(3)}s`;
}

export function computeButtonAnchorOffset(
    triggerEl?: HTMLElement | null
): ModalAnchorOffset {
    if (!triggerEl || typeof window === 'undefined') {
        return { dx: 0, dy: 0 };
    }
    const rect = triggerEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return {
        dx: Math.round(centerX - window.innerWidth / 2),
        dy: Math.round(centerY - window.innerHeight / 2),
    };
}

export function matchesCatalogCategory(
    cam: CameraRow,
    category: CategoryFilter
): boolean {
    if (category === 'Semua Alat') return true;
    const tipe = (cam.tipe || '').toLowerCase();
    const kode = (cam.kode_inventaris || '').toUpperCase();

    if (category === 'Paket Bundling') {
        return (
            tipe.includes('paket') ||
            tipe.includes('bundling') ||
            kode.startsWith('PKT')
        );
    }
    if (category === 'Kamera') {
        return (
            (tipe.includes('kamera') || kode.startsWith('CAM')) &&
            !tipe.includes('paket')
        );
    }
    if (category === 'Lensa') {
        return tipe.includes('lensa') || kode.startsWith('LNS');
    }
    if (category === 'Aksesoris') {
        return (
            tipe.includes('aksesoris') ||
            tipe.includes('aksesori') ||
            tipe.includes('audio') ||
            tipe.includes('lighting') ||
            tipe.includes('tripod') ||
            kode.startsWith('ACC')
        );
    }
    return true;
}
