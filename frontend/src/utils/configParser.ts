import type { AppConfig, CelebrationEvent, StorySlide, TrackItem } from "../types";

export const DEFAULT_CEREMONIES: CelebrationEvent[] = [
  {
    id: 1,
    key: "MEHENDI",
    title: "Mehendi Ceremony",
    subtitle: "Henna, folk music & celebration",
    dayDate: "Sunday, 14 February 2027",
    time: "4:00 PM onwards",
    venueName: "The Club International",
    venueAddress: "The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)",
    dressCode: "Vibrant Mehndi Greens & Pastel Florals",
    desc: "Welcoming our beloved guests as Chandrika adorns bridal henna, accompanied by live folk rhythms and festive celebrations.",
    illustration: "🌿",
    startIso: "2027-02-14T16:00:00+05:30",
    endIso: "2027-02-14T21:00:00+05:30",
  },
  {
    id: 2,
    key: "HALDI",
    title: "Haldi Ceremony",
    subtitle: "A splash of sunshine, laughter & turmeric blessings",
    dayDate: "Monday, 15 February 2027",
    time: "9:00 AM onwards",
    venueName: "The Club International",
    venueAddress: "The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)",
    dressCode: "Sunny Yellows, Ochre & Marigold Orange",
    desc: "An auspicious ceremony of turmeric paste blessings for Chandrika & Xudong, accompanied by joyful rhythms and floral showers.",
    illustration: "🌼",
    startIso: "2027-02-15T09:00:00+05:30",
    endIso: "2027-02-15T12:30:00+05:30",
  },
  {
    id: 3,
    key: "WEDDING",
    title: "Wedding Ceremony",
    subtitle: "The auspicious vows of love under the grand mandap",
    dayDate: "Monday, 15 February 2027",
    time: "3:00 PM – 10:00 PM",
    venueName: "The Club International",
    venueAddress: "The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)",
    dressCode: "Traditional Banarasi Silks & Regal Sherwanis",
    desc: "From 3:00 PM onwards till 10:00 PM at The Club International — celebrating our wedding vows with family and friends.",
    illustration: "👑",
    startIso: "2027-02-15T15:00:00+05:30",
    endIso: "2027-02-15T22:00:00+05:30",
  },
];

export const DEFAULT_STORY_SLIDES: StorySlide[] = [
  {
    image: "/couple/snow_winter.jpg",
    chapter: "",
    title: "Chandrika & Xudong",
    subtitle: "Moments in Love",
    caption: "",
  },
  {
    image: "/couple/tuktuk_candid.jpg",
    chapter: "",
    title: "Chandrika & Xudong",
    subtitle: "Moments in Love",
    caption: "",
  },
  {
    image: "/couple/travel_fun.jpg",
    chapter: "",
    title: "Chandrika & Xudong",
    subtitle: "Moments in Love",
    caption: "",
  },
  {
    image: "/couple/proposal_story.jpg",
    chapter: "",
    title: "Chandrika & Xudong",
    subtitle: "Moments in Love",
    caption: "",
  },
  {
    image: "/couple/ring_reveal.jpg",
    chapter: "",
    title: "Chandrika & Xudong",
    subtitle: "Moments in Love",
    caption: "",
  },
  {
    image: "/couple/formal_portrait.jpg",
    chapter: "",
    title: "Chandrika & Xudong",
    subtitle: "14 & 15 February 2027",
    caption: "",
  },
];

