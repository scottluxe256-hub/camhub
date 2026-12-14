export interface Env {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  ONESIGNAL_APP_ID: string;
  ONESIGNAL_REST_API_KEY: string;
}

export default {
  // Dipanggil oleh Cron Trigger setiap 1 menit
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(processCamHubReminders(env));
  },

  // Untuk pengetesan manual lewat browser / curl
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const summary = await processCamHubReminders(env);
    return new Response(summary, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  },
};

async function processCamHubReminders(env: Env): Promise<string> {
  // 1. Ambil waktu saat ini di WIB (UTC+7)
  const WIB_OFFSET = 7 * 60 * 60 * 1000;
  const nowWIB = new Date(Date.now() + WIB_OFFSET);
  const currentTotalMins = nowWIB.getUTCHours() * 60 + nowWIB.getUTCMinutes();
  const todayWIB = nowWIB.toISOString().slice(0, 10);

  // 2. Query Supabase:
  // - Pakai or=(notif_final_warning_sent.eq.false,notif_final_warning_sent.is.null) agar nilai NULL tetap terbaca
  // - Tambahkan status Terlambat/Overdue jika sewaktu-waktu status otomatis berubah saat lewat jam
  const supabaseUrl =
    `${env.SUPABASE_URL}/rest/v1/borrow_requests` +
    `?select=id,user_id,jam_selesai,status_request,notif_10m_sent,notif_expired_sent,notif_final_warning_sent,cameras(nama_barang)` +
    `&tanggal_pinjam=eq.${todayWIB}` +
    `&status_request=in.(Approved,Dipinjam,Terlambat,Overdue)` +
    `&or=(notif_final_warning_sent.eq.false,notif_final_warning_sent.is.null)`;

  const reqResponse = await fetch(supabaseUrl, {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
  });

  if (!reqResponse.ok) {
    const errText = await reqResponse.text();
    console.error("Gagal query Supabase:", reqResponse.status, errText);
    return `Error Supabase (${reqResponse.status}): ${errText}`;
  }

  const requests = (await reqResponse.json()) as any[];

  if (!Array.isArray(requests) || requests.length === 0) {
    const msg = `[${todayWIB} ${String(nowWIB.getUTCHours()).padStart(2, "0")}:${String(nowWIB.getUTCMinutes()).padStart(2, "0")} WIB] Tidak ada peminjaman aktif yang perlu dinotifikasi.`;
    console.log(msg);
    return msg;
  }

  console.log(`Mengecek ${requests.length} data peminjaman aktif...`);

  const updated10mIds: string[] = [];
  const updatedExpiredIds: string[] = [];
  const updatedFinalIds: string[] = [];

  // 3. Cek masing-masing sisa waktu peminjaman
  for (const req of requests) {
    if (!req.jam_selesai) continue;

    const [endHour, endMin] = req.jam_selesai.split(":").map(Number);
    const endTotalMins = endHour * 60 + endMin;
    const diffMins = endTotalMins - currentTotalMins;
    const namaAlat = req.cameras?.nama_barang || "Alat Lab";

    console.log(
      `ID=${req.id} | Status=${req.status_request} | Selesai=${req.jam_selesai} | Sisa=${diffMins}m | Flags=[10m:${req.notif_10m_sent}, exp:${req.notif_expired_sent}, final:${req.notif_final_warning_sent}]`
    );

    // KONDISI A: H-10 Menit (Sisa 1 s/d 10 menit)
    if (diffMins <= 10 && diffMins > 0 && !req.notif_10m_sent) {
      const sent = await sendPushNotification(
        env,
        req.user_id,
        `${req.id}_10m`,
        "Waktu Hampir Habis! ⏳",
        `Peminjaman ${namaAlat} tersisa ${diffMins} menit lagi. Harap bersiap untuk mengembalikan.`
      );
      if (sent) updated10mIds.push(req.id);
    }
    // KONDISI B: Waktu Habis (0 s/d telat 9 menit)
    else if (diffMins <= 0 && diffMins > -10 && !req.notif_expired_sent) {
      const sent = await sendPushNotification(
        env,
        req.user_id,
        `${req.id}_expired`,
        "Waktu Habis! 🚨",
        `Batas waktu peminjaman ${namaAlat} sudah habis. Segera kembalikan ke Lab sekarang!`
      );
      if (sent) updatedExpiredIds.push(req.id);
    }
    // KONDISI C: Telat >= 10 Menit (Peringatan Sanksi)
    else if (diffMins <= -10 && !req.notif_final_warning_sent) {
      const sent = await sendPushNotification(
        env,
        req.user_id,
        `${req.id}_final`,
        "PERINGATAN SANKSI! ❌",
        `Kamu sudah telat lebih dari 10 menit mengembalikan ${namaAlat}. Segera lapor ke admin sebelum dikenakan sanksi/denda!`
      );
      if (sent) updatedFinalIds.push(req.id);
    }
  }

  // 4. Update status reminder di Supabase
  if (updated10mIds.length > 0) {
    await updateSupabaseFlags(env, updated10mIds, { notif_10m_sent: true });
    console.log(`${updated10mIds.length} notif pengingat 10 menit terkirim.`);
  }

  if (updatedExpiredIds.length > 0) {
    await updateSupabaseFlags(env, updatedExpiredIds, {
      notif_expired_sent: true,
      notif_10m_sent: true,
    });
    console.log(`${updatedExpiredIds.length} notif waktu habis terkirim.`);
  }

  if (updatedFinalIds.length > 0) {
    await updateSupabaseFlags(env, updatedFinalIds, {
      notif_final_warning_sent: true,
      notif_expired_sent: true,
      notif_10m_sent: true,
    });
    console.log(`${updatedFinalIds.length} notif peringatan sanksi terkirim.`);
  }

  return `Selesai cek ${requests.length} data. Terkirim -> 10m: ${updated10mIds.length}, habis: ${updatedExpiredIds.length}, sanksi: ${updatedFinalIds.length}`;
}

// === FUNGSI BANTUAN ===

async function sendPushNotification(
  env: Env,
  userId: string,
  collapseId: string,
  title: string,
  message: string
): Promise<boolean> {
  const payload = {
    app_id: env.ONESIGNAL_APP_ID,
    include_aliases: {
      external_id: [userId],
    },
    target_channel: "push",
    collapse_id: collapseId, // Bedakan ID tiap tahap supaya Android tidak menimpa/menahan notif baru
    headings: { en: title },
    contents: { en: message },
    android_accent_color: "FFF26500",
    priority: 10,
    ttl: 3600,
  };

  const osResponse = await fetch("https://onesignal.com/api/v1/notifications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${env.ONESIGNAL_REST_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  const osResult = await osResponse.text();
  if (!osResponse.ok) {
    console.error(`Gagal kirim OneSignal (${collapseId}) ke ${userId}:`, osResult);
    return false;
  }

  console.log(`Sukses OneSignal (${collapseId}) ke ${userId}:`, osResult);
  return true;
}

async function updateSupabaseFlags(env: Env, ids: string[], data: Record<string, boolean>) {
  const updateUrl = `${env.SUPABASE_URL}/rest/v1/borrow_requests?id=in.(${ids.join(",")})`;
  const response = await fetch(updateUrl, {
    method: "PATCH",
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    console.error(`Gagal update Supabase untuk IDs ${ids.join(",")}:`, await response.text());
  }
}
