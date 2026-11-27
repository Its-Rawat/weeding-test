import React, { useEffect, useState } from "react";
import Hero from "./components/Hero";
import CountdownSection from "./components/CountdownSection";
import EventDetails from "./components/EventDetails";
import RSVPForm from "./components/RSVPForm";
import PhotoMusicSection from "./components/PhotoMusicSection";
import MusicPlayer from "./components/MusicPlayer";
import Navbar from "./components/Navbar";
import FloatingPetals from "./components/FloatingPetals";
import VideoLanding from "./components/VideoLanding";
import InstallPrompt from "./components/InstallPrompt";
import WeddingLoader from "./components/WeddingLoader";
import StoryModal from "./components/StoryModal";
import { useConfig, DEFAULT_FALLBACK_CONFIG } from "./hooks/useConfig";
import { Mail, ChevronUp, Sparkles } from "lucide-react";
import { personalizedRsvpService } from "./services/personalizedRsvpService";
import WeddingAIChatbot from "./components/WeddingAIChatbot";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

const extractTokenFromUrl = (): string | null => {
  if (typeof window === "undefined") return null;
  const match = window.location.pathname.match(/\/rsvp\/([a-zA-Z0-9_-]+)/);
  if (match && match[1] && match[1].toLowerCase() !== "stats") {
    return match[1];
  }
  const params = new URLSearchParams(window.location.search);
  return params.get("token") || params.get("rsvp") || null;
};

