import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type {
    BorrowRequestItem,
    CameraItem,
    ProfileItem,
} from '../../types/database';

export type HistoryAuditStatus = 'Tepat Waktu' | 'Terlambat' | 'Dibatalkan';
export type HistoryStatusFilter = 'Semua' | HistoryAuditStatus;
export type HistoryPeriodFilter = 'Semua' | 'Hari Ini' | '7 Hari' | 'Bulan Ini';

export interface HistoryLogEntry extends BorrowRequestItem {
    bookingCode: string;
    auditStatus: HistoryAuditStatus;
    lateLabel: string | null;
    durationLabel: string;
    borrowerName: string;
    borrowerClass: string;
    borrowerNis: string;
    borrowerPhoto: string | null;
    gearName: string;
    gearCode: string;
    gearType: string;
    gearImage: string | null;
    formattedBorrowDate: string;
    formattedDueTime: string;
    formattedReturnedTime: string;
}

export interface HistoryStats {
    total: number;
    onTime: number;
    late: number;
    cancelled: number;
}

function parseTimestamp(raw?: string | null): Date | null {
    if (!raw || typeof raw !== 'string') return null;
    const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T');
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function buildDueTimestamp(row: BorrowRequestItem): Date | null {
    const fromRencana = parseTimestamp(row.rencana_kembali);
    if (fromRencana) return fromRencana;

    if (row.tanggal_pinjam && row.jam_selesai) {
        const hhmm = String(row.jam_selesai).slice(0, 5);
        return parseTimestamp(`${row.tanggal_pinjam}T${hhmm}:00`);
    }
    return null;
}

function formatShortDate(dateStr?: string | null): string {
    if (!dateStr) return '-';
    const d = parseTimestamp(dateStr);
    if (!d) return String(dateStr);
    return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatClockHHMM(dateObj: Date | null, fallback?: string | null): string {
    if (dateObj) {
        return dateObj.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        });
    }
    if (typeof fallback === 'string' && fallback.length >= 5) {
        return fallback.slice(0, 5);
    }
    return '--:--';
}

