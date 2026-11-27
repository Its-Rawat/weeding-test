import { useEffect, useState } from "react";
import type { AppConfig } from "../types";
import { parseConfig, DEFAULT_CEREMONIES, DEFAULT_STORY_SLIDES, DEFAULT_PLAYLIST_TRACKS } from "../utils/configParser";

const DEFAULT_RAW: Record<string, string> = {
  BRIDE_NICKNAME: "Chandrika",
  GROOM_NICKNAME: "Xudong",
  BRIDE_FULLNAME: "Chandrika Rawat",
  GROOM_FULLNAME: "Xudong",
  BRIDE_PARENTS: "Beloved daughter of Mr. & Mrs. Rawat",
  GROOM_PARENTS: "Beloved son of Mr. & Mrs. Wang",
  BRIDE_INSTAGRAM: "",
  GROOM_INSTAGRAM: "",
  BRIDE_IMAGE: "/couple/formal_portrait.jpg",
  GROOM_IMAGE: "/couple/formal_portrait.jpg",
  VENUE_NAME: "The Club International",
  VENUE_ADDRESS: "The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)",
  VENUE_LAT: "28.5134",
  VENUE_LNG: "77.0275",
  AKAD_TITLE: "Wedding Ceremony",
  AKAD_DAY: "Monday",
  AKAD_DATE: "15 February 2027",
  AKAD_START: "15:00",
  AKAD_END: "22:00",
  AKAD_ISO_START: "2027-02-15T15:00:00+05:30",
  AKAD_ISO_END: "2027-02-15T22:00:00+05:30",
  TIME_MEHENDI: "4:00 PM onwards",
  TIME_HALDI: "9:00 AM onwards",
  TIME_WEDDING: "3:00 PM – 10:00 PM",
  HERO_IMAGE: "/couple/formal_portrait.jpg",
  HERO_CITY: "The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)",
  MUSIC_URL: "",
  RSVP_MAX_GUESTS: "10",
  BANK_ACCOUNTS: "[]",
  LOVE_STORY: "[]",
  GALLERY_IMAGES: "[]",
  TEXT_SALAM_OPENING: "Together with our families, we cordially invite you",
  TEXT_QUOTE_AR_RUM: "\"Two souls with but a single thought, two hearts that beat as one. In love, kindness, and devotion, we begin our new journey together.\"",
  TEXT_QUOTE_SOURCE: "A Celebration of Love & Unity",
  TEXT_INVITATION: "With immense joy and grateful hearts, we invite you to share in our happiness as we unite in marriage under the holy mandap.",
  TEXT_CLOSING: "Your blessings, presence, and prayers mean everything to us as we begin this beautiful chapter of our lives.",
  TEXT_SALAM_CLOSING: "With warm regards and heartfelt gratitude,",
  TEXT_SIGNATURE: "With Love & Gratitude,",
  TEXT_FAMILY: "",
  TEXT_GIFT_TITLE: "",
  TEXT_GIFT_DESC: "",
  CELEBRATIONS: JSON.stringify(DEFAULT_CEREMONIES),
  STORY_SLIDES: JSON.stringify(DEFAULT_STORY_SLIDES),
  PLAYLIST_TRACKS: JSON.stringify(DEFAULT_PLAYLIST_TRACKS),
};

export const DEFAULT_FALLBACK_CONFIG = parseConfig(DEFAULT_RAW);

let cache: { data: AppConfig; raw: Record<string, string> } | null = null;

export function useConfig() {
  const [config, setConfig] = useState<AppConfig | null>(
    cache ? cache.data : null
  );
  const [raw, setRaw] = useState<Record<string, string>>(
    cache ? cache.raw : DEFAULT_RAW
  );
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    if (cache) return;
    fetch("/api/config")
      .then((r) => r.json())
      .then((data: Record<string, string>) => {
        const parsed = parseConfig(data);
        cache = { data: parsed, raw: data };
        setConfig(parsed);
        setRaw(data);
        setLoading(false);
      })
      .catch(() => {
        const fallback = parseConfig(DEFAULT_RAW);
        setConfig(fallback);
        setLoading(false);
      });
  }, []);

  return { config, raw, loading };
}

export function invalidateConfigCache() {
  cache = null;
}
