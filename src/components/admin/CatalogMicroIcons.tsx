import type { CameraStatus } from '../../logics/inventory';

/**
 * Ikon mikro duotone 12px untuk kode unit (PKT-002, CAM-001, LNS-001, ACC-001)
 */
export function InventoryCodeMicroIcon({
    code,
    tipe,
    className = 'h-3 w-3 shrink-0',
}: {
    code?: string;
    tipe?: string;
    className?: string;
}) {
    const normalizedCode = (code || '').trim().toUpperCase();
    const normalizedType = (tipe || '').trim().toLowerCase();

    // PKT-xxx / Paket Bundling
    if (
        normalizedCode.startsWith('PKT') ||
        normalizedType.includes('paket') ||
        normalizedType.includes('bundling')
    ) {
        return (
            <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <rect
                    x="2"
                    y="3.8"
                    width="12"
                    height="9.4"
                    rx="2.3"
                    fill="currentColor"
                    fillOpacity="0.2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
                <path
                    d="M5.6 3.8V2.6C5.6 2.15 5.95 1.8 6.4 1.8H9.6C10.05 1.8 10.4 2.15 10.4 2.6V3.8"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                />
                <circle
                    cx="8"
                    cy="8.6"
                    r="2.1"
                    stroke="currentColor"
                    strokeWidth="1.45"
                />
                <path
                    d="M2.3 6.8H5.4M10.6 6.8H13.7"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                />
            </svg>
        );
    }

    // LNS-xxx / Lensa
    if (normalizedCode.startsWith('LNS') || normalizedType.includes('lensa')) {
        return (
            <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <circle
                    cx="8"
                    cy="8"
                    r="5.8"
                    fill="currentColor"
                    fillOpacity="0.18"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
                <circle
                    cx="8"
                    cy="8"
                    r="2.4"
                    stroke="currentColor"
                    strokeWidth="1.4"
                />
                <path
                    d="M8 2.3L9.7 5.5M13.6 8L10.4 9.7M8 13.7L6.3 10.5M2.4 8L5.6 6.3"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                />
            </svg>
        );
    }

    // ACC-xxx / Aksesoris
    if (
        normalizedCode.startsWith('ACC') ||
        normalizedType.includes('aksesoris') ||
        normalizedType.includes('audio') ||
        normalizedType.includes('lighting')
    ) {
        return (
            <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <path
                    d="M8 1.8L13.4 4.9V11.1L8 14.2L2.6 11.1V4.9L8 1.8Z"
                    fill="currentColor"
                    fillOpacity="0.18"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                />
                <circle
                    cx="8"
                    cy="8"
                    r="2"
                    stroke="currentColor"
                    strokeWidth="1.45"
                />
            </svg>
        );
    }

    // Default CAM-xxx / Kamera
    return (
        <svg
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <path
                d="M2.1 5.5C2.1 4.62 2.82 3.9 3.7 3.9H5L6.1 2.4H9.9L11 3.9H12.3C13.18 3.9 13.9 4.62 13.9 5.5V11.6C13.9 12.48 13.18 13.2 12.3 13.2H3.7C2.82 13.2 2.1 12.48 2.1 11.6V5.5Z"
                fill="currentColor"
                fillOpacity="0.18"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <circle
                cx="8"
                cy="8.6"
                r="2.35"
                stroke="currentColor"
                strokeWidth="1.45"
            />
            <circle cx="11.7" cy="5.8" r="0.75" fill="currentColor" />
        </svg>
    );
}

/**
 * Ikon mikro status 12px: Tersedia, Dipinjam, Maintenance
 */
export function StatusMicroIcon({
    status,
    className = 'h-3 w-3 shrink-0',
}: {
    status: CameraStatus | string;
    className?: string;
}) {
    if (status === 'Maintenance') {
        return (
            <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <path
                    d="M10.4 2.3C8.8 2.1 7.3 3.1 6.9 4.6C6.7 5.3 6.8 6.1 7.1 6.7L2.7 11.1C2.1 11.7 2.1 12.7 2.7 13.3C3.3 13.9 4.3 13.9 4.9 13.3L9.3 8.9C9.9 9.2 10.7 9.3 11.4 9.1C12.9 8.7 13.9 7.2 13.7 5.6L11.6 7.7L9.8 7.2L9.3 5.4L11.4 3.3C11.1 2.7 10.8 2.4 10.4 2.3Z"
                    fill="currentColor"
                    fillOpacity="0.2"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        );
    }

    if (status === 'Dipinjam') {
        return (
            <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <rect
                    x="2.2"
                    y="2.2"
                    width="11.6"
                    height="11.6"
                    rx="3.2"
                    fill="currentColor"
                    fillOpacity="0.2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
                <path
                    d="M5.5 10.5L10.5 5.5M10.5 5.5H6.4M10.5 5.5V9.6"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        );
    }

    // Tersedia
    return (
        <svg
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <circle
                cx="8"
                cy="8"
                r="5.8"
                fill="currentColor"
                fillOpacity="0.2"
                stroke="currentColor"
                strokeWidth="1.5"
            />
            <path
                d="M5.3 8.1L7.1 9.9L10.8 6.1"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/**
 * Kode unit murni ikon + teks tanpa kapsul (contoh: PKT-002 / CAM-001)
 */
export function InventoryCodeBadge({
    code,
    tipe,
    isDark,
}: {
    code: string;
    tipe?: string;
    isDark: boolean;
}) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 font-['Space_Grotesk',sans-serif] text-[11px] font-bold tracking-wide uppercase ${
                isDark ? 'text-orange-400' : 'text-orange-600'
            }`}
        >
            <InventoryCodeMicroIcon
                code={code}
                tipe={tipe}
                className="h-3 w-3 shrink-0"
            />
            <span>{code}</span>
        </span>
    );
}

/**
 * Status unit murni ikon + teks tanpa kapsul (Tersedia / Dipinjam / Maintenance)
 */
export function CameraStatusBadge({
    status,
    isDark,
}: {
    status: CameraStatus | string;
    isDark: boolean;
}) {
    const colorClass =
        status === 'Dipinjam'
            ? isDark
                ? 'text-orange-400'
                : 'text-orange-600'
            : status === 'Maintenance'
              ? isDark
                  ? 'text-amber-400'
                  : 'text-amber-600'
              : isDark
                ? 'text-emerald-400'
                : 'text-emerald-600';

    return (
        <span
            className={`inline-flex items-center gap-1 text-[11px] font-bold ${colorClass}`}
        >
            <StatusMicroIcon status={status} className="h-3 w-3 shrink-0" />
            <span>{status}</span>
        </span>
    );
}
