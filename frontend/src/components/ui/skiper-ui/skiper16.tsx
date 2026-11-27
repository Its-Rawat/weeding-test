import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

export interface StackPhoto {
  id: string;
  title: string;
  tag: string;
  caption: string;
  src: string;
}

interface StickyCardProps {
  i: number;
  item: StackPhoto;
  progress: any;
  range: [number, number];
  targetScale: number;
  totalCards: number;
}

const StickyCard: React.FC<StickyCardProps> = ({
  i,
  item,
  progress,
  range,
  targetScale,
  totalCards,
}) => {
  const container = useRef<HTMLDivElement>(null);
  const scale = useTransform(progress, range, [1, targetScale]);
  const hasFooterText = Boolean(item.title?.trim() || item.caption?.trim());

  return (
    <div
      ref={container}
      className="sticky top-0 flex items-center justify-center pointer-events-auto"
    >
      <motion.div
        style={{
          scale,
          top: `calc(12vh + ${i * 20}px)`,
        }}
        className={cn(
          "rounded-3xl sm:rounded-4xl relative flex flex-col overflow-hidden origin-top",
          "w-[90vw] max-w-[350px] sm:max-w-[460px] md:max-w-[540px]",
          "h-[380px] sm:h-[440px] md:h-[480px]",
          "border-2 border-pink-300/40 shadow-[0_20px_50px_rgba(236,72,153,0.16)] ring-1 ring-amber-300/40",
          "bg-[#1A1412] text-white select-none"
        )}
      >
        {/* Full-bleed Crisp Photo */}
        <img
          src={item.src}
          alt={item.title || `Chandrika & Xudong Moment ${i + 1}`}
          className="w-full h-full object-cover object-center select-none"
          loading="lazy"
        />

        {/* Only apply bottom dark gradient if there is caption text */}
        {hasFooterText && (
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />
        )}

        {/* Minimal Floating Frame Index Badge (No Chapter 1/2/3 tags) */}
        <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between">
          {item.tag ? (
            <span className="px-3 py-1 rounded-full text-[10px] font-sans font-bold uppercase tracking-[0.2em] bg-black/55 backdrop-blur-xs text-[#FEF08A] border border-pink-400/50 shadow-sm">
              {item.tag}
            </span>
          ) : (
            <span />
          )}
          <span className="text-[11px] font-serif font-light text-white/85 italic bg-black/45 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-white/20">
            {i + 1} / {totalCards}
          </span>
        </div>

        {/* Render bottom caption only when explicitly supplied */}
        {hasFooterText && (
          <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 space-y-1.5">
            {item.title && (
              <h3 className="font-serif italic text-2xl sm:text-3xl text-[#FFFDF9] font-normal drop-shadow-md">
                {item.title}
              </h3>
            )}
            {item.caption && (
              <p className="font-sans text-xs sm:text-sm text-stone-200/90 font-light leading-relaxed drop-shadow-sm max-w-md">
                {item.caption}
              </p>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export const Skiper16CardStack: React.FC<{
  photos?: StackPhoto[];
  className?: string;
}> = ({ photos = DEFAULT_PHOTOS, className }) => {
  const container = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: container,
    offset: ["start start", "end end"],
  });

  return (
    <div
      ref={container}
      className={cn(
        "relative flex w-full flex-col items-center justify-start pb-[60vh] pt-4",
        className
      )}
    >
      {photos.map((photo, i) => {
        const targetScale = Math.max(0.7, 1 - (photos.length - i - 1) * 0.05);
        const step = 1 / Math.max(1, photos.length);
        const range: [number, number] = [i * step * 0.8, 1];

        return (
          <StickyCard
            key={photo.id || `photo_${i}`}
            i={i}
            item={photo}
            progress={scrollYProgress}
            range={range}
            targetScale={targetScale}
            totalCards={photos.length}
          />
        );
      })}
    </div>
  );
};

export const DEFAULT_PHOTOS: StackPhoto[] = [
  { id: "photo-1", tag: "", title: "", caption: "", src: "/couple/proposal_story.jpg" },
  { id: "photo-2", tag: "", title: "", caption: "", src: "/couple/ring_reveal.jpg" },
  { id: "photo-3", tag: "", title: "", caption: "", src: "/couple/snow_winter.jpg" },
  { id: "photo-4", tag: "", title: "", caption: "", src: "/couple/travel_fun.jpg" },
  { id: "photo-5", tag: "", title: "", caption: "", src: "/couple/tuktuk_candid.jpg" },
  { id: "photo-6", tag: "", title: "", caption: "", src: "/couple/formal_portrait.jpg" },
];

export default Skiper16CardStack;
