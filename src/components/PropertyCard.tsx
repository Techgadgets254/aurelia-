import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark, Film, MapPin, MessageCircle } from 'lucide-react';
import type { PropertyRecord } from '../db/schema.ts';
import { useSite } from '../context/SiteContext.tsx';

interface PropertyCardProps {
  property: PropertyRecord;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({ property }) => {
  const { formatPrice, triggerWhatsApp, isWishlisted, toggleWishlist } = useSite();
  const saved = isWishlisted(property.refCode);
  const secondaryImage =
    Array.isArray(property.galleryImages) && property.galleryImages.length > 1
      ? property.galleryImages[1]
      : property.mainImage;

  const hasVideo = Array.isArray(property.videoUrls) && property.videoUrls.length > 0;
  const sizeLabel =
    property.areaDisplay?.trim() ||
    (property.floorAreaSqm > 0 ? `${property.floorAreaSqm} m²` : '');

  const specParts = [
    property.propertyCategory,
    property.bedrooms > 0 ? `${property.bedrooms} Bed` : null,
    property.bathrooms > 0 && property.bedrooms === 0 ? `${property.bathrooms} Bath` : null,
    sizeLabel || null,
  ].filter(Boolean);

  return (
    <article
      data-reveal-card
      className="prop-card group relative flex flex-col"
    >
      {/* Wishlist Bookmark Toggle */}
      <button
        type="button"
        aria-label={saved ? `Remove ${property.refCode} from saved` : `Save ${property.refCode} to wishlist`}
        aria-pressed={saved}
        title={saved ? 'Saved to wishlist' : 'Bookmark property'}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleWishlist(property.refCode);
        }}
        className={`absolute top-3 right-3 z-20 w-10 h-10 rounded-xl backdrop-blur-md flex items-center justify-center transition-all duration-200 cursor-pointer shadow-sm ${
          saved
            ? 'bg-[#161616] text-[#e6cfb4] scale-105'
            : 'bg-white/90 text-[#161616] hover:bg-white'
        }`}
      >
        <Bookmark
          className="w-4 h-4"
          fill={saved ? 'currentColor' : 'none'}
        />
      </button>

      <Link
        to={`/properties/${property.slug}`}
        className="flex flex-col flex-1 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8936a] rounded-[20px]"
      >
        <div className="prop-card-media">
          <img
            src={property.mainImage}
            alt={`${property.title} in ${property.location}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="primary-img absolute inset-0 w-full h-full object-cover"
          />
          {secondaryImage && secondaryImage !== property.mainImage && (
            <img
              src={secondaryImage}
              alt={`${property.title} secondary angle`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="secondary-img absolute inset-0 w-full h-full object-cover opacity-0"
            />
          )}

          {/* Subtle Reference, Listing Type & Availability Status Line (Zero-pill discipline) */}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
          <div className="absolute bottom-3 left-3.5 right-3.5 sm:bottom-4 sm:left-5 sm:right-5 flex items-center justify-between gap-2 text-[11px] sm:text-xs font-display tracking-[0.1em] sm:tracking-[0.12em] uppercase text-white">
            <span className="min-w-0 font-semibold flex items-center gap-1.5 sm:gap-2 truncate">
              <span className="truncate">{property.refCode}</span>
              <span className="text-white/60 shrink-0">·</span>
              <span className="text-[#e6cfb4] shrink-0">{property.listingType}</span>
            </span>

            <span className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {hasVideo && (
                <Film
                  className="w-3.5 h-3.5 text-[#e6cfb4]"
                  aria-label="Includes property video"
                />
              )}
              <span
                className={`font-medium ${
                  property.status === 'Sold' || property.status === 'Leased'
                    ? 'text-red-200'
                    : property.status === 'Reserved' || property.status === 'Under Offer'
                      ? 'text-[#f6eadb]'
                      : 'text-white/95'
                }`}
              >
                {property.status}
              </span>
            </span>
          </div>
        </div>

        <div className="prop-card-meta min-w-0 pt-4 md:pt-5 flex-1 flex flex-col justify-between gap-3.5 md:gap-4">
          <div className="min-w-0 space-y-1.5 md:space-y-2">
            {/* Unboxed metadata with typographic separators */}
            <p className="text-[11px] sm:text-xs text-[#5f5a52] font-display tracking-[0.06em] uppercase tabular-nums truncate">
              {specParts.join(' · ')}
            </p>
            <h3 className="font-display font-normal text-[15px] sm:text-[17px] lg:text-[19px] leading-snug text-[#161616] break-words">
              {property.title}
            </h3>
            <p className="inline-flex items-center gap-1.5 text-xs text-[#5f5a52] max-w-full">
              <MapPin className="w-3.5 h-3.5 text-[#8f6a43] shrink-0" />
              <span className="truncate">{property.location}</span>
            </p>
          </div>

          <div className="pt-3 border-t border-black/10 flex items-center justify-between gap-2 sm:gap-3">
            <div className="min-w-0">
              <span className="block text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#5f5a52] font-display">
                {property.listingType === 'For Rent' ? 'Guide Rent' : 'Guide Price'}
              </span>
              <span className="font-display font-medium text-[15px] sm:text-base lg:text-lg leading-tight text-[#161616] tabular-nums truncate block">
                {formatPrice(property.priceKes, property.pricePeriod)}
              </span>
            </div>

            <span className="go-link shrink-0">
              <span className="hidden xl:inline">View</span>
              <span className="go-disc" aria-hidden="true">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </span>
          </div>
        </div>
      </Link>

      {/* Direct WhatsApp inquiry trigger */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          triggerWhatsApp(property.refCode, `${property.title} in ${property.location}`);
        }}
        aria-label={`WhatsApp inquiry for ${property.refCode}`}
        title={`Enquire on WhatsApp about ${property.refCode}`}
        className="mt-3 self-start inline-flex items-center gap-1.5 text-xs font-display font-medium tracking-[0.08em] uppercase text-[#7a5a39] hover:text-[#161616] transition-colors cursor-pointer py-1"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        <span className="hv-l">WhatsApp {property.refCode}</span>
      </button>
    </article>
  );
};
