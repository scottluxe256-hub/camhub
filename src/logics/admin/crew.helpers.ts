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

export interface StudentClearanceCheckResult {
    canBorrow: boolean;
    clearanceStatus: MemberClearanceStatus;
    isManualHold: boolean;
    hasOverdueGear: boolean;
    adminNote: string;
    overdueGears: MemberActiveGear[];
    blockReason: string | null;
}

type ProfileWithClearance = ProfileItem & {
    is_hold?: boolean | null;
    admin_note?: string | null;
};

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

/**
 * Evaluasi kelayakan pinjam satu akun siswa berdasarkan kolom database `is_hold`
 * serta status keterlambatan unit aktifnya. Bisa dipakai di sisi siswa maupun admin.
 */
export function evaluateStudentClearance(
    profile: ProfileWithClearance | null | undefined,
    userRequests: BorrowRequestItem[],
    cameraMap?: Map<string, CameraItem>,
    nowMs: number = Date.now()
): StudentClearanceCheckResult {
    const isManualHold = Boolean(profile?.is_hold);
    const adminNote = (profile?.admin_note ?? '').trim();
    const activeGears: MemberActiveGear[] = [];

    for (const req of userRequests) {
        if (req.status_request !== 'Approved') continue;
        const cam = cameraMap?.get(req.camera_id);
        const dueDate = resolveDueDate(req);
        const isOverdue = Boolean(dueDate && nowMs - dueDate.getTime() > 60_000);

        activeGears.push({
            requestId: req.id,
            gearName: cam?.nama_barang || 'Unit Inventaris Studio',
            gearCode: cam?.kode_inventaris || 'GEAR',
            dueTime: String(req.jam_selesai || '--:--').slice(0, 5),
            isOverdue,
        });
    }

    const overdueGears = activeGears.filter((g) => g.isOverdue);
    const hasOverdueGear = overdueGears.length > 0;

    let clearanceStatus: MemberClearanceStatus = 'Lolos';
    if (isManualHold || hasOverdueGear) {
        clearanceStatus = 'Hold';
    } else if (activeGears.length > 0) {
        clearanceStatus = 'Bawa Gear';
    }

    let blockReason: string | null = null;
    if (isManualHold) {
        blockReason = adminNote
            ? `Akun ditangguhkan oleh admin: ${adminNote}`
            : 'Akun kamu sedang ditangguhkan sementara oleh petugas studio. Silakan konfirmasi ke lab sebelum meminjam alat.';
    } else if (hasOverdueGear) {
        const gearList = overdueGears
            .map((g) => `[${g.gearCode}] ${g.gearName} (batas ${g.dueTime})`)
            .join(', ');
        blockReason = `Peminjaman terkunci karena masih ada unit terlambat dikembalikan: ${gearList}.`;
    }

    return {
        canBorrow: !isManualHold && !hasOverdueGear,
        clearanceStatus,
        isManualHold,
        hasOverdueGear,
        adminNote,
        overdueGears,
        blockReason,
    };
}

export function buildMemberDirectory(
    profiles: ProfileItem[],
    requests: BorrowRequestItem[],
    rawFeedbacks: FeedbackItem[],
    cameraMap: Map<string, CameraItem>,
    excludeAdminId?: string | null
): {
    members: StudentMemberEntry[];
    feedbackList: MemberFeedbackEntry[];
} {
    const nowMs = Date.now();

    const profileMap = new Map<string, ProfileWithClearance>();
    for (const p of profiles) {
        if (p?.id) profileMap.set(p.id, p as ProfileWithClearance);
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
        .map((rawProf): StudentMemberEntry => {
            const prof = rawProf as ProfileWithClearance;
            const userReqs = requestsByUser.get(prof.id) ?? [];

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
            const isManualHold = Boolean(prof.is_hold);
            const adminNote = (prof.admin_note ?? '').trim();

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
                adminNote,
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
