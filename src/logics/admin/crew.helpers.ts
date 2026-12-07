import type {
    BorrowRequestItem,
    CameraItem,
    FeedbackItem,
    ProfileItem,
} from '../../types/database';

export type MemberClearanceStatus = 'Lolos' | 'Bawa Gear' | 'Hold';
export type MemberGradeFilter = 'Semua' | 'X' | 'XI' | 'XII';
export type MemberStatusFilter = 'Semua' | MemberClearanceStatus;
export type MemberViewMode = 'directory' | 'feedbacks';

export interface MemberOverrideRecord {
    isHold: boolean;
    note: string;
}

export interface MemberActiveGear {
    requestId: string;
    gearName: string;
    gearCode: string;
    dueTime: string;
    isOverdue: boolean;
}

export interface MemberHistoryRecord {
    id: string;
    gearName: string;
    gearCode: string;
    borrowDate: string;
    timeRange: string;
    statusLabel:
        | 'Tepat Waktu'
        | 'Terlambat'
        | 'Sedang Dipinjam'
        | 'Menunggu ACC'
        | 'Dibatalkan';
}

export interface MemberFeedbackEntry {
    id: string;
    userId: string;
    senderName: string;
    senderClass: string;
    senderNis: string;
    senderPhoto: string | null;
    message: string;
    createdAtLabel: string;
}

export interface StudentMemberEntry {
    id: string;
    fullName: string;
    nis: string;
    kelas: string;
    gradeGroup: 'X' | 'XI' | 'XII' | 'Lainnya';
    photoUrl: string | null;
    clearanceStatus: MemberClearanceStatus;
    isManualHold: boolean;
    hasOverdueGear: boolean;
    adminNote: string;
    totalBorrows: number;
    onTimeCount: number;
    lateCount: number;
    disciplineScore: number;
    activeGears: MemberActiveGear[];
    recentHistory: MemberHistoryRecord[];
    feedbacks: MemberFeedbackEntry[];
}

export interface MemberDirectoryStats {
    totalStudents: number;
    clearedCount: number;
    activeGearCount: number;
    holdCount: number;
    feedbackCount: number;
    avgDiscipline: number;
}

const STORAGE_KEY = 'camhub_member_clearance_v1';

export function readMemberOverrides(): Record<string, MemberOverrideRecord> {
    if (typeof window === 'undefined') return {};
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as unknown;
        return parsed && typeof parsed === 'object'
            ? (parsed as Record<string, MemberOverrideRecord>)
            : {};
    } catch {
        return {};
    }
}

export function writeMemberOverrides(
    data: Record<string, MemberOverrideRecord>
): void {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
        // Abaikan jika storage penuh
    }
}

