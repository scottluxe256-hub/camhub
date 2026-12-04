import { useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';

export type PeriodFilter = 'today' | 'week' | 'month' | 'all';
export type StatusFilter = 'ALL' | 'Approved' | 'Returned' | 'Pending';

function formatISODateLocal(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function useAdminPdfExport() {
    const [period, setPeriod] = useState<PeriodFilter>('today');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
    const [isGenerating, setIsGenerating] = useState(false);
    const [errorText, setErrorText] = useState<string | null>(null);

    const handlePrintPdf = useCallback(async () => {
        setIsGenerating(true);
        setErrorText(null);

        try {
            const now = new Date();
            const todayStr = formatISODateLocal(now);

            let query = supabase
                .from('borrow_requests')
                .select('*')
                .order('tanggal_pinjam', { ascending: false })
                .order('jam_mulai', { ascending: false });

            if (period === 'today') {
                query = query.eq('tanggal_pinjam', todayStr);
            } else if (period === 'week') {
                const startWeek = new Date(now);
                startWeek.setDate(now.getDate() - 7);
                query = query.gte('tanggal_pinjam', formatISODateLocal(startWeek));
            } else if (period === 'month') {
                const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                query = query.gte('tanggal_pinjam', formatISODateLocal(startMonth));
            }

            if (statusFilter !== 'ALL') {
                query = query.eq('status_request', statusFilter);
            }

            const [reqRes, profRes, camRes] = await Promise.all([
                query,
                supabase.from('profiles').select('id, nama_lengkap, nis, kelas'),
                supabase.from('cameras').select('id, nama_barang, kode_inventaris'),
            ]);

            if (reqRes.error) {
                setErrorText('Gagal mengambil data peminjaman untuk dicetak.');
                setIsGenerating(false);
                return;
            }

            const rows = (reqRes.data || []) as Array<Record<string, unknown>>;
            const profMap = new Map<string, { nama: string; nis: string; kelas: string }>();
            (profRes.data || []).forEach((p) => {
                const item = p as Record<string, unknown>;
                profMap.set(String(item.id), {
                    nama: String(item.nama_lengkap || 'Siswa'),
                    nis: String(item.nis || '-'),
                    kelas: String(item.kelas || '-'),
                });
            });

            const camMap = new Map<string, { nama: string; kode: string }>();
            (camRes.data || []).forEach((c) => {
                const item = c as Record<string, unknown>;
                camMap.set(String(item.id), {
                    nama: String(item.nama_barang || 'Unit'),
                    kode: String(item.kode_inventaris || '-'),
                });
            });

            const periodLabelMap: Record<PeriodFilter, string> = {
                today: `Hari Ini (${todayStr})`,
                week: '7 Hari Terakhir',
                month: 'Bulan Berjalan',
                all: 'Seluruh Riwayat',
            };

            const totalApproved = rows.filter((r) => r.status_request === 'Approved').length;
            const totalReturned = rows.filter((r) => r.status_request === 'Returned').length;
            const totalPending = rows.filter((r) => r.status_request === 'Pending').length;

            const tableRowsHtml =
                rows.length === 0
                    ? `<tr><td colspan="6" style="text-align:center;padding:18px;color:#78716c;">Tidak ada data peminjaman pada periode ini.</td></tr>`
                    : rows
                          .map((r, idx) => {
                              const st = profMap.get(String(r.user_id)) || {
                                  nama: 'Siswa',
                                  nis: '-',
                                  kelas: '-',
                              };
                              const cm = camMap.get(String(r.camera_id)) || {
                                  nama: 'Unit',
                                  kode: '-',
                              };
                              const statusText =
                                  r.status_request === 'Returned'
                                      ? 'Dikembalikan'
                                      : r.status_request === 'Approved'
                                        ? 'Dipinjam'
                                        : r.status_request === 'Pending'
                                          ? 'Menunggu ACC'
                                          : 'Ditolak';

                              return `
                                <tr>
                                    <td style="text-align:center;">${idx + 1}</td>
                                    <td><strong>${st.nama}</strong><br/><span style="font-size:10px;color:#57534e;">NIS: ${st.nis} • ${st.kelas}</span></td>
                                    <td><strong>${cm.kode}</strong> — ${cm.nama}</td>
                                    <td>${String(r.tanggal_pinjam)}<br/><span style="font-size:10px;color:#57534e;">${String(r.jam_mulai).slice(0, 5)} - ${String(r.jam_selesai).slice(0, 5)} WIB</span></td>
                                    <td>${String(r.alasan_pinjam || '-')}</td>
                                    <td style="font-weight:700;">${statusText}</td>
                                </tr>
                              `;
                          })
                          .join('');

            const printHtml = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8" />
                    <title>Laporan Peminjaman Studio Hub</title>
                    <style>
                        body { font-family: 'Segoe UI', Arial, sans-serif; color: #1c1917; padding: 24px; font-size: 11px; }
                        .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #ea580c; padding-bottom: 12px; margin-bottom: 16px; }
                        .brand { font-size: 18px; font-weight: 800; letter-spacing: -0.02em; }
                        .brand span { color: #ea580c; }
                        .sub { font-size: 10px; color: #57534e; text-transform: uppercase; letter-spacing: 0.14em; font-weight: 700; }
                        .meta { text-align: right; font-size: 10.5px; color: #44403c; }
                        .summary { display: flex; gap: 12px; margin-bottom: 16px; }
                        .box { flex: 1; border: 1px solid #d6d3d1; border-radius: 8px; padding: 8px 12px; background: #fafaf9; }
                        .box-title { font-size: 9.5px; text-transform: uppercase; color: #78716c; font-weight: 700; }
                        .box-val { font-size: 15px; font-weight: 800; margin-top: 2px; }
                        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
                        th, td { border: 1px solid #d6d3d1; padding: 7px 8px; text-align: left; vertical-align: top; }
                        th { background: #f5f5f4; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; }
                        .sign { margin-top: 32px; display: flex; justify-content: flex-end; }
                        .sign-box { width: 200px; text-align: center; }
                        .sign-line { margin-top: 52px; border-top: 1px solid #1c1917; padding-top: 4px; font-weight: 700; }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <div>
                            <div class="brand">Studio <span>Hub</span></div>
                            <div class="sub">Laporan Rekapitulasi Peminjaman Peralatan Lab</div>
                        </div>
                        <div class="meta">
                            <div><strong>Periode:</strong> ${periodLabelMap[period]}</div>
                            <div><strong>Dicetak:</strong> ${now.toLocaleString('id-ID')} WIB</div>
                        </div>
                    </div>

                    <div class="summary">
                        <div class="box"><div class="box-title">Total Sesi</div><div class="box-val">${rows.length}</div></div>
                        <div class="box"><div class="box-title">Selesai (Kembali)</div><div class="box-val">${totalReturned}</div></div>
                        <div class="box"><div class="box-title">Sedang Dipinjam</div><div class="box-val">${totalApproved}</div></div>
                        <div class="box"><div class="box-title">Menunggu ACC</div><div class="box-val">${totalPending}</div></div>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th style="width:28px;text-align:center;">No</th>
                                <th>Peminjam</th>
                                <th>Unit Perangkat</th>
                                <th>Waktu Pinjam</th>
                                <th>Keperluan</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>${tableRowsHtml}</tbody>
                    </table>

                    <div class="sign">
                        <div class="sign-box">
                            <div>Penanggung Jawab Studio,</div>
                            <div class="sign-line">Admin Lab Studio Hub</div>
                        </div>
                    </div>
                </body>
                </html>
            `;

            const iframe = document.createElement('iframe');
            iframe.style.position = 'fixed';
            iframe.style.right = '0';
            iframe.style.bottom = '0';
            iframe.style.width = '0';
            iframe.style.height = '0';
            iframe.style.border = '0';
            document.body.appendChild(iframe);

            const doc = iframe.contentWindow?.document;
            if (doc) {
                doc.open();
                doc.write(printHtml);
                doc.close();

                window.setTimeout(() => {
                    iframe.contentWindow?.focus();
                    iframe.contentWindow?.print();
                    window.setTimeout(() => {
                        document.body.removeChild(iframe);
                    }, 1500);
                }, 250);
            }
        } finally {
            setIsGenerating(false);
        }
    }, [period, statusFilter]);

    return {
        period,
        setPeriod,
        statusFilter,
        setStatusFilter,
        isGenerating,
        errorText,
        handlePrintPdf,
    };
}
