import { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, CalendarClock, UserCheck, CheckCircle2, Loader2 } from 'lucide-react';
import PenjelasanModal, { type PenjelasanData } from './PenjelasanModal';
import { supabase } from '../../lib/supabase';
import { CustomSwal, showFeedbackAlert } from '../../lib/CustomSwal';

interface SessionTwoProps {
  onRequireAuth?: () => void;
  isDark?: boolean;
}

export default function SessionTwo({ onRequireAuth, isDark = true }: SessionTwoProps) {
  const [feedbackCategory, setFeedbackCategory] = useState<'request' | 'fasilitas' | 'layanan'>('request');
  const [feedbackText, setFeedbackText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State untuk Modal Penjelasan
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedData, setSelectedData] = useState<PenjelasanData | null>(null);

  // DATA UNTUK MODAL ATURAN DENDA (Tanpa Gambar)
  const aturanDendaData: PenjelasanData = {
    title: 'Aturan Denda & Sanksi',
    fullDesc: 'Setiap pelanggaran waktu pengembalian dan kerusakan alat akan dikenakan sanksi sesuai SOP Laboratorium Multimedia:\n\n1. Keterlambatan Harian: Telat mengembalikan alat dari batas slot waktu akan dicatat. Jika terulang hingga 3 kali, akun akan dibekukan (suspend) selama 1 minggu.\n2. Kerusakan Ringan/Berat: Peminjam wajib melapor. Biaya perbaikan akan dibebankan kepada peminjam setelah dievaluasi oleh teknisi sekolah.\n3. Kehilangan Komponen: Menghilangkan alat atau aksesoris (seperti baterai, tutup lensa, memori) wajib diganti dengan barang berspesifikasi sama persis.\n\nHarap disiplin dan jaga barang bersama demi kelancaran tugas semua siswa!',
  };

  const tips = [
    {
      title: 'Setting Shutter Speed & ISO',
      desc: 'Panduan mengatasi kondisi minim cahaya di aula sekolah tanpa bikin foto/video jadi banyak noise.',
      fullDesc: 'Saat merekam di dalam aula sekolah yang minim cahaya, jangan terburu-buru menaikkan ISO ke angka tertinggi karena akan menimbulkan noise (bintik-bintik pada gambar).\n\nLangkah yang benar:\n1. Buka Aperture (diafragma) selebar mungkin (misal f/1.8 atau f/2.8).\n2. Atur Shutter Speed minimal di angka 1/50 untuk video 25fps agar gerakan terlihat natural.\n3. Baru naikkan ISO secara perlahan (maksimal 3200 untuk kamera APS-C) hingga exposure terlihat pas di layar.\n\nJika masih gelap, sangat disarankan menggunakan lighting tambahan (LED panel) yang tersedia di lab.',
      image: '/satu.avif',
    },
    {
      title: 'Cara Aman Ganti Lensa',
      desc: 'Tips posisi bodi kamera menghadap ke bawah saat menukar lensa di lokasi berdebu atau berangin.',
      fullDesc: 'Mengganti lensa sembarangan di lapangan terbuka sangat berisiko membuat sensor kamera kemasukan debu, yang nantinya akan terlihat sebagai bercak hitam di hasil fotomu.\n\nSOP Mengganti Lensa:\n1. Cari tempat yang teduh dan aman dari hembusan angin langsung.\n2. Siapkan lensa pengganti, kendorkan tutup belakangnya.\n3. Matikan kamera (OFF).\n4. Arahkan moncong bodi kamera ke BAWAH (menghadap tanah).\n5. Lepas lensa lama, dan segera pasang lensa baru dengan cepat.\n\nJangan pernah membiarkan bodi kamera terbuka tanpa lensa menghadap ke atas!',
      image: '/dua.avif',
    },
    {
      title: 'Trik Pasang Wireless Mic',
      desc: 'Penggunaan deadcat dan posisi clip-on yang tepat pada narasumber wawancara sekolah.',
      fullDesc: 'Audio yang buruk bisa merusak video yang bagus. Saat menggunakan mic wireless (seperti Saramonic/Rode) untuk wawancara guru atau siswa:\n\n1. Posisi Ideal: Jepit transmitter (clip-on) di kerah baju atau bagian tengah dada, sekitar sejengkal (15-20cm) dari mulut narasumber.\n2. Cegah Noise Angin: Selalu pasang bulu peredam angin (deadcat) jika wawancara dilakukan di luar ruangan (outdoor) atau di area berangin.\n3. Cek Level: Pastikan indikator audio di layar kamera bergerak di kisaran -12dB hingga -6dB. Jangan sampai menyentuh warna merah (clipping/pecah).',
      image: '/tiga.avif',
    },
    {
      title: 'Aturan In-Camera Format',
      desc: 'Selalu format kartu memori di dalam kamera (bukan di laptop) setelah file selesai dibackup.',
      fullDesc: 'Ini adalah aturan paling fatal yang sering dilanggar pemula. JANGAN PERNAH memformat kartu SD menggunakan fitur "Format" bawaan laptop (Windows/Mac)!\n\nSistem operasi komputer seringkali menulis file indexing tersembunyi yang membuat struktur folder kamera menjadi error atau corrupt saat memori dimasukkan kembali.\n\nAlur yang Benar:\n1. Pindahkan (Copy) seluruh file rekaman dari SD Card ke laptop.\n2. Masukkan kembali SD Card ke dalam kamera.\n3. Gunakan menu "Format" yang ada di dalam Pengaturan Kamera untuk membersihkan isi memori.\n\nKamera selalu tahu struktur folder terbaik untuk dirinya sendiri.',
      image: '/empat.avif',
    },
  ];

  const steps = [
    {
      icon: CalendarClock,
      title: '1. Booking Slot Jadwal',
      desc: 'Cari alat di katalog, pilih tanggal hingga 5 hari kerja ke depan, lalu tentukan slot jam kosong.',
    },
    {
      icon: UserCheck,
      title: '2. Verifikasi Fisik Studio',
      desc: 'Datang langsung ke ruang studio membawa Kartu Pelajar atau KTP asli untuk validasi oleh operator.',
    },
    {
      icon: CheckCircle2,
      title: '3. QC & Tepat Waktu',
      desc: 'Lakukan cek kelengkapan bodi & lensa bersama admin. Pastikan alat kembali sebelum batas slot habis.',
    },
  ];

  const openModal = (data: PenjelasanData) => {
    setSelectedData(data);
    setIsModalOpen(true);
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      if (onRequireAuth) onRequireAuth();
      return;
    }

    setIsSubmitting(true);

    try {
      const finalMessage = `[Kategori: ${feedbackCategory.toUpperCase()}] - ${feedbackText}`;

      const { error } = await supabase.from('feedbacks').insert({
        user_id: session.user.id,
        pesan: finalMessage,
      });

      if (error) throw error;

      await showFeedbackAlert(
        'Aspirasi Terkirim! 🎉',
        'Keren! Ide dan masukanmu sudah masuk ke sistem dan siap dievaluasi operator lab.'
      );

      setFeedbackText('');
    } catch (error: any) {
      console.error('Error kirim feedback:', error);
      CustomSwal.fire({
        icon: 'error',
        title: 'Gagal Mengirim',
        text: error.message || 'Terjadi kesalahan saat mengirim aspirasi.',
        confirmButtonText: 'Coba Lagi',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      className={`w-full overflow-x-clip transition-colors duration-300 ${
        isDark ? 'bg-[#080707] text-stone-100' : 'bg-[#fafaf9] text-stone-800'
      }`}
    >
      {/* Modal Detail Pop-up */}
      <PenjelasanModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        data={selectedData}
        isDark={isDark}
      />

      {/* BANNER PANDUAN UTAMA */}
      <div
        id="sop"
        className={`relative flex min-h-[440px] w-full items-center overflow-hidden ${
          isDark ? 'bg-[#080707]' : 'bg-[#1c1917]'
        }`}
      >
        <motion.img
          initial={{ scale: 1.1, opacity: 0 }}
          whileInView={{ scale: 1, opacity: isDark ? 0.8 : 0.65 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          src="/sessions2.avif"
          alt="Banner Panduan Lab"
          className="absolute inset-0 h-full w-full object-cover object-right sm:object-center"
        />
        <div
          className={`absolute inset-0 bg-gradient-to-r ${
            isDark
              ? 'from-[#080707]/90 via-[#080707]/40 to-transparent'
              : 'from-[#1c1917] via-[#1c1917]/85 to-transparent'
          }`}
        />
        {isDark && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#080707] to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#080707] via-[#080707]/60 to-transparent sm:h-32" />
          </>
        )}

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 py-16 sm:px-8">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.6 }}
            className="max-w-xl text-left"
          >
            <h2 className="font-['Outfit',sans-serif] text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              Pinjam Nyaman, <br className="hidden sm:inline" />
              Karya Maksimal.
            </h2>

            <p className="mt-4 text-sm font-medium leading-relaxed text-stone-200">
              CamHub menggunakan sistem peminjaman berbasis slot jam presisi. Disiplin waktu dan tanggung jawab menjaga kondisi fisik alat adalah komitmen bersama demi kelancaran produksi seluruh siswa.
            </p>

            {/* TOMBOL ATURAN DENDA */}
            <div className="mt-7">
              <button
                onClick={() => openModal(aturanDendaData)}
                className="inline-block rounded-full bg-orange-600 px-7 py-3 text-xs font-extrabold text-white shadow-lg shadow-orange-600/30 transition hover:bg-orange-500 active:scale-95 sm:text-sm"
              >
                Aturan Denda
              </button>
            </div>
          </motion.div>
        </div>
      </div>

      {/* KARTU ALUR CEPAT + SOROT KE BAWAH DI BELAKANG FOTO SESSION 2 */}
      <div className="relative w-full">
        {isDark && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-24 z-[2] h-[620px] select-none sm:-top-32 sm:h-[480px]"
            style={{
              background:
                'radial-gradient(84% 36% at 50% 36%, rgba(255,255,255,0.16) 0%, rgba(226,232,240,0.065) 45%, rgba(226,232,240,0.02) 72%, transparent 100%)',
            }}
          />
        )}

        <div id="alur-pinjam" className="relative z-20 mx-auto -mt-8 max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: idx * 0.1 }}
                  className={`flex items-start gap-4 rounded-2xl border p-5 transition-colors ${
                    isDark
                      ? 'border-white/15 bg-[#100e0e] shadow-xl shadow-black/60 ring-1 ring-inset ring-white/[0.08] hover:border-orange-500/45'
                      : 'border-stone-200/80 bg-white shadow-lg shadow-stone-200/50'
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      isDark
                        ? 'border border-orange-500/30 bg-orange-500/12 text-orange-400'
                        : 'bg-orange-50 text-orange-600'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3
                      className={`font-['Outfit',sans-serif] text-sm font-extrabold sm:text-base ${
                        isDark ? 'text-stone-100' : 'text-[#1c1917]'
                      }`}
                    >
                      {step.title}
                    </h3>
                    <p
                      className={`mt-1 text-xs font-medium leading-relaxed ${
                        isDark ? 'text-stone-400' : 'text-stone-500'
                      }`}
                    >
                      {step.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* TESTIMONI */}
      <div className="relative mx-auto max-w-7xl px-5 pt-24 pb-16 sm:px-8">
        {isDark && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[460px] select-none sm:h-[520px]"
            style={{
              background:
                'radial-gradient(65% 48% at 50% 48%, rgba(255,255,255,0.13) 0%, rgba(226,232,240,0.05) 48%, transparent 100%)',
            }}
          />
        )}

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.5 }}
          className="relative mb-20 text-center sm:mb-16"
        >
          <span
            className={`text-xs font-extrabold tracking-wider uppercase ${
              isDark ? 'text-orange-400' : 'text-orange-600'
            }`}
          >
            Pengalaman Siswa
          </span>
          <h2
            className={`mt-2 font-['Outfit',sans-serif] text-3xl font-black sm:text-4xl ${
              isDark ? 'text-stone-100' : 'text-[#1c1917]'
            }`}
          >
            Kata Teman-Teman
          </h2>
        </motion.div>

        <div className="relative grid grid-cols-1 gap-24 lg:grid-cols-2 lg:gap-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.5 }}
            className={`relative flex flex-col items-center rounded-3xl pt-36 transition-colors sm:flex-row sm:items-end sm:pt-0 ${
              isDark
                ? 'border border-white/15 bg-[#100e0e] shadow-xl shadow-black/60 ring-1 ring-inset ring-white/[0.08] hover:border-orange-500/45'
                : 'bg-white shadow-xl shadow-stone-200/50'
            }`}
          >
            <div
              className="absolute -top-16 flex h-48 w-40 shrink-0 items-end justify-center overflow-hidden sm:static sm:top-0 sm:h-72 sm:w-56 sm:rounded-bl-3xl"
              style={
                isDark
                  ? {
                      background:
                        'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.18) 0%, rgba(226,232,240,0.06) 45%, transparent 72%)',
                    }
                  : undefined
              }
            >
              <img
                src="/ishaq2.webp"
                alt="Ishaq"
                className="h-full w-full object-contain object-bottom"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/1001193092.png';
                }}
              />
            </div>
            <div className="flex-1 p-6 text-center sm:self-center sm:p-8 sm:text-left">
              <p
                className={`text-sm font-medium italic leading-relaxed ${
                  isDark ? 'text-stone-300' : 'text-stone-600'
                }`}
              >
                "Pinjam Sony A7 III seharian buat dokumentasi Pensi sekolah, baterai dikasih full dan sensor kameranya bener-bener bersih!"
              </p>
              <div className="mt-4 flex justify-center gap-1 text-orange-500 sm:justify-start">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-orange-500" />
                ))}
              </div>
              <h4
                className={`mt-3 font-['Outfit',sans-serif] text-lg font-extrabold ${
                  isDark ? 'text-stone-100' : 'text-[#1c1917]'
                }`}
              >
                Ishaq Nirwasita
              </h4>
              <span className="text-xs font-semibold text-stone-400">XII RPL 2</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className={`relative flex flex-col items-center rounded-3xl pt-36 transition-colors sm:flex-row sm:items-end sm:pt-0 ${
              isDark
                ? 'border border-white/15 bg-[#100e0e] shadow-xl shadow-black/60 ring-1 ring-inset ring-white/[0.08] hover:border-orange-500/45'
                : 'bg-white shadow-xl shadow-stone-200/50'
            }`}
          >
            <div
              className="absolute -top-16 flex h-48 w-40 shrink-0 items-end justify-center overflow-hidden sm:static sm:top-0 sm:h-72 sm:w-56 sm:rounded-bl-3xl"
              style={
                isDark
                  ? {
                      background:
                        'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.18) 0%, rgba(226,232,240,0.06) 45%, transparent 72%)',
                    }
                  : undefined
              }
            >
              <img
                src="/areka.webp"
                alt="Areka"
                className="h-full w-full object-contain object-bottom"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/1001193092.png';
                }}
              />
            </div>
            <div className="flex-1 p-6 text-center sm:self-center sm:p-8 sm:text-left">
              <p
                className={`text-sm font-medium italic leading-relaxed ${
                  isDark ? 'text-stone-300' : 'text-stone-600'
                }`}
              >
                "SOP-nya jelas banget. Kalau bingung ganti lensa di lapangan, tinggal baca tips di portal ini. Alat lab kerawat dengan baik."
              </p>
              <div className="mt-4 flex justify-center gap-1 text-orange-500 sm:justify-start">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-orange-500" />
                ))}
              </div>
              <h4
                className={`mt-3 font-['Outfit',sans-serif] text-lg font-extrabold ${
                  isDark ? 'text-stone-100' : 'text-[#1c1917]'
                }`}
              >
                Areka Putra
              </h4>
              <span className="text-xs font-semibold text-stone-400">XII RPL 1</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* EDUKASI & TIPS PRODUKSI (2 ATAS - 2 BAWAH DI PORTRAIT) */}
      <div id="tips" className="relative mx-auto max-w-7xl px-4 py-16 sm:px-8">
        {isDark && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[440px] select-none sm:h-[500px]"
            style={{
              background:
                'radial-gradient(62% 48% at 50% 48%, rgba(255,255,255,0.12) 0%, rgba(226,232,240,0.045) 48%, transparent 100%)',
            }}
          />
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.5 }}
          className="relative text-center"
        >
          <span
            className={`text-xs font-extrabold tracking-wider uppercase ${
              isDark ? 'text-orange-400' : 'text-orange-600'
            }`}
          >
            Best Practices
          </span>
          <h2
            className={`mt-1 font-['Outfit',sans-serif] text-3xl font-black ${
              isDark ? 'text-stone-100' : 'text-[#1c1917]'
            }`}
          >
            Pojok Edukasi & Tips Produksi
          </h2>
          <p
            className={`mt-3 text-sm font-medium ${
              isDark ? 'text-stone-400' : 'text-stone-500'
            }`}
          >
            Panduan singkat penggunaan dan perawatan unit agar hasil karya selalu maksimal.
          </p>
        </motion.div>

        <div className="relative mt-10 grid grid-cols-2 gap-3.5 sm:mt-12 sm:gap-5 lg:grid-cols-4">
          {tips.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className={`group flex flex-col overflow-hidden rounded-2xl transition hover:-translate-y-2 sm:rounded-3xl ${
                isDark
                  ? 'border border-white/15 bg-[#0f0d0d] shadow-xl shadow-black/60 ring-1 ring-inset ring-white/[0.08] hover:border-orange-500/45'
                  : 'bg-white shadow-lg shadow-stone-200/50 hover:shadow-xl'
              }`}
            >
              <div className="relative h-28 w-full overflow-hidden sm:h-32">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
                {isDark && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0f0d0d] to-transparent" />
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
                <div>
                  <span
                    className={`text-[9px] font-extrabold tracking-wider uppercase sm:text-[10px] ${
                      isDark ? 'text-orange-400' : 'text-orange-500'
                    }`}
                  >
                    Panduan Lab
                  </span>
                  <h3
                    className={`mt-1 font-['Outfit',sans-serif] text-xs font-extrabold leading-snug sm:mt-1.5 sm:text-sm ${
                      isDark ? 'text-stone-100' : 'text-[#1c1917]'
                    }`}
                  >
                    {item.title}
                  </h3>
                  <p
                    className={`mt-1.5 line-clamp-3 text-[10.5px] font-medium leading-relaxed sm:text-[11.5px] ${
                      isDark ? 'text-stone-400' : 'text-stone-500'
                    }`}
                  >
                    {item.desc}
                  </p>
                </div>
                <button
                  onClick={() => openModal(item)}
                  className={`mt-3.5 w-full rounded-full border px-3 py-2 text-center text-[10px] font-bold transition group-hover:border-orange-600 group-hover:bg-orange-600 group-hover:text-white sm:mt-4 sm:text-[11px] ${
                    isDark
                      ? 'border-white/15 bg-white/[0.04] text-stone-200'
                      : 'border-stone-200 text-[#1c1917]'
                  }`}
                >
                  Baca Selengkapnya
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* KOTAK SARAN & REQUEST ALAT */}
      <div className="relative mt-10 w-full">
        {isDark && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-52 z-[2] h-[340px] select-none sm:-top-64 sm:h-[420px]"
            style={{
              background:
                'radial-gradient(66% 58% at 50% 62%, rgba(255,255,255,0.16) 0%, rgba(226,232,240,0.065) 45%, rgba(226,232,240,0.02) 72%, transparent 100%)',
            }}
          />
        )}

        <div
          id="feedback"
          className={`relative w-full overflow-hidden px-5 py-24 ${
            isDark ? 'bg-[#080707]' : 'bg-[#1c1917]'
          }`}
        >
          <motion.img
            initial={{ scale: 1.1, opacity: 0 }}
            whileInView={{ scale: 1, opacity: isDark ? 0.78 : 0.65 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            src="/sessions3.avif"
            alt="Latar Kotak Saran"
            className="absolute inset-0 h-full w-full object-cover"
          />

          {isDark && (
            <>
              <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#080707] via-[#080707]/65 to-transparent sm:h-36" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#080707] to-transparent" />
            </>
          )}

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="font-['Outfit',sans-serif] text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">
              Ada Gear Impian yang Belum Masuk Lab?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm font-medium leading-relaxed text-stone-300">
              Butuh lensa potret khusus buat tugas akhir, aksesoris audio, atau punya evaluasi sistem lab? Beri tahu tim operator di sini.
            </p>
          </motion.div>

          <motion.form
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            onSubmit={handleFeedbackSubmit}
            style={{
              willChange: 'transform, opacity',
              backgroundImage: isDark
                ? 'linear-gradient(145deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.015) 55%, rgba(0, 0, 0, 0.24) 100%)'
                : 'linear-gradient(145deg, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.07) 52%, rgba(255, 255, 255, 0.02) 100%)',
            }}
            className={`mt-10 rounded-3xl border p-5 text-left sm:p-7 ${
              isDark
                ? 'border-white/18 bg-[#0c0a09]/[0.76] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_34px_rgba(0,0,0,0.62)]'
                : 'border-white/35 bg-stone-950/[0.50] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-1px_0_rgba(0,0,0,0.22),0_14px_30px_rgba(0,0,0,0.32)]'
            }`}
          >
            {/* Kategori chips */}
            <div className="mb-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setFeedbackCategory('request')}
                className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  feedbackCategory === 'request'
                    ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30'
                    : isDark
                      ? 'border border-white/20 bg-white/[0.10] text-stone-100 hover:bg-white/[0.16]'
                      : 'border border-white/30 bg-white/[0.14] text-stone-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:bg-white/[0.22]'
                }`}
              >
                Usulan Alat Baru
              </button>
              <button
                type="button"
                onClick={() => setFeedbackCategory('fasilitas')}
                className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  feedbackCategory === 'fasilitas'
                    ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30'
                    : isDark
                      ? 'border border-white/20 bg-white/[0.10] text-stone-100 hover:bg-white/[0.16]'
                      : 'border border-white/30 bg-white/[0.14] text-stone-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:bg-white/[0.22]'
                }`}
              >
                Lapor Kerusakan Fisik
              </button>
              <button
                type="button"
                onClick={() => setFeedbackCategory('layanan')}
                className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  feedbackCategory === 'layanan'
                    ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30'
                    : isDark
                      ? 'border border-white/20 bg-white/[0.10] text-stone-100 hover:bg-white/[0.16]'
                      : 'border border-white/30 bg-white/[0.14] text-stone-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:bg-white/[0.22]'
                }`}
              >
                Saran Pelayanan Lab
              </button>
            </div>

            <textarea
              rows={3}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Contoh: Butuh penambahan lensa fix 85mm f/1.8 atau mic clip-on wireless cadangan untuk dokumentasi ujian..."
              className={`w-full resize-none rounded-2xl border p-4 text-sm font-medium text-white outline-none transition focus:border-orange-500 focus:ring-1 focus:ring-orange-500 ${
                isDark
                  ? 'border-white/18 bg-[#0c0a09]/[0.68] placeholder-stone-400 focus:bg-[#0c0a09]/[0.85]'
                  : 'border-white/30 bg-stone-950/[0.38] placeholder-stone-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] focus:bg-stone-950/[0.52]'
              }`}
              required
            />

            <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <span
                className={`text-xs font-medium ${
                  isDark
                    ? 'text-stone-400'
                    : 'text-stone-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]'
                }`}
              >
                Masukanmu akan ditinjau langsung oleh Admin & Operator Studio.
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full shrink-0 rounded-full bg-orange-600 px-8 py-3 text-xs font-extrabold text-white shadow-lg shadow-orange-600/30 transition hover:bg-orange-500 active:scale-95 disabled:opacity-70 sm:w-auto sm:text-sm"
              >
                {isSubmitting ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : 'Kirim Aspirasi'}
              </button>
            </div>
          </motion.form>
        </div>
      </div>
    </div>
 </section>
 );
}
