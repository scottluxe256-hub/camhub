export default function AdminDashboard() {
    return (
        <div className="relative isolate min-h-screen w-full text-stone-900">
            {/* Background Default Light (.avif) */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
                style={{
                    backgroundImage: "url('/bg-studio-light.avif')",
                }}
            />

            {/* Area Konten Utama (di atas background) */}
            <div className="relative z-10 min-h-screen w-full">
                {/* Komponen dashboard akan dipasang di sini */}
            </div>
        </div>
    );
}