export const DEFAULT_PLAYLIST_TRACKS: TrackItem[] = [
  {
    id: "track-1",
    title: "Kudmayi • Royal Symphony",
    shortLabel: "Kudmayi • Royal Symphony",
    artist: "Shahid Mallya • Traditional Sitar",
    poster: "/couple/formal_portrait.jpg",
    src: "https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3",
    mainColor: "#D4AF37",
    tag: "Formal Portrait",
  },
  {
    id: "track-2",
    title: "Din Shagna Da • Bridal Walk",
    shortLabel: "Din Shagna Da • Bridal Walk",
    artist: "Jasleen Royal • Shenai Melody",
    poster: "/couple/proposal_story.jpg",
    src: "https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3",
    mainColor: "#8C1D24",
    tag: "Forever Together",
  },
  {
    id: "track-3",
    title: "Kesariya • Sacred Promise",
    shortLabel: "Kesariya • Sacred Promise",
    artist: "Arijit Singh • Flute & Acoustic",
    poster: "/couple/ring_reveal.jpg",
    src: "https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3",
    mainColor: "#B38E38",
    tag: "Starlight Night",
  },
  {
    id: "track-4",
    title: "Mast Magan • Wanderlust",
    shortLabel: "Mast Magan • Wanderlust",
    artist: "Arijit Singh • Rhythmic Tabla",
    poster: "/couple/travel_fun.jpg",
    src: "https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3",
    mainColor: "#D9822B",
    tag: "Travel Memories",
  },
  {
    id: "track-5",
    title: "Tum Se Hi • Snowy Pines",
    shortLabel: "Tum Se Hi • Snowy Pines",
    artist: "Mohit Chauhan • Serene Chords",
    poster: "/couple/snow_winter.jpg",
    src: "https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3",
    mainColor: "#3B82F6",
    tag: "Winter Trails",
  },
  {
    id: "track-6",
    title: "Gallan Goodiyaan • Street Joy",
    shortLabel: "Gallan Goodiyaan • Street Joy",
    artist: "Shankar Mahadevan • Dhol Folk",
    poster: "/couple/tuktuk_candid.jpg",
    src: "https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3",
    mainColor: "#E11D48",
    tag: "Candid Moments",
  },
];