function formatMinutesDiff(totalMinutes: number): string {
    const mins = Math.max(1, Math.round(totalMinutes));
    if (mins < 60) return `${mins} mnt`;
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins > 0 ? `${hours} jam ${remMins} mnt` : `${hours} jam`;
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function useAdminHistory() {
    const [rawRequests, setRawRequests] = useState<BorrowRequestItem[]>([]);
    const [profileMap, setProfileMap] = useState(
        () => new Map<string, ProfileItem>()
    );
    const [cameraMap, setCameraMap] = useState(
        () => new Map<string, CameraItem>()
    );
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [periodFilter, setPeriodFilter] =
        useState<HistoryPeriodFilter>('Semua');
    const [statusFilter, setStatusFilter] =
        useState<HistoryStatusFilter>('Semua');
    const [searchQuery, setSearchQuery] = useState('');

    const fetchHistoryData = useCallback(async () => {
        setErrorMsg(null);
        try {
            const [reqRes, profRes, camRes] = await Promise.all([
                supabase
                    .from('borrow_requests')
                    .select('*')
                    .in('status_request', ['Returned', 'Rejected'])
                    .order('created_at', { ascending: false }),
                supabase.from('profiles').select('*'),
                supabase.from('cameras').select('*'),
            ]);

            if (reqRes.error) throw reqRes.error;

            const nextProfiles = new Map<string, ProfileItem>();
            const profileRows = Array.isArray(profRes.data) ? profRes.data : [];
            for (const p of profileRows) {
                if (p && p.id) nextProfiles.set(p.id, p);
            }

            const nextCameras = new Map<string, CameraItem>();
            const cameraRows = Array.isArray(camRes.data) ? camRes.data : [];
            for (const c of cameraRows) {
                if (c && c.id) nextCameras.set(c.id, c);
            }

            setProfileMap(nextProfiles);
            setCameraMap(nextCameras);
            setRawRequests(Array.isArray(reqRes.data) ? reqRes.data : []);
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Gagal memuat riwayat peminjaman.';
            setErrorMsg(message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchHistoryData();

        const channel = supabase
            .channel('admin-history-realtime')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'borrow_requests',
                },
                () => {
                    void fetchHistoryData();
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'profiles',
                },
                () => {
                    void fetchHistoryData();
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'cameras',
                },
                () => {
                    void fetchHistoryData();
                }
            )
            .subscribe();

        return () => {
            void supabase.removeChannel(channel);
        };
    }, [fetchHistoryData]);

    const enrichedLogs = useMemo<HistoryLogEntry[]>(() => {
        const list = Array.isArray(rawRequests) ? rawRequests : [];
        return list.map((row) => {
            const profile = profileMap.get(row.user_id);
            const camera = cameraMap.get(row.camera_id);

            const dueDate = buildDueTimestamp(row);
            const returnedDate = parseTimestamp(row.tanggal_dikembalikan);
            const startClock = String(row.jam_mulai || '07:00').slice(0, 5);
            const startDate = parseTimestamp(
                `${row.tanggal_pinjam}T${startClock}:00`
            );

            let auditStatus: HistoryAuditStatus = 'Tepat Waktu';
            let lateLabel: string | null = null;

            if (row.status_request === 'Rejected') {
                auditStatus = 'Dibatalkan';
            } else if (dueDate && returnedDate) {
                const diffMs = returnedDate.getTime() - dueDate.getTime();
                if (diffMs > 60_000) {
                    auditStatus = 'Terlambat';
                    lateLabel = `Telat ${formatMinutesDiff(diffMs / 60_000)}`;
                }
            }

            let durationLabel = '-';
            if (startDate && returnedDate && returnedDate > startDate) {
                durationLabel = formatMinutesDiff(
                    (returnedDate.getTime() - startDate.getTime()) / 60_000
                );
            } else if (row.jam_mulai && row.jam_selesai) {
                durationLabel = `${String(row.jam_mulai).slice(0, 5)} - ${String(row.jam_selesai).slice(0, 5)} WIB`;
            }

            return {
                ...row,
                bookingCode: `LOG-${String(row.id || '').slice(0, 6).toUpperCase()}`,
                auditStatus,
                lateLabel,
                durationLabel,
                borrowerName: profile?.nama_lengkap || 'Siswa Studio',
                borrowerClass: profile?.kelas || 'Kru Terdaftar',
                borrowerNis: profile?.nis || '-',
                borrowerPhoto: profile?.foto_url || null,
                gearName: camera?.nama_barang || 'Unit Inventaris Studio',
                gearCode: camera?.kode_inventaris || 'GEAR-000',
                gearType: camera?.tipe || 'Perangkat Studio',
                gearImage: camera?.image_url || null,
                formattedBorrowDate: formatShortDate(row.tanggal_pinjam),
                formattedDueTime: formatClockHHMM(dueDate, row.jam_selesai),
                formattedReturnedTime:
                    row.status_request === 'Rejected'
                        ? 'Dibatalkan'
                        : formatClockHHMM(returnedDate, null),
            };
        });
    }, [rawRequests, profileMap, cameraMap]);

    const periodLogs = useMemo(() => {
        if (periodFilter === 'Semua') return enrichedLogs;

        const now = new Date();
        const startOfToday = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        ).getTime();

        return enrichedLogs.filter((item) => {
            const refDate =
                parseTimestamp(item.tanggal_dikembalikan) ??
                parseTimestamp(item.tanggal_pinjam) ??
                parseTimestamp(item.created_at);
            if (!refDate) return true;

            const time = refDate.getTime();
            if (periodFilter === 'Hari Ini') {
                return time >= startOfToday;
            }
            if (periodFilter === '7 Hari') {
                return time >= startOfToday - 6 * 86_400_000;
            }
            if (periodFilter === 'Bulan Ini') {
                return (
                    refDate.getMonth() === now.getMonth() &&
                    refDate.getFullYear() === now.getFullYear()
                );
            }
            return true;
        });
    }, [enrichedLogs, periodFilter]);

    const stats = useMemo<HistoryStats>(() => {
        let onTime = 0;
        let late = 0;
        let cancelled = 0;

        for (const item of periodLogs) {
            if (item.auditStatus === 'Tepat Waktu') onTime++;
            else if (item.auditStatus === 'Terlambat') late++;
            else cancelled++;
        }

        return {
            total: periodLogs.length,
            onTime,
            late,
            cancelled,
        };
    }, [periodLogs]);

    const filteredLogs = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return periodLogs.filter((item) => {
            if (statusFilter !== 'Semua' && item.auditStatus !== statusFilter) {
                return false;
            }
            if (!q) return true;

            return (
                item.borrowerName.toLowerCase().includes(q) ||
                item.borrowerClass.toLowerCase().includes(q) ||
                item.borrowerNis.toLowerCase().includes(q) ||
                item.gearName.toLowerCase().includes(q) ||
                item.gearCode.toLowerCase().includes(q) ||
                item.bookingCode.toLowerCase().includes(q) ||
                (item.alasan_pinjam || '').toLowerCase().includes(q)
            );
        });
    }, [periodLogs, statusFilter, searchQuery]);

    const exportHistoryPdf = useCallback(
        (
            customList?: HistoryLogEntry[],
            reportTitle = 'Laporan Audit Peminjaman Studio'
        ) => {
            if (typeof document === 'undefined') return;

            const rows = Array.isArray(customList) ? customList : filteredLogs;
            let printRoot = document.getElementById('studio-hub-print-root');
            if (!printRoot) {
                printRoot = document.createElement('div');
                printRoot.id = 'studio-hub-print-root';
                document.body.appendChild(printRoot);
            }

            const nowStr = new Date().toLocaleString('id-ID', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            });

            const onTimeCount = rows.filter(
                (r) => r.auditStatus === 'Tepat Waktu'
            ).length;
            const lateCount = rows.filter(
                (r) => r.auditStatus === 'Terlambat'
            ).length;
            const cancelCount = rows.filter(
                (r) => r.auditStatus === 'Dibatalkan'
            ).length;

            const tableRowsHtml =
                rows.length === 0
                    ? `<tr><td colspan="6" style="text-align:center;padding:16px;">Tidak ada data log pada filter ini.</td></tr>`
                    : rows
                        .map(
                            (item, idx) => `
                        <tr>
                            <td>${idx + 1}</td>
                            <td>
                                <strong>${escapeHtml(item.bookingCode)}</strong><br/>
                                <span>${escapeHtml(item.formattedBorrowDate)}</span>
                            </td>
                            <td>
                                <strong>${escapeHtml(item.borrowerName)}</strong><br/>
                                <span>${escapeHtml(item.borrowerClass)} (NIS: ${escapeHtml(item.borrowerNis)})</span>
                            </td>
                            <td>
                                <strong>[${escapeHtml(item.gearCode)}]</strong> ${escapeHtml(item.gearName)}
                            </td>
                            <td>
                                Pinjam: ${escapeHtml(String(item.jam_mulai).slice(0, 5))}<br/>
                                Batas: ${escapeHtml(item.formattedDueTime)}<br/>
                                Kembali: <strong>${escapeHtml(item.formattedReturnedTime)}</strong>
                            </td>
                            <td>
                                <strong>${escapeHtml(item.auditStatus)}</strong>
                                ${item.lateLabel ? `<br/><span>(${escapeHtml(item.lateLabel)})</span>` : ''}
                                ${item.catatan_admin ? `<br/><em>Catatan: ${escapeHtml(item.catatan_admin)}</em>` : ''}
                            </td>
                        </tr>`
                        )
                        .join('');

            printRoot.innerHTML = `
                <div class="sh-header">
                    <div>
                        <div class="sh-brand">Studio <span>Hub</span></div>
                        <div class="sh-sub">${escapeHtml(reportTitle)}</div>
                    </div>
                    <div class="sh-meta">
                        <div>Dicetak: ${escapeHtml(nowStr)} WIB</div>
                        <div>Periode: ${escapeHtml(periodFilter)} • Status: ${escapeHtml(statusFilter)}</div>
                    </div>
                </div>

                <div class="sh-summary">
                    <div class="sh-box">
                        <div class="sh-box-title">Total Transaksi</div>
                        <div class="sh-box-val">${rows.length} Log</div>
                    </div>
                    <div class="sh-box">
                        <div class="sh-box-title">Tepat Waktu</div>
                        <div class="sh-box-val">${onTimeCount}</div>
                    </div>
                    <div class="sh-box">
                        <div class="sh-box-title">Terlambat</div>
                        <div class="sh-box-val">${lateCount}</div>
                    </div>
                    <div class="sh-box">
                        <div class="sh-box-title">Dibatalkan</div>
                        <div class="sh-box-val">${cancelCount}</div>
                    </div>
                </div>

                <table class="sh-table">
                    <thead>
                        <tr>
                            <th style="width:28px;">No</th>
                            <th style="width:95px;">Kode & Tanggal</th>
                            <th>Peminjam</th>
                            <th>Perangkat Studio</th>
                            <th style="width:115px;">Log Waktu</th>
                            <th style="width:125px;">Status Audit</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRowsHtml}
                    </tbody>
                </table>

                <div class="sh-sign">
                    <div class="sh-sign-box">
                        <div>Penanggung Jawab Lab Studio,</div>
                        <div class="sh-sign-line">Admin Studio Hub</div>
                    </div>
                </div>
            `;

            document.body.classList.add('is-printing-studio-report');

            const cleanup = () => {
                document.body.classList.remove('is-printing-studio-report');
                window.removeEventListener('afterprint', cleanup);
            };

            window.addEventListener('afterprint', cleanup);
            window.setTimeout(() => {
                window.print();
            }, 80);
        },
        [filteredLogs, periodFilter, statusFilter]
    );

    return {
        logs: filteredLogs,
        allLogsCount: enrichedLogs.length,
        stats,
        loading,
        errorMsg,
        periodFilter,
        setPeriodFilter,
        statusFilter,
        setStatusFilter,
        searchQuery,
        setSearchQuery,
        refreshHistory: fetchHistoryData,
        exportHistoryPdf,
    };
}