function parseTimestamp(raw?: string | null): Date | null {
    if (!raw || typeof raw !== 'string') return null;
    const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T');
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function resolveDueDate(row: BorrowRequestItem): Date | null {
    const direct = parseTimestamp(row.rencana_kembali);
    if (direct) return direct;
    if (row.tanggal_pinjam && row.jam_selesai) {
        return parseTimestamp(
            `${row.tanggal_pinjam}T${String(row.jam_selesai).slice(0, 5)}:00`
        );
    }
    return null;
}

function detectGradeGroup(kelas: string): 'X' | 'XI' | 'XII' | 'Lainnya' {
    const upper = kelas.trim().toUpperCase();
    if (/^(XII|12)\b/.test(upper) || upper.startsWith('XII')) return 'XII';
    if (/^(XI|11)\b/.test(upper) || upper.startsWith('XI')) return 'XI';
    if (/^(X|10)\b/.test(upper) || upper.startsWith('X')) return 'X';
    return 'Lainnya';
}

function formatShortDate(dateStr?: string | null): string {
    const d = parseTimestamp(dateStr);
    if (!d) return dateStr || '-';
    return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatFeedbackTime(dateStr?: string | null): string {
    const d = parseTimestamp(dateStr);
    if (!d) return '-';
    return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function buildMemberDirectory(
    profiles: ProfileItem[],
    requests: BorrowRequestItem[],
    rawFeedbacks: FeedbackItem[],
    cameraMap: Map<string, CameraItem>,
    overrides: Record<string, MemberOverrideRecord>,
    excludeAdminId?: string | null
): {
    members: StudentMemberEntry[];
    feedbackList: MemberFeedbackEntry[];
} {
    const nowMs = Date.now();

    const profileMap = new Map<string, ProfileItem>();
    for (const p of profiles) {
        if (p?.id) profileMap.set(p.id, p);
    }

    const requestsByUser = new Map<string, BorrowRequestItem[]>();
    for (const req of requests) {
        if (!req?.user_id) continue;
        const list = requestsByUser.get(req.user_id) ?? [];
        list.push(req);
        requestsByUser.set(req.user_id, list);
    }

    const feedbacksByUser = new Map<string, MemberFeedbackEntry[]>();
    const feedbackList: MemberFeedbackEntry[] = [];

    for (const fb of rawFeedbacks) {
        if (!fb?.id) continue;
        const sender = profileMap.get(fb.user_id);
        const entry: MemberFeedbackEntry = {
            id: fb.id,
            userId: fb.user_id,
            senderName: sender?.nama_lengkap?.trim() || 'Siswa Studio',
            senderClass: sender?.kelas?.trim() || 'Siswa',
            senderNis: sender?.nis?.trim() || '-',
            senderPhoto: sender?.foto_url || null,
            message: fb.pesan || '',
            createdAtLabel: formatFeedbackTime(fb.created_at),
        };
        feedbackList.push(entry);

        const userFb = feedbacksByUser.get(fb.user_id) ?? [];
        userFb.push(entry);
        feedbacksByUser.set(fb.user_id, userFb);
    }

    // Murni daftar siswa: kecualikan role 'admin' dan akun admin yang sedang login
    const studentProfiles = profiles.filter(
        (p) =>
            p &&
            p.role !== 'admin' &&
            (!excludeAdminId || p.id !== excludeAdminId)
    );

    const members = studentProfiles
        .map((prof): StudentMemberEntry => {
            const userReqs = requestsByUser.get(prof.id) ?? [];
            const override = overrides[prof.id] ?? { isHold: false, note: '' };

            const activeGears: MemberActiveGear[] = [];
            const recentHistory: MemberHistoryRecord[] = [];
            let onTimeCount = 0;
            let lateCount = 0;
            let totalBorrows = 0;

            for (const req of userReqs) {
                const cam = cameraMap.get(req.camera_id);
                const gearName = cam?.nama_barang || 'Unit Inventaris Studio';
                const gearCode = cam?.kode_inventaris || 'GEAR';
                const dueDate = resolveDueDate(req);
                const returnedDate = parseTimestamp(req.tanggal_dikembalikan);

                if (req.status_request !== 'Rejected') {
                    totalBorrows++;
                }

                let statusLabel: MemberHistoryRecord['statusLabel'] =
                    'Tepat Waktu';

                if (req.status_request === 'Approved') {
                    const isOverdue = Boolean(
                        dueDate && nowMs - dueDate.getTime() > 60_000
                    );
                    statusLabel = 'Sedang Dipinjam';
                    activeGears.push({
                        requestId: req.id,
                        gearName,
                        gearCode,
                        dueTime: String(req.jam_selesai || '--:--').slice(0, 5),
                        isOverdue,
                    });
                } else if (req.status_request === 'Returned') {
                    const isLate = Boolean(
                        dueDate &&
                            returnedDate &&
                            returnedDate.getTime() - dueDate.getTime() > 60_000
                    );
                    if (isLate) {
                        lateCount++;
                        statusLabel = 'Terlambat';
                    } else {
                        onTimeCount++;
                        statusLabel = 'Tepat Waktu';
                    }
                } else if (req.status_request === 'Pending') {
                    statusLabel = 'Menunggu ACC';
                } else {
                    statusLabel = 'Dibatalkan';
                }

                recentHistory.push({
                    id: req.id,
                    gearName,
                    gearCode,
                    borrowDate: formatShortDate(req.tanggal_pinjam),
                    timeRange: `${String(req.jam_mulai || '').slice(0, 5)} - ${String(req.jam_selesai || '').slice(0, 5)}`,
                    statusLabel,
                });
            }

            const completedCount = onTimeCount + lateCount;
            const disciplineScore =
                completedCount > 0
                    ? Math.round((onTimeCount / completedCount) * 100)
                    : 100;

            const hasOverdueGear = activeGears.some((g) => g.isOverdue);
            const isManualHold = Boolean(override.isHold);

            let clearanceStatus: MemberClearanceStatus = 'Lolos';
            if (isManualHold || hasOverdueGear) {
                clearanceStatus = 'Hold';
            } else if (activeGears.length > 0) {
                clearanceStatus = 'Bawa Gear';
            }

            const kelasText = prof.kelas?.trim() || 'Siswa Studio';

            return {
                id: prof.id,
                fullName: prof.nama_lengkap?.trim() || 'Siswa Studio',
                nis: prof.nis?.trim() || '-',
                kelas: kelasText,
                gradeGroup: detectGradeGroup(kelasText),
                photoUrl: prof.foto_url || null,
                clearanceStatus,
                isManualHold,
                hasOverdueGear,
                adminNote: override.note || '',
                totalBorrows,
                onTimeCount,
                lateCount,
                disciplineScore,
                activeGears,
                recentHistory,
                feedbacks: feedbacksByUser.get(prof.id) ?? [],
            };
        })
        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'id'));

    return { members, feedbackList };
}