export function parseConfig(raw: Record<string, string>): AppConfig {
  const parseJson = <T>(str: string | undefined, fallback: T): T => {
    if (!str) return fallback;
    try {
      return JSON.parse(str) as T;
    } catch {
      return fallback;
    }
  };

  const ceremonyTimings = {
    baraat: raw.TIME_BARAAT || "",
    wedding: raw.TIME_WEDDING || "3:00 PM – 10:00 PM",
    haldi: raw.TIME_HALDI || "9:00 AM onwards",
    mehendi: raw.TIME_MEHENDI || "4:00 PM onwards",
  };

  const parsedCeremonies = parseJson<CelebrationEvent[]>(raw.CELEBRATIONS, DEFAULT_CEREMONIES);
  const baseCeremonies =
    Array.isArray(parsedCeremonies) && parsedCeremonies.length > 0
      ? parsedCeremonies
      : DEFAULT_CEREMONIES;

  const sharedVenueName = raw.VENUE_NAME || "The Club International";
  const sharedVenueAddress =
    raw.VENUE_ADDRESS ||
    "The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)";

  const celebrations = baseCeremonies.map((c) => {
    const upper = (c.key || c.title || "").toUpperCase();
    if (upper.includes("MEH")) {
      return {
        ...c,
        venueName: sharedVenueName,
        venueAddress: sharedVenueAddress,
        time: ceremonyTimings.mehendi,
      };
    }
    if (upper.includes("HALD")) {
      return {
        ...c,
        venueName: sharedVenueName,
        venueAddress: sharedVenueAddress,
        time: ceremonyTimings.haldi,
      };
    }
    if (upper.includes("WED")) {
      return {
        ...c,
        venueName: sharedVenueName,
        venueAddress: sharedVenueAddress,
        time: ceremonyTimings.wedding,
        startIso: raw.AKAD_ISO_START || "2027-02-15T15:00:00+05:30",
        endIso: raw.AKAD_ISO_END || "2027-02-15T22:00:00+05:30",
      };
    }
    return {
      ...c,
      venueName: sharedVenueName,
      venueAddress: sharedVenueAddress,
    };
  });

  const parsedSlides = parseJson<StorySlide[]>(raw.STORY_SLIDES, DEFAULT_STORY_SLIDES);
  const storySlides =
    Array.isArray(parsedSlides) && parsedSlides.length > 0
      ? parsedSlides
      : DEFAULT_STORY_SLIDES;

  const parsedTracks = parseJson<TrackItem[]>(raw.PLAYLIST_TRACKS, DEFAULT_PLAYLIST_TRACKS);
  const playlistTracks =
    Array.isArray(parsedTracks) && parsedTracks.length > 0
      ? parsedTracks
      : DEFAULT_PLAYLIST_TRACKS;

  return {
    couple: {
      bride: {
        name: raw.BRIDE_NICKNAME ?? "Bride",
        fullName: raw.BRIDE_FULLNAME ?? "Bride",
        parents: raw.BRIDE_PARENTS ?? "",
        instagram: raw.BRIDE_INSTAGRAM ?? "",
        image: raw.BRIDE_IMAGE ?? "https://placehold.co/600x800",
      },
      groom: {
        name: raw.GROOM_NICKNAME ?? "Groom",
        fullName: raw.GROOM_FULLNAME ?? "Groom",
        parents: raw.GROOM_PARENTS ?? "",
        instagram: raw.GROOM_INSTAGRAM ?? "",
        image: raw.GROOM_IMAGE ?? "https://placehold.co/600x800",
      },
    },
    venue: {
      name: sharedVenueName,
      address: sharedVenueAddress,
      latitude: parseFloat(raw.VENUE_LAT ?? "0"),
      longitude: parseFloat(raw.VENUE_LNG ?? "0"),
    },
    events: {
      akad: {
        title: raw.AKAD_TITLE ?? "Wedding Ceremony",
        day: raw.AKAD_DAY ?? "",
        date: raw.AKAD_DATE ?? "",
        startTime: raw.AKAD_START ?? "",
        endTime: raw.AKAD_END ?? "",
        startDateTime: new Date(raw.AKAD_ISO_START ?? "2027-02-15T15:00:00+05:30"),
        endDateTime: new Date(raw.AKAD_ISO_END ?? "2027-02-15T22:00:00+05:30"),
      },
      resepsi: {
        title: raw.RESEPSI_TITLE ?? "Reception",
        day: raw.RESEPSI_DAY ?? "",
        date: raw.RESEPSI_DATE ?? "",
        startTime: raw.RESEPSI_START ?? "",
        endTime: raw.RESEPSI_END ?? "",
        startDateTime: new Date(raw.RESEPSI_ISO_START ?? "2027-02-15T15:00:00+05:30"),
        endDateTime: new Date(raw.RESEPSI_ISO_END ?? "2027-02-15T22:00:00+05:30"),
      },
    },
    hero: {
      image: raw.HERO_IMAGE ?? "",
      city: raw.HERO_CITY ?? "",
    },
    music: {
      url: raw.MUSIC_URL ?? "",
    },
    rsvp: {
      maxGuests: parseInt(raw.RSVP_MAX_GUESTS ?? "10", 10),
    },
    bankAccounts: parseJson(raw.BANK_ACCOUNTS, []),
    loveStory: parseJson(raw.LOVE_STORY, []),
    galleryImages: parseJson(raw.GALLERY_IMAGES, []),
    text: {
      opening: {
        salam: raw.TEXT_SALAM_OPENING ?? "",
      },
      quote: {
        ar_rum: raw.TEXT_QUOTE_AR_RUM ?? "",
        source: raw.TEXT_QUOTE_SOURCE ?? "",
      },
      invitation: raw.TEXT_INVITATION ?? "",
      closing: {
        text: raw.TEXT_CLOSING ?? "",
        salam: raw.TEXT_SALAM_CLOSING ?? "",
        signature: raw.TEXT_SIGNATURE ?? "",
        family: raw.TEXT_FAMILY ?? "",
      },
      gift: {
        title: raw.TEXT_GIFT_TITLE ?? "",
        desc: raw.TEXT_GIFT_DESC ?? "",
      },
    },
    telegram: {
      botToken: raw.TELEGRAM_BOT_TOKEN ?? "",
      chatId: raw.TELEGRAM_CHAT_ID ?? "",
    },
    celebrations,
    storySlides,
    playlistTracks,
    ceremonyTimings,
  };
}
