import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays,
  Clock,
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Coffee,
  FileText,
  Package,
} from 'lucide-react';
import type { Database } from '../../types/database';
import StrukModal from '../profile/StrukModal';
import TimeDropdown from './TimeDropdown';
import { formatLocalDateISO, formatDateLabel } from '../../utils/bookingSlots';
import {
  REASON_PRESETS,
  useBookingModal,
} from '../../logics/katalog/useBookingModal';

type CameraItem = Database['public']['Tables']['cameras']['Row'];

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  camera: CameraItem | null;
  isDark?: boolean;
}

export default function BookingModal({
  isOpen,
  onClose,
  camera,
  isDark = true,
}: BookingModalProps) {
  const {
    studioSettings,
    selectedDateStr,
    startHour,
    startMin,
    setStartMin,
    endHour,
    endMin,
    setEndMin,
    reason,
    setReason,
    isLoadingSlots,
    isSubmitting,
    strukResult,
    setStrukResult,
    totalStock,
    activePartialCount,
    availableDays,
    timeline,
    startTime,
    endTime,
    startHourOptions,
    startMinOptions,
    endHourOptions,
    endMinOptions,
    validationError,
    isFormValid,
    handleSelectDate,
    handleStartHourChange,
    handleEndHourChange,
    handleBooking,
  } = useBookingModal({ isOpen, onClose, camera });

  if (!isOpen || !camera) return null;

  if (strukResult) {
    return (
      <StrukModal
        previewUrl={strukResult.previewUrl}
        kodeBooking={strukResult.kodeBooking}
        onClose={() => {
          setStrukResult(null);
          onClose();
        }}
      />
    );
  }

  const bundleItems = Array.isArray(camera.isi_paket)
    ? camera.isi_paket.filter(Boolean)
    : [];

  return (
    <AnimatePresence>
      <div
        className={`fixed inset-0 z-[100] flex items-center justify-center p-4 transition-colors sm:p-5 ${
          isDark ? 'bg-black/75' : 'bg-black/55'
        }`}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className={`relative flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-[2rem] transition-colors ${
            isDark
              ? 'border border-white/15 bg-[#0c0a09] text-stone-100 shadow-2xl shadow-black/80 ring-1 ring-inset ring-white/[0.08]'
              : 'bg-white text-[#1c1917] shadow-2xl'
          }`}
        >
          {/* HEADER */}
          <div
            className={`flex shrink-0 items-start justify-between gap-4 border-b px-6 py-5 sm:px-8 ${
              isDark
                ? 'border-white/12 bg-[#120f0e]'
                : 'border-stone-100 bg-[#fafaf9]'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-[10px] font-bold tracking-wider uppercase ${
                    isDark ? 'text-orange-400' : 'text-orange-600'
                  }`}
                >
                  Reservasi Unit Lab
                </span>
                {totalStock > 1 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      isDark
                        ? 'border border-orange-500/30 bg-orange-500/15 text-orange-300'
                        : 'bg-orange-100 text-orange-700'
                    }`}
                  >
                    {totalStock} Unit Tersedia
                  </span>
                )}
              </div>
              <h3
                className={`font-['Outfit',sans-serif] text-xl font-black leading-tight ${
                  isDark ? 'text-stone-100' : 'text-[#1c1917]'
                }`}
              >
                {camera.nama_barang}
              </h3>

              {/* Kelengkapan Paket Bundling (jika ada) */}
              {bundleItems.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-stone-400">
                    <Package
                      className={`h-3 w-3 ${
                        isDark ? 'text-orange-400' : 'text-orange-500'
                      }`}
                    />{' '}
                    Isi:
                  </span>
                  {bundleItems.map((item, idx) => (
                    <span
                      key={idx}
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                        isDark
                          ? 'border-white/12 bg-white/[0.05] text-stone-300'
                          : 'border-stone-200/80 bg-white text-stone-600'
                      }`}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                isDark
                  ? 'border border-white/10 bg-white/[0.06] text-stone-300 hover:bg-white/12 hover:text-white'
                  : 'bg-stone-200/50 text-stone-500 hover:bg-stone-200'
              }`}
            >
              ✕
            </button>
          </div>

          {/* KONTEN */}
          <div className="custom-scrollbar flex-1 overflow-y-auto px-6 py-6 sm:px-8">
            {/* 1. GRID 5 KOTAK TANGGAL */}
            <div className="mb-7">
              <div
                className={`mb-3 flex items-center gap-2 ${
                  isDark ? 'text-stone-100' : 'text-[#1c1917]'
                }`}
              >
                <CalendarDays
                  className={`h-5 w-5 ${
                    isDark ? 'text-orange-400' : 'text-orange-500'
                  }`}
                />
                <h4 className="font-['Outfit',sans-serif] text-base font-bold">
                  1. Pilih Tanggal
                </h4>
              </div>

              <div className="grid grid-cols-5 gap-2 sm:gap-3">
                {availableDays.map((date) => {
                  const iso = formatLocalDateISO(date);
                  const isSelected = selectedDateStr === iso;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => handleSelectDate(iso)}
                      className={`flex flex-col items-center justify-center rounded-2xl border py-3 transition-all active:scale-95 ${
                        isSelected
                          ? isDark
                            ? 'border-[#f26500] bg-[#f26500] text-white shadow-md shadow-[#f26500]/30'
                            : 'border-orange-600 bg-orange-600 text-white shadow-md shadow-orange-600/30'
                          : isDark
                            ? 'border-white/12 bg-[#141110] text-stone-300 hover:border-orange-500/45 hover:bg-orange-500/10'
                            : 'border-stone-200 bg-white text-stone-600 hover:border-orange-300 hover:bg-orange-50'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          isSelected
                            ? isDark
                              ? 'text-orange-100'
                              : 'text-orange-200'
                            : 'text-stone-400'
                        }`}
                      >
                        {date.toLocaleDateString('id-ID', { weekday: 'short' })}
                      </span>
                      <span className="mt-1 font-['Outfit',sans-serif] text-xl font-black">
                        {date.getDate()}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[11px] font-medium text-stone-400">
                *Operasional Lab: {studioSettings.jam_buka.slice(0, 5)} –{' '}
                {studioSettings.jam_tutup.slice(0, 5)} WIB (Istirahat Admin:{' '}
                {studioSettings.istirahat_mulai.slice(0, 5)} –{' '}
                {studioSettings.istirahat_selesai.slice(0, 5)} WIB)
              </p>
            </div>

            {/* 2, 3, 4: TIMELINE, DROPDOWN CUSTOM JAM & ALASAN */}
            <AnimatePresence>
              {selectedDateStr && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: 10 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: 10 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                >
                  {/* 2. TIMELINE ANTRIAN */}
                  <div className="mb-7">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div
                        className={`flex items-center gap-2 ${
                          isDark ? 'text-stone-100' : 'text-[#1c1917]'
                        }`}
                      >
                        <Clock
                          className={`h-5 w-5 ${
                            isDark ? 'text-orange-400' : 'text-orange-500'
                          }`}
                        />
                        <h4 className="font-['Outfit',sans-serif] text-base font-bold">
                          2. Jadwal{' '}
                          {formatDateLabel(new Date(`${selectedDateStr}T00:00:00`))}
                        </h4>
                      </div>
                      <div className="flex items-center gap-2">
                        {totalStock > 1 && activePartialCount > 0 && (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                              isDark
                                ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            Kapasitas {totalStock} Unit
                          </span>
                        )}
                        {isLoadingSlots && (
                          <Loader2
                            className={`h-4 w-4 animate-spin ${
                              isDark ? 'text-orange-400' : 'text-orange-500'
                            }`}
                          />
                        )}
                      </div>
                    </div>

                    <div
                      className={`flex flex-col gap-2 rounded-2xl border p-3.5 ${
                        isDark
                          ? 'border-white/12 bg-[#120f0e]'
                          : 'border-stone-100 bg-stone-50'
                      }`}
                    >
                      {timeline.map((slot, idx) => {
                        if (slot.type === 'free') {
                          return (
                            <div
                              key={idx}
                              className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-bold sm:text-sm ${
                                isDark
                                  ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300'
                                  : 'border-emerald-200 bg-emerald-100/50 text-emerald-700'
                              }`}
                            >
                              <span className="font-mono">
                                {slot.start} - {slot.end}
                              </span>
                              <span className="flex items-center gap-1.5 text-[11px] tracking-wider uppercase">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Tersedia
                              </span>
                            </div>
                          );
                        }
                        if (slot.type === 'break') {
                          return (
                            <div
                              key={idx}
                              className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-bold sm:text-sm ${
                                isDark
                                  ? 'border-amber-500/30 bg-amber-500/12 text-amber-300'
                                  : 'border-amber-200/80 bg-amber-50 text-amber-700'
                              }`}
                            >
                              <span className="font-mono">
                                {slot.start} - {slot.end}
                              </span>
                              <span className="flex items-center gap-1.5 text-[11px] tracking-wider uppercase">
                                <Coffee className="h-3.5 w-3.5" /> Istirahat Lab
                              </span>
                            </div>
                          );
                        }
                        return (
                          <div
                            key={idx}
                            className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-bold sm:text-sm ${
                              isDark
                                ? 'border-white/10 bg-white/[0.04] text-stone-400'
                                : 'border-stone-200 bg-stone-200/60 text-stone-500 opacity-85'
                            }`}
                          >
                            <span className="font-mono">
                              {slot.start} - {slot.end}
                            </span>
                            <span className="flex items-center gap-1.5 text-[11px] tracking-wider uppercase">
                              <Lock className="h-3.5 w-3.5" /> Penuh
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. CUSTOM DROPDOWN JAM & MENIT */}
                  <div className="mb-7">
                    <h4
                      className={`mb-3 font-['Outfit',sans-serif] text-base font-bold ${
                        isDark ? 'text-stone-100' : 'text-[#1c1917]'
                      }`}
                    >
                      3. Tentukan Jam Peminjaman
                    </h4>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {/* JAM MULAI */}
                      <div className="flex flex-col gap-1.5">
                        <label
                          className={`text-xs font-bold ${
                            isDark ? 'text-stone-400' : 'text-stone-500'
                          }`}
                        >
                          Jam Mulai
                        </label>
                        <div className="flex items-center gap-2">
                          <TimeDropdown
                            value={startHour}
                            placeholder="HH"
                            options={startHourOptions}
                            onChange={handleStartHourChange}
                          />
                          <span
                            className={`font-bold ${
                              isDark ? 'text-stone-500' : 'text-stone-400'
                            }`}
                          >
                            :
                          </span>
                          <TimeDropdown
                            value={startMin}
                            placeholder="MM"
                            options={startMinOptions}
                            disabled={!startHour}
                            onChange={setStartMin}
                          />
                        </div>
                      </div>

                      {/* JAM SELESAI */}
                      <div className="flex flex-col gap-1.5">
                        <label
                          className={`text-xs font-bold ${
                            isDark ? 'text-stone-400' : 'text-stone-500'
                          }`}
                        >
                          Jam Selesai
                        </label>
                        <div className="flex items-center gap-2">
                          <TimeDropdown
                            value={endHour}
                            placeholder="HH"
                            options={endHourOptions}
                            onChange={handleEndHourChange}
                          />
                          <span
                            className={`font-bold ${
                              isDark ? 'text-stone-500' : 'text-stone-400'
                            }`}
                          >
                            :
                          </span>
                          <TimeDropdown
                            value={endMin}
                            placeholder="MM"
                            options={endMinOptions}
                            disabled={!endHour}
                            onChange={setEndMin}
                          />
                        </div>
                      </div>
                    </div>

                    {validationError && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`mt-4 flex items-start gap-2 rounded-xl border p-3.5 ${
                          isDark
                            ? 'border-red-500/30 bg-red-500/12 text-red-300'
                            : 'border-red-200 bg-red-50 text-red-600'
                        }`}
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <p className="text-xs font-bold leading-relaxed">
                          {validationError}
                        </p>
                      </motion.div>
                    )}
                  </div>

                  {/* 4. ALASAN PEMINJAMAN (REASON) */}
                  <div className="mb-2">
                    <div
                      className={`mb-3 flex items-center gap-2 ${
                        isDark ? 'text-stone-100' : 'text-[#1c1917]'
                      }`}
                    >
                      <FileText
                        className={`h-5 w-5 ${
                          isDark ? 'text-orange-400' : 'text-orange-500'
                        }`}
                      />
                      <h4 className="font-['Outfit',sans-serif] text-base font-bold">
                        4. Keperluan Peminjaman
                      </h4>
                    </div>

                    <div className="mb-2.5 flex flex-wrap gap-2">
                      {REASON_PRESETS.map((preset) => {
                        const active = reason === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setReason(preset)}
                            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                              active
                                ? isDark
                                  ? 'border-[#f26500] bg-[#f26500] text-white shadow-xs'
                                  : 'border-orange-600 bg-orange-600 text-white shadow-xs'
                                : isDark
                                  ? 'border-white/12 bg-[#141110] text-stone-300 hover:border-orange-500/45 hover:bg-orange-500/10'
                                  : 'border-stone-200 bg-stone-50 text-stone-600 hover:border-orange-300 hover:bg-orange-50'
                            }`}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      type="text"
                      maxLength={45}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Pilih tombol di atas atau tulis keperluan..."
                      className={`w-full rounded-xl border px-4 py-3 text-sm font-semibold outline-none transition focus:border-orange-500 focus:ring-1 focus:ring-orange-500 ${
                        isDark
                          ? 'border-white/15 bg-[#141110] text-stone-100 placeholder-stone-500 focus:bg-[#181413]'
                          : 'border-stone-200 bg-stone-50 text-[#1c1917] placeholder-stone-400 focus:bg-white'
                      }`}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* FOOTER */}
          <div
            className={`shrink-0 border-t p-6 sm:px-8 ${
              isDark
                ? 'border-white/12 bg-[#120f0e]'
                : 'border-stone-100 bg-white'
            }`}
          >
            <button
              type="button"
              onClick={handleBooking}
              disabled={!isFormValid || isSubmitting}
              className={`flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-extrabold transition-all ${
                !isFormValid
                  ? isDark
                    ? 'cursor-not-allowed border border-white/10 bg-white/[0.05] text-stone-500'
                    : 'cursor-not-allowed bg-stone-100 text-stone-400'
                  : isDark
                    ? 'bg-[#f26500] text-white shadow-lg shadow-[#f26500]/30 hover:bg-[#ff7714] active:scale-95'
                    : 'bg-orange-600 text-white shadow-lg shadow-orange-600/30 hover:bg-orange-500 hover:shadow-orange-600/40 active:scale-95'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Memvalidasi Jadwal...
                </>
              ) : isFormValid ? (
                `Booking Jadwal (${startTime} - ${endTime})`
              ) : (
                'Lengkapi Tanggal, Jam & Keperluan'
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
