export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          nama_lengkap: string | null
          nis: string | null
          kelas: string | null
          role: 'siswa' | 'admin'
          admin_pin: string | null
          foto_url: string | null
          foto_public_id: string | null
          is_hold: boolean
          admin_note: string
        }
        Insert: {
          id: string
          nama_lengkap?: string | null
          nis?: string | null
          kelas?: string | null
          role?: 'siswa' | 'admin'
          admin_pin?: string | null
          foto_url?: string | null
          foto_public_id?: string | null
          is_hold?: boolean
          admin_note?: string
        }
        Update: {
          id?: string
          nama_lengkap?: string | null
          nis?: string | null
          kelas?: string | null
          role?: 'siswa' | 'admin'
          admin_pin?: string | null
          foto_url?: string | null
          foto_public_id?: string | null
          is_hold?: boolean
          admin_note?: string
        }
        Relationships: []
      }
      cameras: {
        Row: {
          id: string
          nama_barang: string
          tipe: string | null
          kode_inventaris: string
          kondisi: string | null
          status: 'Tersedia' | 'Dipinjam' | 'Maintenance'
          stok: number
          isi_paket: string[] | null
          image_url: string | null
          image_public_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          nama_barang: string
          tipe?: string | null
          kode_inventaris: string
          kondisi?: string | null
          status?: 'Tersedia' | 'Dipinjam' | 'Maintenance'
          stok?: number
          isi_paket?: string[] | null
          image_url?: string | null
          image_public_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          nama_barang?: string
          tipe?: string | null
          kode_inventaris?: string
          kondisi?: string | null
          status?: 'Tersedia' | 'Dipinjam' | 'Maintenance'
          stok?: number
          isi_paket?: string[] | null
          image_url?: string | null
          image_public_id?: string | null
          created_at?: string
        }
        Relationships: []
      }
      borrow_requests: {
        Row: {
          id: string
          user_id: string
          camera_id: string
          tanggal_pinjam: string
          jam_mulai: string
          jam_selesai: string
          rencana_kembali: string
          tanggal_dikembalikan: string | null
          alasan_pinjam: string
          status_request: 'Pending' | 'Approved' | 'Rejected' | 'Returned'
          catatan_admin: string | null
          notif_10m_sent: boolean
          notif_expired_sent: boolean
          notif_final_warning_sent: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          camera_id: string
          tanggal_pinjam: string
          jam_mulai: string
          jam_selesai: string
          rencana_kembali: string
          tanggal_dikembalikan?: string | null
          alasan_pinjam: string
          status_request?: 'Pending' | 'Approved' | 'Rejected' | 'Returned'
          catatan_admin?: string | null
          notif_10m_sent?: boolean
          notif_expired_sent?: boolean
          notif_final_warning_sent?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          camera_id?: string
          tanggal_pinjam?: string
          jam_mulai?: string
          jam_selesai?: string
          rencana_kembali?: string
          tanggal_dikembalikan?: string | null
          alasan_pinjam?: string
          status_request?: 'Pending' | 'Approved' | 'Rejected' | 'Returned'
          catatan_admin?: string | null
          notif_10m_sent?: boolean
          notif_expired_sent?: boolean
          notif_final_warning_sent?: boolean
          created_at?: string
        }
        Relationships: []
      }
      feedbacks: {
        Row: {
          id: string
          user_id: string
          pesan: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          pesan: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          pesan?: string
          created_at?: string
        }
        Relationships: []
      }
      studio_settings: {
        Row: {
          id: number
          jam_buka: string
          jam_tutup: string
          istirahat_mulai: string
          istirahat_selesai: string
          tutup_sementara_tanggal: string | null
          alasan_tutup: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: number
          jam_buka?: string
          jam_tutup?: string
          istirahat_mulai?: string
          istirahat_selesai?: string
          tutup_sementara_tanggal?: string | null
          alasan_tutup?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          jam_buka?: string
          jam_tutup?: string
          istirahat_mulai?: string
          istirahat_selesai?: string
          tutup_sementara_tanggal?: string | null
          alasan_tutup?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_user_account: {
        Args: Record<string, never>
        Returns: undefined
      }
      check_auth_provider: {
        Args: {
          p_email: string
        }
        Returns: string
      }
      is_studio_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type ProfileItem = Database['public']['Tables']['profiles']['Row'];
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export type CameraItem = Database['public']['Tables']['cameras']['Row'];
export type CameraInsert = Database['public']['Tables']['cameras']['Insert'];
export type CameraUpdate = Database['public']['Tables']['cameras']['Update'];

export type BorrowRequestItem = Database['public']['Tables']['borrow_requests']['Row'];
export type BorrowRequestInsert = Database['public']['Tables']['borrow_requests']['Insert'];
export type BorrowRequestUpdate = Database['public']['Tables']['borrow_requests']['Update'];

export type FeedbackItem = Database['public']['Tables']['feedbacks']['Row'];
export type StudioSettingItem = Database['public']['Tables']['studio_settings']['Row'];
