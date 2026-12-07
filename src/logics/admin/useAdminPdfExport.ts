import { useState, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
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
                setErrorText('Gagal mengambil data peminjaman untuk diunduh.');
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

            // Inisialisasi dokumen A4 Portrait
            const doc = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
            });

            const pageWidth = doc.internal.pageSize.getWidth();
            const marginX = 14;

            // Header Brand Studio Hub
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(18);
            doc.setTextColor(28, 25, 23);
            doc.text('Studio', marginX, 18);

            const studioW = doc.getTextWidth('Studio ');
            doc.setTextColor(234, 88, 12);
            doc.text('Hub', marginX + studioW, 18);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
            doc.setTextColor(87, 83, 78);
            doc.text('Laporan Rekapitulasi Peminjaman Peralatan Lab', marginX, 23.5);

            // Metadata Periode & Waktu Cetak (Kanan)
            doc.setFontSize(8.5);
            doc.text(`Periode: ${periodLabelMap[period]}`, pageWidth - marginX, 17.5, {
                align: 'right',
            });
            doc.text(
                `Dicetak: ${now.toLocaleString('id-ID')} WIB`,
                pageWidth - marginX,
                22.5,
                { align: 'right' }
            );

            // Garis pemisah header
            doc.setDrawColor(234, 88, 12);
            doc.setLineWidth(0.6);
            doc.line(marginX, 27, pageWidth - marginX, 27);

            // 4 Kotak Ringkasan Statistik
            const summaryItems = [
                { label: 'Total Sesi', value: String(rows.length) },
                { label: 'Sudah Kembali', value: String(totalReturned) },
                { label: 'Sedang Dipinjam', value: String(totalApproved) },
                { label: 'Menunggu ACC', value: String(totalPending) },
            ];

            const gap = 3;
            const boxW = (pageWidth - marginX * 2 - gap * 3) / 4;
            const boxY = 31;
            const boxH = 15;

            summaryItems.forEach((item, i) => {
                const bx = marginX + i * (boxW + gap);
                doc.setFillColor(250, 250, 249);
                doc.setDrawColor(214, 211, 209);
                doc.setLineWidth(0.25);
                doc.roundedRect(bx, boxY, boxW, boxH, 2, 2, 'FD');

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7.5);
                doc.setTextColor(120, 113, 108);
                doc.text(item.label, bx + 3, boxY + 5.5);

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(11);
                doc.setTextColor(28, 25, 23);
                doc.text(item.value, bx + 3, boxY + 12);
            });

            // Isi Tabel Transaksi
            const tableBody =
                rows.length === 0
                    ? [['-', 'Tidak ada data peminjaman pada periode ini.', '-', '-', '-', '-']]
                    : rows.map((r, idx) => {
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

                          return [
                              String(idx + 1),
                              `${st.nama}\nNIS: ${st.nis} (${st.kelas})`,
                              `${cm.kode} - ${cm.nama}`,
                              `${String(r.tanggal_pinjam)}\n${String(r.jam_mulai).slice(0, 5)} - ${String(r.jam_selesai).slice(0, 5)} WIB`,
                              String(r.alasan_pinjam || '-'),
                              statusText,
                          ];
                      });

            autoTable(doc, {
                startY: 51,
                margin: { left: marginX, right: marginX },
                head: [['No', 'Peminjam', 'Unit Perangkat', 'Waktu Pinjam', 'Keperluan', 'Status']],
                body: tableBody,
                theme: 'grid',
                styles: {
                    font: 'helvetica',
                    fontSize: 8,
                    cellPadding: 2.5,
                    textColor: [28, 25, 23],
                    lineColor: [214, 211, 209],
                    lineWidth: 0.2,
                    valign: 'middle',
                },
                headStyles: {
                    fillColor: [28, 25, 23],
                    textColor: [255, 255, 255],
                    fontStyle: 'bold',
                    fontSize: 8,
                },
                alternateRowStyles: {
                    fillColor: [250, 250, 249],
                },
                columnStyles: {
                    0: { halign: 'center', cellWidth: 10 },
                    1: { cellWidth: 38 },
                    2: { cellWidth: 38 },
                    3: { cellWidth: 32 },
                    4: { cellWidth: 'auto' },
                    5: { fontStyle: 'bold', cellWidth: 24 },
                },
            });

            // Blok Tanda Tangan di Bawah Tabel
            const finalY =
                (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
                    ?.finalY ?? 120;
            const signY = Math.min(finalY + 14, 265);
            const signX = pageWidth - marginX - 52;

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(87, 83, 78);
            doc.text('Penanggung Jawab Studio,', signX, signY);

            doc.setDrawColor(120, 113, 108);
            doc.setLineWidth(0.3);
            doc.line(signX, signY + 16, pageWidth - marginX, signY + 16);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(28, 25, 23);
            doc.text('Admin Lab Studio Hub', signX, signY + 20.5);

            // Unduh otomatis file PDF ke perangkat
            doc.save(`Laporan-Studio-Hub-${period}-${todayStr}.pdf`);
        } catch {
            setErrorText('Terjadi kesalahan saat membuat file PDF.');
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
