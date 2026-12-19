export interface Photo {
  id: string;
  url: string;
  caption: string;
  active: boolean;
  width: number;
  height: number;
}

export interface Program {
  id: string;
  name: string;
  /** 0 = domingo … 6 = sábado */
  days: number[];
  start: string;
  end: string;
}

export interface Content {
  brand: {
    name: string;
    slogan: string;
    tagline: string;
    intro: string;
    site_url: string;
    logo_url: string;
    favicon_url: string;
  };
  colors: { primary: string; background: string; accent: string; surface: string };
  stream: { url: string; fallback_url: string; metadata_url: string; auto_cover: boolean };
  now_playing: { mode: 'auto' | 'manual'; title: string; artist: string; cover_url: string };
  carousel: { interval: number; photos: Photo[] };
  programs: Program[];
  schedule: { empty_text: string };
  about: { label: string; title: string; text: string };
  contact: {
    whatsapp_label: string;
    whatsapp_url: string;
    facebook_label: string;
    facebook_url: string;
    instagram_label: string;
    instagram_url: string;
  };
  footer: { note: string; show_admin_link: boolean };
}

export interface ServerMeta {
  title: string;
  artist: string;
  cover: string;
  source?: string;
}