const App: React.FC = () => {
  const { config, loading } = useConfig();
  const [personalizedGuestName, setPersonalizedGuestName] = useState<string | null>(null);
  const [allowedEvents, setAllowedEvents] = useState<string[] | null>(null);
  const [isStoryOpen, setIsStoryOpen] = useState(false);

  useEffect(() => {
    const syncTokenData = () => {
      const token = extractTokenFromUrl();
      if (token) {
        personalizedRsvpService
          .getInvitation(token)
          .then((inv) => {
            if (inv && inv.name) {
              setPersonalizedGuestName(inv.name);
            }
            if (inv && inv.allowedEvents) {
              setAllowedEvents(inv.allowedEvents);
            }
          })
          .catch(() => {
            // Fallback gracefully if token invalid or unreachable
          });
      } else {
        setPersonalizedGuestName(null);
        setAllowedEvents(null);
      }
    };

    syncTokenData();
    window.addEventListener("popstate", syncTokenData);
    return () => window.removeEventListener("popstate", syncTokenData);
  }, []);

  // Lenis smooth momentum scrolling (for desktop wheel/pointer only; mobile uses hardware momentum)
  useEffect(() => {
    const isTouch =
      typeof window !== "undefined" &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0);
    if (isTouch) return;

    const lenis = new Lenis({
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
    });

    (window as any).lenis = lenis;
    let animationFrameId: number;
    function raf(time: number) {
      lenis.raf(time);
      animationFrameId = requestAnimationFrame(raf);
    }
    animationFrameId = requestAnimationFrame(raf);

    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (anchor) {
        const href = anchor.getAttribute("href");
        if (href && href.startsWith("#") && href.length > 1) {
          const targetEl = document.querySelector(href);
          if (targetEl) {
            e.preventDefault();
            lenis.scrollTo(targetEl as HTMLElement, {
              offset: 0,
              duration: 1.1,
            });
          }
        }
      }
    };

    document.addEventListener("click", handleAnchorClick);
    return () => {
      document.removeEventListener("click", handleAnchorClick);
      cancelAnimationFrame(animationFrameId);
      lenis.destroy();
      delete (window as any).lenis;
    };
  }, []);

  // Strict Snap Lock Controller between Page 1 (Video) and Page 2 (Invitation)
  useEffect(() => {
    let isSnapping = false;
    let touchStartY = 0;
    let touchStartX = 0;
    let scrollSettleTimer: any = null;

    const snapToPage = (targetId: "video-hero" | "invitation") => {
      if (isSnapping) return;
      isSnapping = true;

      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (targetId === "video-hero") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      setTimeout(() => {
        isSnapping = false;
      }, 650);
    };

    const handleWheel = (e: WheelEvent) => {
      const y = window.scrollY;
      const invitationEl = document.getElementById("invitation");
      const invitationTop = invitationEl ? invitationEl.offsetTop : window.innerHeight;

      if (isSnapping) {
        if (y <= invitationTop + 50) {
          e.preventDefault();
        }
        return;
      }

      if (y < 40 && e.deltaY > 0) {
        e.preventDefault();
        snapToPage("invitation");
        return;
      }

      if (y <= invitationTop + 30 && e.deltaY < 0 && y > 10) {
        e.preventDefault();
        snapToPage("video-hero");
        return;
      }

      if (y > 10 && y < invitationTop - 10) {
        e.preventDefault();
        if (e.deltaY > 0) {
          snapToPage("invitation");
        } else {
          snapToPage("video-hero");
        }
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
        touchStartX = e.touches[0].clientX;
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (isSnapping || e.changedTouches.length === 0) return;

      const touchEndY = e.changedTouches[0].clientY;
      const touchEndX = e.changedTouches[0].clientX;
      const deltaY = touchStartY - touchEndY;
      const deltaX = touchStartX - touchEndX;

      if (Math.abs(deltaY) < 20 || Math.abs(deltaX) > Math.abs(deltaY) * 1.5) return;

      const y = window.scrollY;
      const invitationEl = document.getElementById("invitation");
      const invitationTop = invitationEl ? invitationEl.offsetTop : window.innerHeight;

      if (y < 40 && deltaY > 0) {
        snapToPage("invitation");
        return;
      }

      if (y <= invitationTop + 30 && deltaY < 0 && y > 10) {
        snapToPage("video-hero");
        return;
      }

      if (y > 10 && y < invitationTop - 10) {
        if (deltaY > 0) {
          snapToPage("invitation");
        } else {
          snapToPage("video-hero");
        }
      }
    };

    let lastScrollY = window.scrollY;
    let scrollDirection: "down" | "up" = "down";

    const handleScrollSettle = () => {
      const y = window.scrollY;
      if (y > lastScrollY + 2) {
        scrollDirection = "down";
      } else if (y < lastScrollY - 2) {
        scrollDirection = "up";
      }
      lastScrollY = y;

      if (isSnapping) return;
      clearTimeout(scrollSettleTimer);
      scrollSettleTimer = setTimeout(() => {
        if (isSnapping) return;
        const currentY = window.scrollY;
        const invitationEl = document.getElementById("invitation");
        if (!invitationEl) return;
        const invitationTop = invitationEl.offsetTop;

        if (currentY > 10 && currentY < invitationTop - 10) {
          if (scrollDirection === "down" || currentY >= invitationTop * 0.15) {
            snapToPage("invitation");
          } else {
            snapToPage("video-hero");
          }
        }
      }, 70);
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("scroll", handleScrollSettle, { passive: true });

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("scroll", handleScrollSettle);
      clearTimeout(scrollSettleTimer);
    };
  }, []);

  const checkIsPhoneScreen = () => {
    if (typeof window === "undefined") return false;
    const isMobileUA = /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
    return isMobileUA || window.innerWidth < 768;
  };

  const [isPhoneScreen, setIsPhoneScreen] = useState<boolean>(() => checkIsPhoneScreen());

  useEffect(() => {
    const handleResize = () => setIsPhoneScreen(checkIsPhoneScreen());
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, []);

  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("theme") as "light" | "dark";
      if (saved === "dark") return "dark";
    }
    return "light";
  });

  // Seamless Preloader Handoff: Pick up from window.__WEDDING_PRELOAD__ so percentage NEVER jumps backwards!
  const preloadState =
    typeof window !== "undefined" ? (window as any).__WEDDING_PRELOAD__ : null;
  const [bufferProgress, setBufferProgress] = useState<number>(
    preloadState?.pct ? Math.max(35, preloadState.pct) : 35
  );
  const [isFullyLoaded, setIsFullyLoaded] = useState(false);
  const [isLoaderExiting, setIsLoaderExiting] = useState(false);
  const [hasDismissedLoader, setHasDismissedLoader] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    const htmlStartTime = preloadState?.start || Date.now();
    // Target quick total dwell (750ms from HTML start) so iPhone 13/14 enters right after poster loads!
    const MIN_TOTAL_MS = 750;
    const MAX_TIMEOUT_MS = 1650;

    // Wait ONLY for the fast landing poster (not 8 blocking Google Font families!)
    const posterPromise = new Promise<void>((resolve) => {
      const img = new Image();
      img.src = "/Short_LandingPageVid_poster.jpg";
      if (img.complete) {
        resolve();
      } else {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      }
      // Never block on poster beyond 900ms on sluggish cellular networks
      setTimeout(resolve, 900);
    });

    let currentPct = preloadState?.pct ? Math.max(35, preloadState.pct) : 35;
    const interval = setInterval(() => {
      if (isCancelled) return;
      currentPct = Math.min(96, currentPct + Math.floor(Math.random() * 10 + 7));
      setBufferProgress(currentPct);
    }, 90);

    const dismissLoader = () => {
      if (isCancelled) return;
      clearInterval(interval);
      setBufferProgress(100);
      setTimeout(() => {
        if (isCancelled) return;
        setIsLoaderExiting(true);
        setIsFullyLoaded(true);
        setTimeout(() => {
          if (!isCancelled) setHasDismissedLoader(true);
        }, 420);
      }, 120);
    };

    posterPromise.then(() => {
      if (isCancelled) return;
      const elapsed = Date.now() - htmlStartTime;
      const remaining = Math.max(0, MIN_TOTAL_MS - elapsed);
      setTimeout(dismissLoader, remaining);
    });

    const safetyTimer = setTimeout(dismissLoader, MAX_TIMEOUT_MS);

    return () => {
      isCancelled = true;
      clearInterval(interval);
      clearTimeout(safetyTimer);
    };
  }, [loading, config]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!isFullyLoaded) return;
    document.body.style.overflow = "unset";

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-active");
            entry.target.classList.remove("opacity-0");
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -40px 0px" }
    );

    const sections = document.querySelectorAll(
      "section:not(#video-hero):not(#invitation)"
    );
    sections.forEach((section) => {
      section.classList.add(
        "opacity-0",
        "transition-all",
        "duration-[900ms]",
        "ease-out"
      );
      observer.observe(section);
    });

    return () => observer.disconnect();
  }, [isFullyLoaded, isPhoneScreen]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const effectiveConfig = config || DEFAULT_FALLBACK_CONFIG;

  const isExplicitlyWeddingOnly = Boolean(
    allowedEvents &&
      allowedEvents.length > 0 &&
      !allowedEvents.some((e) => e.toUpperCase().includes("MEH"))
  );

  const show14And15 = !isExplicitlyWeddingOnly;

  const landingVideoSrc = show14And15
    ? "/Short_LandingPageVid.mp4?v=firstnames"
    : "/Short_LandingPageVid_15Feb.mp4?v=weddingonly";

  const footerDate = show14And15 ? "14 & 15 • 02 • 2027" : "15 • 02 • 2027";

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="selection:bg-accent/30 selection:text-primary relative min-h-screen overflow-x-clip bg-[#FAF5EB] text-[#2D2520] dark:bg-darkBg dark:text-[#FAF5EB] scroll-smooth">
      {/* 1. FIRST LANDING SITE: FULL-SCREEN VIDEO */}
      <VideoLanding config={effectiveConfig} videoSrc={landingVideoSrc} />

      {/* 2. DOCK NAVBAR */}
      <Navbar theme={theme} toggleTheme={toggleTheme} />

      <InstallPrompt />
      <FloatingPetals />

      {/* 3. FORMAL INVITATION COVER */}
      <Hero
        config={effectiveConfig}
        personalizedGuestName={personalizedGuestName}
        allowedEvents={allowedEvents}
        onOpenStory={() => setIsStoryOpen(true)}
      />

      {/* Story Lightbox Modal */}
      <StoryModal
        isOpen={isStoryOpen}
        onClose={() => setIsStoryOpen(false)}
        slides={effectiveConfig.storySlides}
      />

      {/* 4. WEDDING DETAILS & SEPARATE CELEBRATION PAGES */}
      <main className="relative z-10 space-y-0">
        <CountdownSection config={effectiveConfig} allowedEvents={allowedEvents} />
        <EventDetails
          config={effectiveConfig}
          allowedEvents={allowedEvents}
          guestName={personalizedGuestName}
        />
        <RSVPForm config={effectiveConfig} />
        <PhotoMusicSection config={effectiveConfig} />
      </main>

      <MusicPlayer url={effectiveConfig.music.url} />
      <WeddingAIChatbot guestName={personalizedGuestName} />

      {/* 5. REDESIGNED COMPACT & MODERN ROYAL FOOTER (No proposal image bloat, no personal host name) */}
      <footer className="relative bg-gradient-to-b from-[#FAF5EB] via-[#F7EFE1] to-[#F2E7D3] dark:from-[#151111] dark:via-[#1C1415] dark:to-[#120B0C] px-6 pt-12 pb-28 sm:pt-14 sm:pb-24 border-t border-[#D4AF37]/30 transition-colors duration-700 overflow-hidden">
        <div className="container mx-auto max-w-2xl flex flex-col items-center text-center space-y-8 relative z-10">
          {/* Circular Royal Crest Emblem */}
          <div className="relative flex items-center justify-center">
            <div className="w-16 h-16 rounded-full border border-[#D4AF37]/70 bg-white/90 dark:bg-black/40 shadow-sm flex items-center justify-center">
              <span className="font-serif italic text-xl font-medium text-[#8C1D24] dark:text-[#FBBF24]">
                C &amp; X
              </span>
            </div>
            <Sparkles className="w-4 h-4 text-[#D4AF37] absolute -top-1 -right-1" />
          </div>

          {/* Couple Names & Date Pill */}
          <div className="space-y-2.5">
            <span className="font-sans block text-[10px] font-bold tracking-[0.35em] text-[#8C6B1C] dark:text-[#D4AF37] uppercase">
              Celebrate With Us
            </span>
            <h2 className="font-script text-5xl sm:text-7xl leading-none text-[#231C18] dark:text-white flex items-center justify-center gap-x-3">
              <span>{effectiveConfig.couple.bride.name}</span>
              <span className="text-[#D4AF37] font-script font-normal text-4xl sm:text-6xl">&amp;</span>
              <span>{effectiveConfig.couple.groom.name}</span>
            </h2>
            <div className="flex items-center justify-center gap-3 pt-1">
              <div className="bg-[#D4AF37]/40 h-[1px] w-8 sm:w-14" />
              <p className="font-sans text-[#8C6B1C] dark:text-[#FBBF24] text-[11px] sm:text-xs font-bold tracking-[0.35em] uppercase">
                {footerDate}
              </p>
              <div className="bg-[#D4AF37]/40 h-[1px] w-8 sm:w-14" />
            </div>
            <p className="font-serif italic text-xs text-stone-600 dark:text-stone-400 pt-0.5">
              The Club International &bull; Gurugram
            </p>
          </div>

          {/* Minimal RSVP & Inquiries Email Pill (Without Personal Host Name) */}
          <div className="pt-2">
            <a
              href="mailto:rsvp@chandrikawedsxudong.com?subject=Wedding%20Inquiry%20-%20Chandrika%20%26%20Xudong"
              className="group inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/50 dark:border-white/15 bg-white/95 dark:bg-darkSurface/90 px-5 py-2.5 text-xs text-[#231C18] dark:text-slate-200 transition-all duration-300 hover:border-[#8C1D24] hover:shadow-md shadow-2xs"
              title="RSVP & Host Inquiries: rsvp@chandrikawedsxudong.com"
            >
              <Mail className="h-3.5 w-3.5 text-[#8C1D24] dark:text-[#F472B6] group-hover:scale-110 transition-transform" />
              <span>
                RSVP &amp; Inquiries:{" "}
                <strong className="font-semibold text-[#8C1D24] dark:text-[#FBBF24]">
                  rsvp@chandrikawedsxudong.com
                </strong>
              </span>
            </a>
          </div>

          {/* Back to Top */}
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 text-[10px] font-sans font-bold uppercase tracking-[0.25em] text-[#8C6B1C] dark:text-stone-400 hover:text-[#8C1D24] dark:hover:text-[#FBBF24] transition-colors pt-2 cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Back to Top</span>
          </button>
        </div>
      </footer>

      {/* SEAMLESS ROYAL WEDDING LOADER OVERLAY */}
      {!hasDismissedLoader && (
        <WeddingLoader progress={bufferProgress} isExiting={isLoaderExiting} />
      )}
    </div>
  );
};

export default App;
