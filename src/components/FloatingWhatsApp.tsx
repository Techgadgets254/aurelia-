import React from 'react';
import { Calendar, MessageCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useSite } from '../context/SiteContext.tsx';

export const FloatingWhatsApp: React.FC = () => {
  const { triggerWhatsApp, openViewingModal } = useSite();
  const location = useLocation();

  if (location.pathname.startsWith('/admin')) return null;

  const match = /^\/properties\/([a-z0-9-]+)$/i.exec(location.pathname);
  const currentRef = match ? match[1].toUpperCase() : undefined;

  return (
    <>
      {/* Mobile Bottom Ergonomic Thumb Action Bar (swaps to corner dock on landscape phones) */}
      <div className="mobile-bottom-bar fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-black/10 px-3 py-2 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => triggerWhatsApp(currentRef)}
            className="min-h-[40px] px-3 rounded-xl bg-[#161616] text-white font-display text-[11px] font-semibold tracking-[0.1em] uppercase flex items-center justify-center gap-2 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 text-[#e6cfb4] shrink-0" />
            <span className="truncate">
              {currentRef ? `WhatsApp ${currentRef}` : 'WhatsApp'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openViewingModal(currentRef || '')}
            className="min-h-[40px] px-3 rounded-xl bg-[#efe5d4] text-[#5a3f23] font-display text-[11px] font-semibold tracking-[0.1em] uppercase flex items-center justify-center gap-2 cursor-pointer"
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span className="truncate">Book Viewing</span>
          </button>
        </div>
      </div>

      {/* Tablet, Desktop & Landscape Phone Floating WhatsApp Dock */}
      <button
        type="button"
        onClick={() => triggerWhatsApp(currentRef)}
        aria-label="Inquire on WhatsApp"
        className="landscape-corner-wa fixed bottom-4 right-4 md:bottom-5 md:right-5 z-30 items-center gap-2.5 px-3.5 md:px-4 h-11 md:h-12 rounded-xl bg-[#161616] text-white shadow-xl border border-white/15 hover:bg-[#2a2724] transition-colors cursor-pointer"
      >
        <MessageCircle className="w-4 h-4 text-[#e6cfb4] shrink-0" />
        <span className="font-display text-xs font-semibold tracking-[0.12em] uppercase whitespace-nowrap">
          {currentRef ? `WhatsApp ${currentRef}` : 'WhatsApp'}
        </span>
      </button>
    </>
  );
};
