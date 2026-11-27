import React, { useState, useEffect, useRef } from "react";
import { Heart } from "lucide-react";
import type { AppConfig } from "../types";
import { Link001, Link003 } from "./ui/skiper-ui/skiper40";

interface CountdownProps {
  config: AppConfig;
  allowedEvents?: string[] | null;
}

interface SplitFlapDigitProps {
  digit: string;
  accentTextClass: string;
}

const SplitFlapDigit: React.FC<SplitFlapDigitProps> = ({ digit, accentTextClass }) => {
  const [current, setCurrent] = useState(digit);
  const [previous, setPrevious] = useState(digit);
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    if (digit !== current) {
      setPrevious(current);
      setCurrent(digit);
      setFlipping(true);
      const timer = setTimeout(() => {
        setFlipping(false);
        setPrevious(digit);
      }, 520);
      return () => clearTimeout(timer);
    }
  }, [digit, current]);

  return (
    <div
      className="relative w-7 h-11 sm:w-10 sm:h-16 md:w-12 md:h-20 rounded-lg sm:rounded-xl bg-gradient-to-b from-[#FFFDF9] to-[#F5ECDE] dark:from-[#261D1F] dark:to-[#181213] border border-[#D4AF37]/40 dark:border-white/15 shadow-[0_6px_16px_rgba(35,28,24,0.08)] overflow-hidden select-none"
      style={{ perspective: "420px" }}
    >
      {/* Top Static Half (Shows NEW reduced digit underneath as previous folds down) */}
      <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden flex items-end justify-center bg-gradient-to-b from-white/70 to-transparent dark:from-white/5">
        <span
          className={`font-serif text-2xl sm:text-4xl md:text-5xl font-semibold leading-none translate-y-1/2 ${accentTextClass}`}
        >
          {current}
        </span>
      </div>

      {/* Bottom Static Half (Shows previous until new bottom flap finishes unfolding) */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden flex items-start justify-center bg-gradient-to-b from-black/[0.03] to-transparent dark:from-black/25">
        <span
          className={`font-serif text-2xl sm:text-4xl md:text-5xl font-semibold leading-none -translate-y-1/2 ${accentTextClass}`}
        >
          {flipping ? previous : current}
        </span>
      </div>

      {/* Animated Top Half Folding Down (Previous digit falling away) */}
      {flipping && (
        <div
          key={`top-${previous}-${current}`}
          className="absolute inset-x-0 top-0 h-1/2 overflow-hidden flex items-end justify-center bg-gradient-to-b from-[#FFFDF9] to-[#F4EBD9] dark:from-[#2A2022] dark:to-[#1E1618] border-b border-black/10 z-10 origin-bottom"
          style={{
            backfaceVisibility: "hidden",
            animation: "flipTopDown 260ms cubic-bezier(0.4, 0, 1, 1) forwards",
          }}
        >
          <span
            className={`font-serif text-2xl sm:text-4xl md:text-5xl font-semibold leading-none translate-y-1/2 ${accentTextClass}`}
          >
            {previous}
          </span>
        </div>
      )}

      {/* Animated Bottom Half Unfolding Down (New reduced digit snapping into view) */}
      {flipping && (
        <div
          key={`bot-${previous}-${current}`}
          className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden flex items-start justify-center bg-gradient-to-b from-[#F5ECDE] to-[#FFFDF9] dark:from-[#1B1416] dark:to-[#241B1D] z-20 origin-top"
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateX(90deg)",
            animation: "flipBottomDown 260ms 240ms cubic-bezier(0, 0, 0.2, 1) forwards",
          }}
        >
          <span
            className={`font-serif text-2xl sm:text-4xl md:text-5xl font-semibold leading-none -translate-y-1/2 ${accentTextClass}`}
          >
            {current}
          </span>
        </div>
      )}

      {/* Horizontal Mechanical Split-Flap Center Seam & Gold Hinges */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1.5px] bg-[#231C18]/15 dark:bg-black/60 z-30" />
      <div className="pointer-events-none absolute left-0.5 top-1/2 -translate-y-1/2 w-1 h-1.5 rounded-xs bg-[#D4AF37]/80 z-30" />
      <div className="pointer-events-none absolute right-0.5 top-1/2 -translate-y-1/2 w-1 h-1.5 rounded-xs bg-[#D4AF37]/80 z-30" />
    </div>
  );
};

