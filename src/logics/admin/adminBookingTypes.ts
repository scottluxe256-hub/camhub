export interface LiteStudent {
    id: string;
    nama_lengkap: string | null;
    nis: string | null;
    kelas: string | null;
}

export interface LiteCamera {
    id: string;
    nama_barang: string;
    kode_inventaris: string;
    tipe: string | null;
    stok: number;
    status: string;
}

export interface StudioHoursConfig {
    jam_buka: string;
    jam_tutup: string;
    istirahat_mulai: string;
    istirahat_selesai: string;
}

export interface ExistingBookingInterval {
    startMin: number;
    endMin: number;
    startStr: string;
    endStr: string;
}

export interface TimelineVisualSlot {
    type: 'free' | 'break' | 'full';
    start: string;
    end: string;
}

export interface CalendarDayCell {
    iso: string;
    day: number;
}

export const ADMIN_REASON_PRESETS = [
    'Pengganti Unit Bermasalah',
    'Praktik Studio',
    'Liputan Kegiatan Sekolah',
    'Tugas Produksi Multimedia',
] as const;

export const DEFAULT_STUDIO_HOURS: StudioHoursConfig = {
    jam_buka: '07:00',
    jam_tutup: '15:00',
    istirahat_mulai: '12:00',
    istirahat_selesai: '13:00',
};

export function formatLocalISO(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
    return formatLocalISO(new Date());
}

export function parseTimeToMinutes(hhmm: string): number {
    const [hStr = '0', mStr = '0'] = hhmm.slice(0, 5).split(':');
    return (Number(hStr) || 0) * 60 + (Number(mStr) || 0);
}

export function formatMinutesToHHMM(totalMin: number): string {
    const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMin));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatReadableDate(iso: string): string {
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) return iso;
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}
