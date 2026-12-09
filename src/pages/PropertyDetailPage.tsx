import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileText,
  MapPin,
  MessageCircle,
  Share2,
} from 'lucide-react';
import type { PropertyRecord } from '../db/schema.ts';
import { trackAnalyticsEvent } from '../lib/analytics.ts';
import { usePageTitle } from '../lib/animations.ts';
import { useSite } from '../context/SiteContext.tsx';
import { PropertyCard } from '../components/PropertyCard.tsx';
import { KilimaniMap } from '../components/KilimaniMap.tsx';
import { CinematicWalkthroughShowcase } from '../components/CinematicWalkthroughShowcase.tsx';

export const PropertyDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const {
    settings,
    formatPrice,
    triggerWhatsApp,
    openViewingModal,
    isWishlisted,
    toggleWishlist,
  } = useSite();

  const [property, setProperty] = useState<PropertyRecord | null>(null);
  const [similar, setSimilar] = useState<PropertyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  usePageTitle(
    property
      ? `${property.refCode} · ${property.title} — ${settings.businessName}`
      : `Property Profile — ${settings.businessName}`,
    property?.description
  );

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError('');
    setActiveImageIdx(0);

    fetch(`/api/properties/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Property not found.');
        setProperty(data.property);
        setSimilar(data.similar || []);
        if (data.property?.refCode) {
          void trackAnalyticsEvent('property_view', data.property.refCode);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load property profile.');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="pt-28 pb-20 wrap-editorial space-y-8 animate-pulse">
        <div className="h-6 w-44 bg-[#ece8e1] rounded" />
        <div className="h-[440px] w-full bg-[#ece8e1] rounded-[22px]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-4">
            <div className="h-10 w-2/3 bg-[#ece8e1] rounded" />
            <div className="h-24 w-full bg-[#ece8e1] rounded" />
          </div>
          <div className="lg:col-span-4 h-64 bg-[#ece8e1] rounded-[20px]" />
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="pt-32 pb-24 wrap-editorial text-center space-y-5">
        <p className="eyebrow-label">Property Lookup</p>
        <h1 className="heading-editorial text-[#161616]">
          Listing <strong className="font-medium">not found</strong>
        </h1>
        <p className="text-sm text-[#5f5a52] max-w-md mx-auto">
          {error || 'The requested property profile could not be located.'}
        </p>
        <Link to="/properties" className="btn-p">
          Back to All Properties
        </Link>
      </div>
    );
  }

  const gallery = Array.from(
    new Set([
      property.mainImage,
      ...(Array.isArray(property.galleryImages) ? property.galleryImages : []),
    ])
  ).filter(Boolean);

  const videos = Array.isArray(property.videoUrls)
    ? property.videoUrls.filter(Boolean)
    : [];

  const currentImg = gallery[activeImageIdx] || property.mainImage;
  const areaLabel =
    property.areaDisplay?.trim() ||
    (property.floorAreaSqm > 0 ? `${property.floorAreaSqm} m²` : '—');

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked in some frames
    }
  };

  const isClosed = property.status === 'Sold' || property.status === 'Leased';

  return (
    <div className="pt-[60px] md:pt-[68px] lg:pt-[72px] bg-white">
      {/* Breadcrumb & Share Strip */}
      <div className="border-b border-black/10 bg-[#f7f5f1]">
        <div className="wrap-editorial py-3.5 md:py-4 flex flex-wrap items-center justify-between gap-4 text-xs font-display tracking-[0.1em] uppercase">
          <div className="flex items-center gap-3 text-[#5f5a52] flex-wrap">
            <Link
              to="/properties"
              className="inline-flex items-center gap-1.5 text-[#161616] hover:text-[#8f6a43] transition-colors min-h-[36px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Properties
            </Link>
            <span>/</span>
            <Link
              to={`/properties?propertyCategory=${encodeURIComponent(property.propertyCategory)}`}
              className="hover:text-[#8f6a43] transition-colors"
            >
              {property.propertyCategory}
            </Link>
            <span>/</span>
            <span className="text-[#8f6a43] font-semibold">{property.refCode}</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => toggleWishlist(property.refCode)}
              aria-pressed={isWishlisted(property.refCode)}
              className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer min-h-[36px] ${
                isWishlisted(property.refCode)
                  ? 'text-[#8f6a43] font-semibold'
                  : 'text-[#161616] hover:text-[#8f6a43]'
              }`}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                fill={isWishlisted(property.refCode) ? 'currentColor' : 'none'}
              />
              <span>{isWishlisted(property.refCode) ? 'Saved' : 'Save Property'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 text-[#161616] hover:text-[#8f6a43] transition-colors cursor-pointer min-h-[36px]"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copiedLink ? 'Link Copied' : 'Share Listing'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Closed Transaction Notice (Sold / Leased) */}
      {isClosed && (
        <div className="bg-[#161616] text-white py-3.5 px-4 text-center">
          <p className="font-display text-xs md:text-sm tracking-[0.14em] uppercase">
            <strong className="text-[#e6cfb4]">{property.status.toUpperCase()} —</strong>{' '}
            Property {property.refCode} is no longer on the active market. Explore similar
            available listings below.
          </p>
        </div>
      )}

      {/* Property Image Gallery */}
      <section className="wrap-editorial pt-6 sm:pt-8 md:pt-12">
        <div className="relative h-[280px] sm:h-[400px] md:h-[480px] lg:h-[560px] rounded-[20px] md:rounded-[22px] overflow-hidden bg-[#ece8e1]">
          <img
            key={currentImg}
            src={currentImg}
            alt={`${property.title} architectural view ${activeImageIdx + 1}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-opacity duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous gallery image"
                onClick={() =>
                  setActiveImageIdx((i) => (i - 1 + gallery.length) % gallery.length)
                }
                className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#161616] flex items-center justify-center shadow-lg cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next gallery image"
                onClick={() => setActiveImageIdx((i) => (i + 1) % gallery.length)}
                className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#161616] flex items-center justify-center shadow-lg cursor-pointer transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div className="absolute bottom-4 sm:bottom-5 left-5 sm:left-6 right-5 sm:right-6 flex items-center justify-between text-white text-xs font-display tracking-[0.14em] uppercase">
            <span>
              {property.refCode} · {property.location}
            </span>
            <span className="tabular-nums">
              {activeImageIdx + 1} / {gallery.length}
            </span>
          </div>
        </div>

        {/* Thumbnail Strip */}
        {gallery.length > 1 && (
          <div className="mt-3 sm:mt-4 flex items-center gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-1">
            {gallery.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`relative flex-none w-20 h-14 sm:w-24 sm:h-16 md:w-32 md:h-20 rounded-xl overflow-hidden transition-all cursor-pointer ${
                  activeImageIdx === idx
                    ? 'ring-2 ring-[#b8936a] opacity-100'
                    : 'opacity-60 hover:opacity-90'
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`Thumbnail ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Main Property Details & Sticky Action Card */}
      <section className="wrap-editorial py-8 sm:py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-8 lg:gap-12 items-start">
          {/* Left Specifications & Description */}
          <div className="md:col-span-7 lg:col-span-8 space-y-8 md:space-y-10">
            <div className="space-y-3.5 md:space-y-4 pb-6 md:pb-8 border-b border-black/10">
              <div className="flex flex-wrap items-center gap-3 text-xs font-display font-semibold tracking-[0.14em] uppercase">
                <span className="text-[#8f6a43]">{property.refCode}</span>
                <span>·</span>
                <span className="text-[#161616]">{property.listingType}</span>
                <span>·</span>
                <span
                  className={
                    isClosed
                      ? 'text-red-700'
                      : property.status === 'Reserved' || property.status === 'Under Offer'
                        ? 'text-amber-700'
                        : 'text-emerald-800'
                  }
                >
                  {property.status}
                </span>
                <span>·</span>
                <span className="text-[#5f5a52]">{property.propertyCategory}</span>
              </div>

              <h1 className="heading-editorial text-[#161616]">{property.title}</h1>

              <p className="inline-flex items-center gap-2 text-sm text-[#5f5a52]">
                <MapPin className="w-4 h-4 text-[#8f6a43]" />
                <span>
                  {property.location}
                  {property.wing ? ` · ${property.wing}` : ''}
                </span>
              </p>
            </div>

            {/* Mobile Immediate Price & Action Summary */}
            <div className="md:hidden rounded-[20px] bg-[#f7f5f1] border border-black/10 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <span className="eyebrow-label block">
                    {property.listingType === 'For Rent' ? 'Guide Rent' : 'Guide Price'}
                  </span>
                  <p className="font-display font-medium text-xl sm:text-2xl text-[#161616] tabular-nums">
                    {formatPrice(property.priceKes, property.pricePeriod)}
                  </p>
                </div>
                <span className="text-xs text-[#5f5a52] tabular-nums">
                  KES {property.priceKes.toLocaleString('en-US')}
                </span>
              </div>
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    triggerWhatsApp(
                      property.refCode,
                      `${property.title} in ${property.location}`
                    )
                  }
                  className="btn-p sm w-full"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => openViewingModal(property.refCode)}
                  className="btn-t sm w-full"
                >
                  <Calendar className="w-4 h-4" />
                  Book Viewing
                </button>
              </div>
            </div>

            {/* Key Specifications Grid (adapts cleanly for Residential vs Commercial/Land) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5 sm:gap-6 py-2 border-b border-black/10 pb-6 md:pb-8">
              <div>
                <span className="block text-xs text-[#5f5a52] mb-1">Category</span>
                <span className="font-display font-medium text-base md:text-lg text-[#161616]">
                  {property.propertyCategory}
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#5f5a52] mb-1">Area / Size</span>
                <span className="font-display font-medium text-base md:text-lg text-[#161616] tabular-nums">
                  {areaLabel}
                </span>
              </div>
              {property.bedrooms > 0 && (
                <div>
                  <span className="block text-xs text-[#5f5a52] mb-1">Bedrooms</span>
                  <span className="font-display font-medium text-lg md:text-xl text-[#161616] tabular-nums">
                    {property.bedrooms}
                  </span>
                </div>
              )}
              {property.bathrooms > 0 && (
                <div>
                  <span className="block text-xs text-[#5f5a52] mb-1">Bathrooms</span>
                  <span className="font-display font-medium text-lg md:text-xl text-[#161616] tabular-nums">
                    {property.bathrooms}
                  </span>
                </div>
              )}
              <div>
                <span className="block text-xs text-[#5f5a52] mb-1">Sub-Type</span>
                <span className="font-display font-medium text-base md:text-lg text-[#161616]">
                  {property.propertyType}
                </span>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-4">
              <h2 className="font-display font-medium text-xl text-[#161616]">
                Property Overview
              </h2>
              <p className="text-[#5f5a52] leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>

            {/* Embedded Video Tours & Cinematic Walk-Through Showcase */}
            <CinematicWalkthroughShowcase
              property={property}
              gallery={gallery}
              videos={videos}
              onRequestPrivateTour={() =>
                triggerWhatsApp(
                  property.refCode,
                  `a live private video walkthrough for ${property.title} in ${property.location}`
                )
              }
            />

            {/* Features */}
            <div className="space-y-4 pt-4 border-t border-black/10">
              <h2 className="font-display font-medium text-xl text-[#161616]">
                Property Features &amp; Specifications
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#1f1e1c]">
                {(property.amenities || []).map((feature, idx) => (
                  <li
                    key={idx}
                    className="py-2.5 border-b border-black/10 flex items-center justify-between"
                  >
                    <span>{feature}</span>
                    <span className="text-[11px] font-display uppercase tracking-[0.1em] text-[#8f6a43]">
                      Included
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Floor Plan Section */}
            <div className="space-y-4 pt-4 border-t border-black/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-medium text-xl text-[#161616]">
                  Floor Plan &amp; Site Layout
                </h2>
                <span className="text-xs font-display uppercase tracking-[0.12em] text-[#5f5a52] tabular-nums">
                  {areaLabel} · {property.refCode}
                </span>
              </div>

              {property.floorPlanUrl ? (
                <div className="rounded-[20px] border border-black/10 bg-[#f7f5f1] p-6">
                  {property.floorPlanUrl.toLowerCase().endsWith('.pdf') ? (
                    <a
                      href={property.floorPlanUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-s"
                    >
                      <FileText className="w-4 h-4" />
                      Download Floor Plan PDF
                    </a>
                  ) : (
                    <img
                      src={property.floorPlanUrl}
                      alt={`Floor plan for ${property.refCode}`}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[460px] object-contain rounded-xl"
                    />
                  )}
                </div>
              ) : (
                <div className="rounded-[20px] border border-black/10 bg-[#f7f5f1] p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-display font-medium text-sm text-[#161616]">
                      Measured Floor Plan or Survey Sheet Available
                    </p>
                    <p className="text-xs text-[#5f5a52]">
                      Request the measured CAD layout, office floor plate, or deed plan
                      directly from our advisory team via WhatsApp.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      triggerWhatsApp(
                        property.refCode,
                        `${property.title} in ${property.location}`
                      )
                    }
                    className="btn-s sm shrink-0"
                  >
                    Request Plan on WhatsApp
                  </button>
                </div>
              )}
            </div>

            {/* Dynamic Location Map Context */}
            <div className="space-y-4 pt-4 border-t border-black/10">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-medium text-xl text-[#161616]">
                  {property.location} &amp; Surrounding Amenities
                </h2>
                <Link
                  to="/location"
                  className="hv-l text-xs font-display uppercase tracking-[0.12em] text-[#8f6a43]"
                >
                  All Locations
                </Link>
              </div>
              <KilimaniMap compact locationName={property.location} />
            </div>
          </div>

          {/* Right Sticky Pricing & Inquiry Box (Tablet & Desktop) */}
          <aside className="hidden md:block md:col-span-5 lg:col-span-4">
            <div className="sticky top-24 rounded-[22px] bg-[#f7f5f1] border border-black/10 p-6 lg:p-8 space-y-6">
              <div className="space-y-1 pb-5 border-b border-black/10">
                <span className="eyebrow-label">
                  {property.listingType === 'For Rent' ? 'Guide Rent' : 'Guide Price'}
                </span>
                <p className="font-display font-medium text-2xl lg:text-3xl text-[#161616] tabular-nums">
                  {formatPrice(property.priceKes, property.pricePeriod)}
                </p>
                <p className="text-xs text-[#5f5a52]">
                  KES {property.priceKes.toLocaleString('en-US')}
                  {property.pricePeriod ? ` ${property.pricePeriod}` : ''}
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    triggerWhatsApp(
                      property.refCode,
                      `${property.title} in ${property.location}`
                    )
                  }
                  className="btn-p w-full"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp About {property.refCode}
                </button>

                <button
                  type="button"
                  onClick={() => openViewingModal(property.refCode)}
                  className="btn-t w-full"
                >
                  <Calendar className="w-4 h-4" />
                  Book Inspection / Viewing
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(property.refCode)}
                  aria-pressed={isWishlisted(property.refCode)}
                  className="btn-s w-full"
                >
                  <Bookmark
                    className="w-4 h-4"
                    fill={isWishlisted(property.refCode) ? 'currentColor' : 'none'}
                  />
                  {isWishlisted(property.refCode) ? 'Saved to Shortlist' : 'Save to Wishlist'}
                </button>
              </div>

              <div className="pt-4 border-t border-black/10 space-y-2 text-xs text-[#5f5a52]">
                <p className="font-display font-semibold uppercase tracking-[0.1em] text-[#161616]">
                  Advisory Office
                </p>
                <p>{settings.telephone}</p>
                <p>{settings.email}</p>
                <p>{settings.officeAddress}</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Similar Properties */}
      {similar.length > 0 && (
        <section className="py-14 md:py-24 bg-[#f7f5f1] border-t border-black/10">
          <div className="wrap-editorial">
            <div className="flex items-end justify-between gap-4 mb-8 md:mb-10">
              <div className="space-y-2">
                <p className="eyebrow-label">Related Opportunities</p>
                <h2 className="heading-editorial text-[#161616]">
                  Similar <strong className="font-medium">available properties</strong>
                </h2>
              </div>
              <Link
                to="/properties"
                className="hv-l text-xs font-display uppercase tracking-[0.12em] text-[#8f6a43] whitespace-nowrap"
              >
                View Portfolio
              </Link>
            </div>

            <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-5 -mx-[var(--gutter)] px-[var(--gutter)] pb-2 no-scrollbar md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-8">
              {similar.map((item) => (
                <div
                  key={item.id}
                  className="w-[82vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none"
                >
                  <PropertyCard property={item} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
