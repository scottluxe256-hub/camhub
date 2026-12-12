import { Download, CheckCircle2, X } from 'lucide-react';

interface StrukModalProps {
  previewUrl: string;
  kodeBooking: string;
  onClose: () => void;
  isDark?: boolean;
}

export default function StrukModal({
  previewUrl,
  kodeBooking,
  onClose,
  isDark = true,
}: StrukModalProps) {
  const handleManualDownload = () => {
    const link = document.createElement('a');
    link.download = `Struk-CamHub-${kodeBooking}.png`;
    link.href = previewUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClose = () => {
    URL.revokeObjectURL(previewUrl);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        className={`relative flex w-full max-w-sm flex-col items-center gap-3 rounded-3xl border p-4 shadow-2xl ${
          isDark
            ? 'border-white/15 bg-[#12100f] text-white'
            : 'border-stone-200 bg-white text-[#1c1917]'
        }`}
      >
        {/* Header Modal */}
        <div className="flex w-full items-center justify-between px-1">
          <div
            className={`flex items-center gap-2 text-xs font-bold ${
              isDark ? 'text-emerald-400' : 'text-emerald-600'
            }`}
          >
            <CheckCircle2 size={16} />
            <span>Booking Berhasil!</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className={`rounded-full p-1 transition ${
              isDark
                ? 'text-stone-400 hover:bg-white/10 hover:text-white'
                : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800'
            }`}
          >
            <X size={18} />
          </button>
        </div>

        {/* Preview Hasil Struk PNG */}
        <div
          className={`max-h-[65vh] w-full overflow-y-auto rounded-2xl border bg-white ${
            isDark ? 'border-white/15' : 'border-stone-200'
          }`}
        >
          <img
            src={previewUrl}
            alt={`Struk CamHub ${kodeBooking}`}
            className="h-auto w-full object-contain"
          />
        </div>

        {/* Tombol Simpan Manual */}
        <button
          type="button"
          onClick={handleManualDownload}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-orange-600 py-3 text-xs font-extrabold text-white shadow-lg transition hover:bg-orange-500 active:scale-95"
        >
          <Download size={16} />
          Simpan Struk PNG (#{kodeBooking})
        </button>
      </div>
    </div>
  );
}
