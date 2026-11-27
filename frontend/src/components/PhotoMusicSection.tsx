import React from "react";
import { Camera } from "lucide-react";
import type { AppConfig } from "../types";
import { Skiper16CardStack, type StackPhoto } from "./ui/skiper-ui/skiper16";

export const PhotoMusicSection: React.FC<{ config?: AppConfig }> = ({ config }) => {
  // Clean photo gallery — ignores any legacy Unsplash seed URLs so couple photos always show
  const photos: StackPhoto[] = React.useMemo(() => {
    const customImages = Array.isArray(config?.galleryImages)
      ? config.galleryImages.filter(
          (src) => typeof src === "string" && src.trim() !== "" && !src.toLowerCase().includes("unsplash.com")
        )
      : [];
    if (customImages.length > 0) {
      return customImages.map((src, idx) => ({
        id: `photo-${idx}`,
        title: "",
        tag: "",
        caption: "",
        src,
      }));
    }
    return [
      { id: "photo-1", tag: "", title: "", caption: "", src: "/couple/proposal_story.jpg" },
      { id: "photo-2", tag: "", title: "", caption: "", src: "/couple/ring_reveal.jpg" },
      { id: "photo-3", tag: "", title: "", caption: "", src: "/couple/snow_winter.jpg" },
      { id: "photo-4", tag: "", title: "", caption: "", src: "/couple/travel_fun.jpg" },
      { id: "photo-5", tag: "", title: "", caption: "", src: "/couple/tuktuk_candid.jpg" },
      { id: "photo-6", tag: "", title: "", caption: "", src: "/couple/formal_portrait.jpg" },
    ];
  }, [config?.galleryImages]);

  return (
    <section
      id="photo-music"
      className="relative py-14 sm:py-20 px-4 sm:px-6 bg-[#FAF5EB] dark:bg-darkBg text-[#231C18] dark:text-[#FAF5EB] border-t border-[#D4AF37]/30 overflow-visible overflow-x-clip transition-colors duration-700"
    >
      <div className="container mx-auto max-w-4xl relative z-10">
        {/* Section Header */}
        <div className="mb-10 sm:mb-14 text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white dark:bg-darkSurface border border-pink-200/80 shadow-xs">
            <Camera className="w-3.5 h-3.5 text-[#EC4899] dark:text-[#F472B6]" />
            <span className="font-sans text-[10px] font-bold tracking-[0.25em] uppercase text-[#D97706] dark:text-[#FBBF24]">
              Captured Moments
            </span>
          </div>

          <h2 className="font-serif italic text-3xl sm:text-4xl md:text-5xl text-[#231C18] dark:text-white font-normal">
            Moments in Love
          </h2>

          <p className="font-serif italic text-xs sm:text-sm text-[#5A4D43] dark:text-stone-300 max-w-md mx-auto leading-relaxed">
            Every photograph holds a cherished memory together. Scroll down to browse through our frames.
          </p>

          <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto rounded-full mt-2" />
        </div>

        {/* Clean Uncluttered Photo Card Stack */}
        <Skiper16CardStack photos={photos} />
      </div>
    </section>
  );
};

export default PhotoMusicSection;
