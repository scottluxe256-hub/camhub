import { motion, AnimatePresence } from 'framer-motion';

export interface PenjelasanData {
  title: string;
  fullDesc: string;
  image?: string;
}

interface PenjelasanModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: PenjelasanData | null;
  isDark?: boolean;
}

export default function PenjelasanModal({
  isOpen,
  onClose,
  data,
  isDark = true,
}: PenjelasanModalProps) {
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && data && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={`fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-5 ${
            isDark ? 'bg-black/75' : 'bg-black/60'
          }`}
          onClick={handleBackdropClick}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className={`relative flex max-h-[95vh] w-full max-w-lg flex-col overflow-hidden rounded-[2rem] shadow-2xl ${
              isDark
                ? 'border border-white/12 bg-[#100e0e] text-stone-100'
                : 'bg-white text-[#1c1917]'
            }`}
          >
            {/* Tombol Close */}
            <button
              onClick={onClose}
              aria-label="Tutup modal"
              className={`absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition ${
                data.image
                  ? 'bg-black/55 text-white hover:bg-black/75'
                  : isDark
                  ? 'border border-white/12 bg-white/10 text-stone-200 hover:bg-white/20'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              ✕
            </button>

            {/* Gambar Header */}
            {data.image && (
              <div className="relative h-40 w-full shrink-0 sm:h-56">
                <img src={data.image} alt={data.title} className="h-full w-full object-cover" />
                {isDark && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#100e0e] to-transparent" />
                )}
              </div>
            )}

            {/* Konten Text */}
            <div className="custom-scrollbar flex flex-1 flex-col overflow-y-auto p-6 sm:p-8">
              <h3
                className={`shrink-0 font-['Outfit',sans-serif] text-2xl font-black leading-tight ${
                  isDark ? 'text-stone-100' : 'text-[#1c1917]'
                }`}
              >
                {data.title}
              </h3>

              <div className="mt-4 flex-1">
                <p
                  className={`whitespace-pre-line text-sm font-medium leading-relaxed ${
                    isDark ? 'text-stone-300' : 'text-stone-600'
                  }`}
                >
                  {data.fullDesc}
                </p>
              </div>

              <button
                onClick={onClose}
                className="mt-8 w-full shrink-0 rounded-full bg-orange-600 py-3 text-sm font-extrabold text-white transition hover:bg-orange-500 active:scale-95"
              >
                Mengerti
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