const CountdownSection: React.FC<CountdownProps> = ({ config, allowedEvents }) => {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  const hasMehendi = Boolean(
    allowedEvents && allowedEvents.some((e) => e.toUpperCase().includes("MEH"))
  );

  const weddingCeremony =
    config.celebrations?.find(
      (c) => c.key === "WEDDING" || c.title.toLowerCase().includes("wedding")
    ) || config.celebrations?.[config.celebrations.length - 1];

  const targetIso =
    weddingCeremony?.startIso ||
    (config.events?.akad?.startDateTime
      ? new Date(config.events.akad.startDateTime).toISOString()
      : "2027-02-15T15:00:00+05:30");

  const celebrationSubtitle = hasMehendi
    ? "14 & 15 February 2027"
    : weddingCeremony?.dayDate
    ? weddingCeremony.dayDate.replace(/^[A-Za-z]+,\s*/, "")
    : "15 February 2027";

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const target = new Date(targetIso).getTime();

    const updateCountdown = () => {
      const distance = target - Date.now();
      if (distance > 0) {
        setTimeLeft({
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((distance % (1000 * 60)) / 1000),
        });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    };

    updateCountdown();
    timerRef.current = window.setInterval(updateCountdown, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [targetIso]);

  const units = [
    {
      label: "Days",
      value: timeLeft.days,
      max: 365,
      accentText: "text-[#8C6B1C] dark:text-[#FBBF24]",
      barColor: "from-[#D97706] to-[#FBBF24]",
      ringColor: "#D97706",
    },
    {
      label: "Hours",
      value: timeLeft.hours,
      max: 24,
      accentText: "text-[#B45309] dark:text-[#FBBF24]",
      barColor: "from-[#F59E0B] to-[#FDE047]",
      ringColor: "#F59E0B",
    },
    {
      label: "Mins",
      value: timeLeft.minutes,
      max: 60,
      accentText: "text-[#BE185D] dark:text-[#F472B6]",
      barColor: "from-[#DB2777] to-[#F472B6]",
      ringColor: "#DB2777",
    },
    {
      label: "Secs",
      value: timeLeft.seconds,
      max: 60,
      accentText: "text-[#8C1D24] dark:text-[#FB7185]",
      barColor: "from-[#8C1D24] via-[#E11D48] to-[#F43F5E]",
      ringColor: "#E11D48",
    },
  ];

  // Circular countdown progress indicator for current minute's seconds draining down
  const secRatio = Math.max(0, Math.min(1, timeLeft.seconds / 60));
  const ringCircumference = 2 * Math.PI * 16;
  const ringDashOffset = ringCircumference * (1 - secRatio);

  return (
    <section
      id="countdown"
      className="relative py-14 sm:py-20 px-3 sm:px-6 bg-gradient-to-b from-[#FAF5EB] via-[#FFFDF9] to-[#FAF5EB] dark:from-[#151111] dark:via-[#1F1718] dark:to-[#151111] text-center border-y border-[#D4AF37]/30 dark:border-white/10 transition-colors duration-700 overflow-hidden"
    >
      <div className="max-w-3xl mx-auto relative z-10">
        {/* Live Ticking Emblem */}
        <div className="flex items-center justify-center gap-3 mb-3">
          <div className="w-8 h-[1px] bg-gradient-to-r from-transparent to-[#D4AF37]" />
          <div className="relative flex items-center justify-center w-10 h-10">
            <svg className="w-10 h-10 -rotate-90" viewBox="0 0 38 38">
              <circle
                cx="19"
                cy="19"
                r="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-[#D4AF37]/25"
              />
              <circle
                cx="19"
                cy="19"
                r="16"
                fill="none"
                stroke="#8C1D24"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                className="transition-[stroke-dashoffset] duration-700 ease-linear"
              />
            </svg>
            <Heart className="w-3.5 h-3.5 text-[#8C1D24] dark:text-[#FB7185] fill-[#8C1D24]/25 absolute" />
          </div>
          <div className="w-8 h-[1px] bg-gradient-to-l from-transparent to-[#D4AF37]" />
        </div>

        <h3 className="font-serif italic text-2xl sm:text-4xl text-[#231C18] dark:text-[#FAF5EB] font-normal mb-1.5">
          Counting Down to Our Wedding Day
        </h3>
        <p className="font-sans text-[10px] sm:text-[11px] uppercase tracking-[0.25em] text-[#D97706] dark:text-[#FBBF24] font-semibold mb-8 sm:mb-10">
          Time Ticking Away Until We Celebrate • {celebrationSubtitle}
        </p>

        {/* Mechanical Split-Flap Clock Tiles with Draining Progress Bars */}
        <div className="grid grid-cols-4 gap-2 sm:gap-5 max-w-2xl mx-auto mb-6">
          {units.map((unit) => {
            const digits =
              unit.label === "Days" && unit.value >= 100
                ? String(unit.value).split("")
                : String(unit.value).padStart(2, "0").split("");
            const fillPct = Math.max(4, Math.min(100, (unit.value / unit.max) * 100));

            return (
              <div
                key={unit.label}
                className="flex flex-col items-center p-2 sm:p-3.5 rounded-2xl bg-white/75 dark:bg-white/[0.03] border border-[#D4AF37]/30 dark:border-white/10 shadow-[0_8px_24px_rgba(140,107,28,0.06)]"
              >
                <div className="flex items-center justify-center gap-1 sm:gap-1.5">
                  {digits.map((d, i) => (
                    <SplitFlapDigit
                      key={`${unit.label}-d-${digits.length}-${i}`}
                      digit={d}
                      accentTextClass={unit.accentText}
                    />
                  ))}
                </div>

                {/* Live Draining Bar indicating reducing time within current cycle */}
                <div className="w-full h-1 rounded-full bg-[#D4AF37]/15 dark:bg-white/10 overflow-hidden mt-2.5">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${unit.barColor} transition-all duration-700 ease-linear`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>

                <span className="font-sans text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C6B1C] dark:text-stone-300 mt-1.5">
                  {unit.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Action Links */}
        <div className="pt-4 flex items-center justify-center gap-6 sm:gap-8 text-xs font-sans uppercase tracking-wider">
          <Link001
            href="#event"
            className="text-[#D97706] dark:text-[#FBBF24] font-semibold hover:text-[#EC4899] dark:hover:text-white transition-colors cursor-pointer"
          >
            Ceremony Schedule
          </Link001>
          <span className="text-pink-300/60 dark:text-white/20 select-none">&bull;</span>
          <Link003
            href="#rsvp"
            onClick={(e) => {
              e.preventDefault();
              window.dispatchEvent(new CustomEvent("wedding:open-rsvp", { detail: { mode: "request" } }));
              requestAnimationFrame(() => {
                document.getElementById("rsvp")?.scrollIntoView({ behavior: "smooth" });
              });
            }}
            className="text-[#DB2777] dark:text-[#F472B6] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Confirm RSVP
          </Link003>
        </div>
      </div>

      {/* Split-Flap 3D Mechanical Keyframes */}
      <style>{`
        @keyframes flipTopDown {
          0% {
            transform: rotateX(0deg);
            filter: brightness(1);
          }
          100% {
            transform: rotateX(-90deg);
            filter: brightness(0.75);
          }
        }
        @keyframes flipBottomDown {
          0% {
            transform: rotateX(90deg);
            filter: brightness(0.75);
          }
          100% {
            transform: rotateX(0deg);
            filter: brightness(1);
          }
        }
      `}</style>
    </section>
  );
};

export default CountdownSection;
