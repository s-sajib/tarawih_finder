export type TarawihType = "surah" | "khatam" | "both";

export interface Mosque {
  id: string;
  name: string;
  name_bn: string | null;
  address: string;
  area: string;
  city: string;
  latitude: number;
  longitude: number;
  tarawih_type: TarawihType;
  qari_name: string | null;
  notes: string | null;
  photo_url: string | null;
  submitted_by: string | null;
  contact_number: string | null;
  is_approved: boolean;
  created_at: string;
}

export interface MosqueInsert {
  name: string;
  name_bn?: string;
  address: string;
  area: string;
  city: string;
  latitude: number;
  longitude: number;
  tarawih_type: TarawihType;
  qari_name?: string;
  notes?: string;
  photo_url?: string;
  submitted_by?: string;
  contact_number?: string;
}
