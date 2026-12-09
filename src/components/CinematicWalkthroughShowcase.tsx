import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  Maximize2,
  MessageCircle,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import type { PropertyRecord } from '../db/schema.ts';

interface CinematicWalkthroughShowcaseProps {
  property: PropertyRecord;
  gallery: string[];
  videos: string[];
  onRequestPrivateTour: () => void;
}

function toEmbedVideoUrl(rawUrl: string): { type: 'iframe' | 'video'; src: string } {
  const url = rawUrl.trim();
  const ytMatch =
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(url);
  if (ytMatch) {
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1`,
    };
  }
  const vimeoMatch = /vimeo\.com\/(?:video\/)?([0-9]+)/.exec(url);
  if (vimeoMatch) {
    return { type: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }
  return { type: 'video', src: url };
}

function buildChapters(property: PropertyRecord, gallery: string[]) {
  const isCommercialOrLand =
    property.propertyCategory.includes('Commercial') ||
    property.propertyCategory.includes('Office') ||
    property.propertyCategory.includes('Retail') ||
    property.propertyCategory.includes('Land');

  const labels = isCommercialOrLand
    ? [
        'Arrival & Street Elevation',
        'Primary Spatial Volume',
        'Interior Finishes & Circulation',
        'Precinct Outlook & Context',
        'Additional Site Perspective',
      ]
    : [
        'Architectural Arrival & Setting',
        'Living Volume & Daylight',
        'Culinary & Entertaining Craft',
        'Private Quarters & Sanctuary',
        'Courtyard & Outdoor Perspective',
      ];

  const notes = [
    `${property.refCode} positioned within ${property.location}${property.wing ? ` (${property.wing})` : ''}.`,
    `Measured scale across ${property.areaDisplay?.trim() || `${property.floorAreaSqm} m²`} curated for ${property.listingType.toLowerCase()}.`,
    property.amenities?.slice(0, 3).join(' · ') || `${property.propertyType} specifications`,
    `${property.bedrooms > 0 ? `${property.bedrooms} Bedrooms · ` : ''}${property.bathrooms > 0 ? `${property.bathrooms} Bathrooms` : property.propertyCategory}`,
    `Completed ${property.propertyCategory.toLowerCase()} opportunity ready for scheduled inspection.`,
  ];

  const imgs = gallery.length > 0 ? gallery : [property.mainImage];
  return imgs.map((src, idx) => ({
    index: idx,
    src,
    code: `0${idx + 1}`,
    title: labels[idx % labels.length],
    subtitle: notes[idx % notes.length],
    panOrigin: idx % 2 === 0 ? 'center center' : '65% 40%',
  }));
}

export const CinematicWalkthroughShowcase: React.FC<CinematicWalkthroughShowcaseProps> = ({
  property,
  gallery,
  videos,
  onRequestPrivateTour,
}) => {
  const chapters = useMemo(() => buildChapters(property, gallery), [property, gallery]);
  const hasVideos = videos.length > 0;

  const [mode, setMode] = useState<'video' | 'walkthrough'>(() =>
    hasVideos ? 'video' : 'walkthrough'
  );
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  const [activeScene, setActiveScene] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [theaterOpen, setTheaterOpen] = useState(false);

  // Reset scene state when navigating between properties
  useEffect(() => {
    setMode(videos.length > 0 ? 'video' : 'walkthrough');
    setActiveVideoIdx(0);
    setActiveScene(0);
    setIsPlaying(true);
  }, [property.refCode, videos.length]);

  // Auto-advance guided cinematic walkthrough frames
  useEffect(() => {
    if (mode !== 'walkthrough' || !isPlaying || chapters.length <= 1) return;
    const interval = window.setInterval(() => {
      setActiveScene((prev) => (prev + 1) % chapters.length);
    }, 6200);
    return () => window.clearInterval(interval);
  }, [mode, isPlaying, chapters.length]);

  // Lock body scroll in theater modal
  useEffect(() => {
    if (!theaterOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [theaterOpen]);

  const currentChapter = chapters[activeScene] || chapters[0];
  const currentVideo = videos[activeVideoIdx] ? toEmbedVideoUrl(videos[activeVideoIdx]) : null;

  const renderStage = (inTheater: boolean) => (
    <div
      className={`relative w-full overflow-hidden bg-[#121212] text-white ${
        inTheater
          ? 'h-[68vh] sm:h-[74vh] rounded-[20px]'
          : 'aspect-[16/10] sm:aspect-video rounded-[20px] border border-black/10 shadow-xl'
      }`}
    >
      {mode === 'video' && currentVideo ? (
        <div className="relative w-full h-full bg-black">
          {currentVideo.type === 'iframe' ? (
            <iframe
              key={currentVideo.src}
              src={currentVideo.src}
              title={`${property.title} embedded video tour ${activeVideoIdx + 1}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <video
              key={currentVideo.src}
              src={currentVideo.src}
              controls
              playsInline
              poster={property.mainImage}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      ) : mode === 'video' && !hasVideos ? (
        /* Graceful Embedded Video Invitation Stage when no video link/file attached yet */
        <div className="relative w-full h-full flex flex-col justify-between p-6 sm:p-10">
          <img
            src={property.mainImage}
            alt={`${property.title} video walkthrough preview`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121212] via-[#121212]/70 to-black/40" />

          <div className="relative z-10 flex items-center justify-between text-xs font-display tracking-[0.14em] uppercase text-[#e6cfb4]">
            <span>{property.refCode} · Private Film Request</span>
            <span>{property.location}</span>
          </div>

          <div className="relative z-10 max-w-lg space-y-4">
            <h3 className="font-display font-light text-2xl sm:text-3xl text-white leading-tight">
              Launch the guided{' '}
              <strong className="font-medium text-[#e6cfb4]">architectural walkthrough</strong>
            </h3>
            <p className="text-sm text-white/75 leading-relaxed">
              Inspect room-by-room perspectives right now, or request a live narrated WhatsApp
              video tour with an advisor on-site.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setMode('walkthrough')}
                className="btn-p sm"
              >
                <Sparkles className="w-4 h-4" />
                Play Guided Walkthrough
              </button>
              <button
                type="button"
                onClick={onRequestPrivateTour}
                className="btn-t sm !text-white !border-white/35"
              >
                <MessageCircle className="w-4 h-4" />
                Request Live Video Tour
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Cinematic Property Walk-Through Engine */
        <>
          <AnimatePresence mode="sync">
            <motion.img
              key={`${currentChapter.src}-${activeScene}`}
              src={currentChapter.src}
              alt={`${property.title} — ${currentChapter.title}`}
              referrerPolicy="no-referrer"
              initial={{ opacity: 0, scale: 1.07 }}
              animate={{
                opacity: 1,
                scale: isPlaying ? 1.01 : 1.03,
              }}
              exit={{ opacity: 0 }}
              transition={{
                opacity: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
                scale: { duration: 6.2, ease: 'linear' },
              }}
              style={{ transformOrigin: currentChapter.panOrigin }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </AnimatePresence>

          {/* Architectural Scrims for WCAG contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40 pointer-events-none" />

          {/* Top Bar Inside Cinema Frame */}
          <div className="absolute top-4 left-4 right-4 sm:top-5 sm:left-6 sm:right-6 z-10 flex items-center justify-between gap-3">
            <span className="text-[11px] font-display font-semibold tracking-[0.16em] uppercase text-[#e6cfb4]">
              Walkthrough {currentChapter.code} / 0{chapters.length}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pause walkthrough' : 'Play walkthrough'}
                className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>

              {!inTheater && (
                <button
                  type="button"
                  onClick={() => setTheaterOpen(true)}
                  aria-label="Open cinema fullscreen mode"
                  className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Left / Right Scene Arrows */}
          {chapters.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous walkthrough scene"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveScene((i) => (i - 1 + chapters.length) % chapters.length);
                }}
                className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/45 hover:bg-black/75 backdrop-blur-md text-white items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next walkthrough scene"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveScene((i) => (i + 1) % chapters.length);
                }}
                className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/45 hover:bg-black/75 backdrop-blur-md text-white items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Bottom Chapter Caption & Progress Scrubber */}
          <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 z-10 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="space-y-1">
                <p className="font-display font-medium text-base sm:text-xl text-white">
                  {currentChapter.title}
                </p>
                <p className="text-xs sm:text-sm text-white/80 line-clamp-2 max-w-xl">
                  {currentChapter.subtitle}
                </p>
              </div>
              <span className="text-[11px] font-display uppercase tracking-[0.14em] text-[#e6cfb4] shrink-0">
                {property.refCode} · {property.propertyType}
              </span>
            </div>

            {/* Chapter Progress Segments */}
            {chapters.length > 1 && (
              <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${chapters.length}, minmax(0, 1fr))` }}>
                {chapters.map((ch, idx) => (
                  <button
                    key={ch.code}
                    type="button"
                    aria-label={`Jump to chapter ${ch.title}`}
                    onClick={() => {
                      setActiveScene(idx);
                    }}
                    className="h-1.5 rounded-full bg-white/25 overflow-hidden cursor-pointer"
                  >
                    <div
                      className={`h-full transition-all duration-500 ${
                        idx === activeScene
                          ? 'w-full bg-[#e6cfb4]'
                          : idx < activeScene
                            ? 'w-full bg-white/70'
                            : 'w-0 bg-white'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-5 pt-6 border-t border-black/10">
      {/* Showcase Header & Mode Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#8f6a43]">
            <Film className="w-4 h-4" />
            <span className="eyebrow-label">Spatial Experience</span>
          </div>
          <h2 className="font-display font-medium text-xl sm:text-2xl text-[#161616]">
            Video Tour &amp; Cinematic Walkthrough
          </h2>
        </div>

        <div className="inline-flex rounded-xl border border-black/10 p-1 bg-[#f7f5f1] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('walkthrough')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-display font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'walkthrough'
                ? 'bg-[#161616] text-white'
                : 'text-[#5f5a52] hover:text-[#161616]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Guided Walkthrough
          </button>

          <button
            type="button"
            onClick={() => setMode('video')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-display font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'video'
                ? 'bg-[#161616] text-white'
                : 'text-[#5f5a52] hover:text-[#161616]'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            Embedded Video {hasVideos ? `(${videos.length})` : ''}
          </button>
        </div>
      </div>

      {/* Main Cinema Stage */}
      {renderStage(false)}

      {/* Chapter Switcher Strip (Walkthrough) or Clip Switcher (Video) */}
      {mode === 'walkthrough' && chapters.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {chapters.map((ch, idx) => (
            <button
              key={`${ch.code}-${ch.src}`}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveScene(idx);
              }}
              className={`shrink-0 px-3.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                activeScene === idx
                  ? 'bg-[#161616] text-white border-[#161616]'
                  : 'bg-[#f7f5f1] text-[#1f1e1c] border-black/10 hover:border-[#b8936a]'
              }`}
            >
              <span
                className={`block text-[10px] font-display font-semibold tracking-[0.14em] uppercase ${
                  activeScene === idx ? 'text-[#e6cfb4]' : 'text-[#8f6a43]'
                }`}
              >
                Chapter {ch.code}
              </span>
              <span className="block text-xs font-display font-medium whitespace-nowrap">
                {ch.title}
              </span>
            </button>
          ))}
        </div>
      )}

      {mode === 'video' && videos.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {videos.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveVideoIdx(idx)}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-display font-semibold uppercase tracking-[0.08em] whitespace-nowrap transition-colors cursor-pointer ${
                activeVideoIdx === idx
                  ? 'bg-[#161616] text-white'
                  : 'bg-[#f7f5f1] text-[#5f5a52] hover:text-[#161616]'
              }`}
            >
              Video Tour 0{idx + 1}
            </button>
          ))}
        </div>
      )}

      {/* Theater Fullscreen Modal */}
      <AnimatePresence>
        {theaterOpen && (
          <motion.div
            key="cinema-theater-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setTheaterOpen(false)}
            className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col justify-center p-4 sm:p-8"
          >
            <div
              className="max-w-6xl w-full mx-auto space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4 text-white">
                <div>
                  <span className="text-[11px] font-display uppercase tracking-[0.16em] text-[#e6cfb4]">
                    {property.refCode} · {property.location}
                  </span>
                  <h3 className="font-display font-light text-lg sm:text-2xl text-white">
                    {property.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTheaterOpen(false)}
                  aria-label="Exit fullscreen showcase"
                  className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderStage(true)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
