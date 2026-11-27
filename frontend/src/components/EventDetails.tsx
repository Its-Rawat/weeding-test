import React from "react";
import type { AppConfig, CelebrationEvent } from "../types";
import { DEFAULT_CEREMONIES } from "../utils/configParser";
import { generateGoogleCalendarUrl } from "../utils/calendarUtils";
import { ChevronDown, MapPin, CalendarPlus } from "lucide-react";

interface EventDetailsProps {
  config: AppConfig;
  allowedEvents?: string[] | null;
  guestName?: string | null;
}

const normalizeEvent = (e: string): string => {
  const upper = e.trim().toUpperCase();
  if (upper.includes("MEH")) return "MEHENDI";
  if (upper.includes("HALD")) return "HALDI";
  if (upper.includes("WED") || upper.includes("PHERA") || upper.includes("BARAAT")) return "WEDDING";
  return upper;
};

const EventDetails: React.FC<EventDetailsProps> = ({ config, allowedEvents, guestName }) => {
  const ceremonies: CelebrationEvent[] =
    config.celebrations && config.celebrations.length > 0
      ? config.celebrations
      : DEFAULT_CEREMONIES;

  const normalizedAllowed =
    allowedEvents && allowedEvents.length > 0
      ? allowedEvents.map(normalizeEvent)
      : null;

  // Preserve guest-specific filtering if a personalized token restricts functions
  const displayCeremonies =
    normalizedAllowed && normalizedAllowed.length > 0
      ? ceremonies.filter((c) => normalizedAllowed.includes(c.key))
      : ceremonies;

  const venueName = config.venue?.name?.trim() || "The Club International";
  const venueAddress =
    config.venue?.address?.trim() ||
    "The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon";

  const handleAddToCalendar = (evt: CelebrationEvent, title: string, description: string) => {
    const calendarEvent = {
      title: `Chandrika & Xudong Wedding: ${title}`,
      description: `${description}\nVenue: ${venueName}`,
      location: `${venueName}, ${venueAddress}`,
      startTime: new Date(evt.startIso),
      endTime: new Date(evt.endIso),
    };
    window.open(generateGoogleCalendarUrl(calendarEvent), "_blank");
  };

  return (
    <div id="event" className="relative select-none">
      {displayCeremonies.map((evt, index) => {
        const upperKey = (evt.key || evt.title || "").toUpperCase();
        const isMehendi = upperKey.includes("MEH");
        const isHaldi = upperKey.includes("HAL");
        const isWedding = upperKey.includes("WED");

        const pageId = isMehendi
          ? "event-mehendi"
          : isHaldi
          ? "event-haldi"
          : isWedding
          ? "event-wedding"
          : `event-${evt.id}`;

        const ceremonyShortTitle = isWedding ? "Wedding" : isHaldi ? "Haldi" : "Mehendi";
        const ceremonySubtitle = isWedding
          ? "Wedding Nuptials & Celebration"
          : isHaldi
          ? "Turmeric Blessings & Sunshine"
          : "Henna, Folk Music & Celebration";

        const badgeLabel = isMehendi
          ? "🌿 Celebration 01 • Mehendi"
          : isHaldi
          ? "🌼 Celebration 02 • Haldi"
          : "👑 Celebration 03 • Wedding Ceremony";

        const timingText = isMehendi
          ? config.ceremonyTimings?.mehendi || evt.time || "4:00 PM onwards"
          : isHaldi
          ? config.ceremonyTimings?.haldi || evt.time || "9:00 AM onwards"
          : config.ceremonyTimings?.wedding || evt.time || "3:00 PM – 10:00 PM";

        const timingDetail = isWedding
          ? "From 3:00 PM onwards till 10:00 PM"
          : evt.dayDate;

        const bgClass = isMehendi
          ? "bg-gradient-to-b from-[#FAF5EB] via-[#FFF9FA] to-[#FAF5EB] dark:from-[#151111] dark:via-[#22151B] dark:to-[#151111]"
          : isHaldi
          ? "bg-gradient-to-b from-[#FAF5EB] via-[#FFFDF2] to-[#FAF5EB] dark:from-[#151111] dark:via-[#231B12] dark:to-[#151111]"
          : "bg-gradient-to-b from-[#FAF5EB] via-[#FFF8F6] to-[#FAF5EB] dark:from-[#151111] dark:via-[#261416] dark:to-[#151111]";

        const accentColor = isHaldi
          ? "text-[#D97706] dark:text-[#FBBF24]"
          : isMehendi
          ? "text-[#DB2777] dark:text-[#F472B6]"
          : "text-[#8C1D24] dark:text-[#FB7185]";

        const badgeStyle = isHaldi
          ? "border-amber-300/70 bg-amber-50/90 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-500/30"
          : isMehendi
          ? "border-pink-200/80 bg-pink-50/80 text-[#9D174D] dark:bg-pink-950/40 dark:text-pink-200 dark:border-pink-500/30"
          : "border-[#D4AF37]/60 bg-white/90 text-[#8C1D24] dark:bg-red-950/40 dark:text-rose-200 dark:border-amber-400/30";

        const nextTargetId =
          index < displayCeremonies.length - 1
            ? (() => {
                const next = displayCeremonies[index + 1];
                const u = (next.key || next.title || "").toUpperCase();
                if (u.includes("MEH")) return "event-mehendi";
                if (u.includes("HAL")) return "event-haldi";
                if (u.includes("WED")) return "event-wedding";
                return `event-${next.id}`;
              })()
            : "rsvp";

        const nextLabel =
          index < displayCeremonies.length - 1
            ? `Next: ${
                (displayCeremonies[index + 1].key || "").includes("HAL")
                  ? "Haldi"
                  : (displayCeremonies[index + 1].key || "").includes("WED")
                  ? "Wedding"
                  : displayCeremonies[index + 1].title
              }`
            : "Confirm Your RSVP";

        return (
          <section
            key={evt.id}
            id={pageId}
            className={`relative min-h-[82svh] sm:min-h-[88svh] flex flex-col items-center justify-center py-16 sm:py-24 px-5 sm:px-8 border-t border-[#D4AF37]/25 transition-colors duration-700 overflow-hidden ${bgClass}`}
          >
            {/* Soft Ambient Radial Glow matching the celebration */}
            <div
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] sm:w-[540px] h-[360px] sm:h-[540px] rounded-full opacity-55"
              style={{
                background: isHaldi
                  ? "radial-gradient(circle, rgba(251,191,36,0.16) 0%, transparent 70%)"
                  : isMehendi
                  ? "radial-gradient(circle, rgba(236,72,153,0.14) 0%, transparent 70%)"
                  : "radial-gradient(circle, rgba(140,29,36,0.14) 0%, transparent 70%)",
              }}
            />

            <article className="relative z-10 w-full max-w-2xl mx-auto text-center space-y-6 sm:space-y-8">
              {/* Dedicated Ceremony Header & Guest Note */}
              <div className="space-y-3">
                {index === 0 && (
                  <p className="text-[10px] sm:text-[11px] font-sans font-bold tracking-[0.35em] uppercase text-[#8C6B1C] dark:text-[#D4AF37]">
                    The Itinerary {guestName ? `• Specially for ${guestName}` : ""}
                  </p>
                )}

                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border text-[11px] font-sans font-bold uppercase tracking-[0.2em] shadow-2xs ${badgeStyle}`}
                  >
                    {badgeLabel}
                  </span>
                </div>
              </div>

              {/* Date + Grand Title */}
              <div className="space-y-2">
                <p className="text-xs sm:text-sm font-sans font-bold uppercase tracking-[0.28em] text-[#8C6B1C] dark:text-[#D4AF37]">
                  {evt.dayDate}
                </p>
                <h2 className="text-6xl sm:text-7xl md:text-8xl font-serif font-light text-[#191410] dark:text-[#FAF5EB] tracking-tight leading-none">
                  {ceremonyShortTitle}
                </h2>
                <p className="font-serif italic text-sm sm:text-base text-stone-600 dark:text-stone-300">
                  {ceremonySubtitle}
                </p>
              </div>

              {/* Hero Timing Stage */}
              <div className="py-6 sm:py-8 border-y border-[#D4AF37]/30 dark:border-white/10">
                <span className="text-[10px] font-sans font-bold uppercase tracking-[0.3em] text-stone-500 dark:text-stone-400 block mb-2">
                  Timing
                </span>
                <p
                  className={`text-3xl sm:text-5xl md:text-6xl font-serif font-light tracking-tight leading-tight ${accentColor}`}
                >
                  {timingText}
                </p>
                {isWedding && (
                  <p className="mt-1.5 font-serif italic text-xs sm:text-sm text-[#8C6B1C] dark:text-[#FDE68A]/80">
                    {timingDetail}
                  </p>
                )}
              </div>

              {/* Same Venue Display + Clean Action Buttons */}
              <div className="space-y-5 max-w-md mx-auto">
                <div className="space-y-1">
                  <span className="text-[10px] font-sans font-bold uppercase tracking-[0.25em] text-stone-400 dark:text-stone-500 block">
                    Venue
                  </span>
                  <p className="text-base sm:text-lg font-serif font-semibold text-[#231C18] dark:text-white">
                    {venueName}, Gurugram
                  </p>
                  <p className="text-xs font-serif italic text-stone-500 dark:text-stone-400 leading-relaxed">
                    Sector 109, Palam Vihar, Gurgaon (Same venue for all celebrations)
                  </p>
                </div>

                <div className="flex items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleAddToCalendar(evt, ceremonyShortTitle, ceremonySubtitle)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-pink-200/80 dark:border-white/15 bg-white/95 dark:bg-white/5 hover:border-pink-300 text-[10.5px] font-sans font-bold uppercase tracking-wider text-[#191410] dark:text-[#FAF5EB] shadow-xs hover:shadow-sm transition-all cursor-pointer active:scale-95"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 text-[#8C1D24] dark:text-[#F472B6]" />
                    <span>Add to Calendar</span>
                  </button>
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(venueName + " " + venueAddress)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-amber-200/80 dark:border-white/15 bg-white/95 dark:bg-white/5 hover:border-amber-300 text-[10.5px] font-sans font-bold uppercase tracking-wider text-[#D97706] dark:text-[#FBBF24] shadow-xs hover:shadow-sm transition-all cursor-pointer active:scale-95"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>View Map ↗</span>
                  </a>
                </div>
              </div>

              {/* Vertical Scroll Cue to Next Separate Celebration Page */}
              <div className="pt-4">
                <a
                  href={`#${nextTargetId}`}
                  className="inline-flex flex-col items-center gap-1 text-[10px] font-sans font-bold uppercase tracking-[0.25em] text-stone-400 hover:text-[#8C1D24] dark:hover:text-[#FBBF24] transition-colors"
                >
                  <span>{nextLabel}</span>
                  <ChevronDown className="w-4 h-4 animate-bounce" />
                </a>
              </div>
            </article>
          </section>
        );
      })}
    </div>
  );
};

export default EventDetails;
