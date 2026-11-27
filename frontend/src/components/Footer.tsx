import React from "react";
import { ChevronUp, Mail } from "lucide-react";

export const Footer: React.FC<{ coupleNames?: string }> = ({
  coupleNames = "Chandrika & Xudong",
}) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="py-16 px-4 bg-[#FAF5EB] text-center border-t border-[#D4AF37]/30 relative overflow-hidden">
      <div className="max-w-xl mx-auto space-y-6">
        <button
          onClick={scrollToTop}
          className="inline-flex flex-col items-center gap-1.5 group text-[#8C6B1C] hover:text-[#8C1D24] transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-full border border-[#D4AF37]/50 flex items-center justify-center group-hover:bg-[#D4AF37]/10 transition-colors">
            <ChevronUp className="w-4 h-4" />
          </div>
          <span className="font-sans text-[10px] font-bold tracking-[0.25em] uppercase">
            Back to Top
          </span>
        </button>

        <div className="w-14 h-14 rounded-full border border-[#8C1D24]/40 bg-white shadow-xs flex items-center justify-center mx-auto">
          <span className="font-serif italic font-semibold text-base text-[#8C1D24]">
            C &amp; X
          </span>
        </div>

        <div className="space-y-1.5">
          <h3 className="font-serif italic text-3xl sm:text-4xl text-[#231C18]">
            {coupleNames}
          </h3>
          <p className="font-sans text-[#8C6B1C] text-[11px] font-bold tracking-[0.3em] uppercase">
            14 &amp; 15 February 2027 &bull; Gurugram
          </p>
        </div>

        <div className="pt-4">
          <a
            href="mailto:rsvp@chandrikawedsxudong.com?subject=Wedding%20Inquiry%20-%20Chandrika%20%26%20Xudong"
            className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-white/90 px-4 py-2 text-xs text-[#231C18] hover:border-[#8C1D24] transition-colors shadow-2xs"
          >
            <Mail className="w-3.5 h-3.5 text-[#8C1D24]" />
            <span>RSVP &amp; Host Inquiries: rsvp@chandrikawedsxudong.com</span>
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
