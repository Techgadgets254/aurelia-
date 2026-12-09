import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { MARKET_HUBS, PORTFOLIO_IMAGES } from '../config/siteConfig.ts';
import { usePageTitle } from '../lib/animations.ts';
import { useSite } from '../context/SiteContext.tsx';
import { KilimaniMap } from '../components/KilimaniMap.tsx';

export const LocationPage: React.FC = () => {
  const { settings, openViewingModal } = useSite();
  const [selectedHubId, setSelectedHubId] = useState<string>(MARKET_HUBS[0].id);

  const selectedHub =
    MARKET_HUBS.find((h) => h.id === selectedHubId) || MARKET_HUBS[0];

  usePageTitle(
    `Locations & Key Markets — ${settings.businessName}`,
    'Explore prime real estate markets across Nairobi and the Kenyan Coast with live verified amenities and active property availability.'
  );

  return (
    <div className="pt-[60px] md:pt-[68px] lg:pt-[72px] bg-white">
      <section className="relative bg-[#161616] text-white py-14 sm:py-20 md:py-24 overflow-hidden">
        <img
          src={PORTFOLIO_IMAGES.skyline}
          alt="Urban corridors and leafy residential districts"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#161616] via-[#161616]/70 to-transparent" />
        <div className="wrap-editorial relative z-10 max-w-3xl space-y-4 md:space-y-5">
          <p className="eyebrow-label !text-[#e6cfb4]">
            Geographic Reach · {settings.businessName}
          </p>
          <h1 className="heading-editorial text-white">
            Prime markets across <strong className="font-medium">key destinations.</strong>
          </h1>
          <p className="text-sm sm:text-base text-white/80 font-light leading-relaxed">
            Inspect active urban, suburban, commercial, and coastal corridors. Select any
            location below to examine surrounding retail, education, healthcare, and
            transit connectivity via live Google Maps data.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 md:py-24">
        <div className="wrap-editorial space-y-8">
          {/* Interactive Market Selector */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="eyebrow-label">Select Market Hub</p>
              <h2 className="heading-editorial text-[#161616]">
                {selectedHub.name} <strong className="font-medium">neighbourhood</strong>
              </h2>
              <p className="text-sm text-[#5f5a52]">{selectedHub.focus}</p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 w-full md:w-auto">
              <Link
                to={`/properties?location=${encodeURIComponent(selectedHub.name.split('&')[0].trim())}`}
                className="btn-s w-full sm:w-auto shrink-0"
              >
                Properties in {selectedHub.name.split('&')[0].trim()}
              </Link>
              <button
                type="button"
                onClick={() => openViewingModal('')}
                className="btn-p w-full sm:w-auto shrink-0"
              >
                Book Area Tour
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {MARKET_HUBS.map((hub) => {
              const active = hub.id === selectedHubId;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setSelectedHubId(hub.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-display font-semibold tracking-[0.08em] uppercase whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#161616] text-white'
                      : 'bg-[#f7f5f1] text-[#5f5a52] hover:bg-[#ebe5da]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 text-[#b8936a]" />
                  <span>{hub.name}</span>
                </button>
              );
            })}
          </div>

          <KilimaniMap
            locationName={selectedHub.name}
            coordinates={selectedHub.coords}
          />

          <div className="pt-8 border-t border-black/10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm text-[#5f5a52]">
            <div className="space-y-2">
              <h3 className="font-display font-medium text-base text-[#161616]">
                Residential &amp; Family Enclaves
              </h3>
              <p className="leading-relaxed">
                Leafy estates across Karen, Runda, Lavington, and Kilimani offering privacy,
                diplomatic security, and proximity to leading international schools.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-display font-medium text-base text-[#161616]">
                Commercial &amp; Financial Hubs
              </h3>
              <p className="leading-relaxed">
                Grade-A offices, corporate compounds, and flagship retail showrooms situated
                in Westlands, Riverside, and Upper Hill corridors.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-display font-medium text-base text-[#161616]">
                Coastal &amp; Lifestyle Regions
              </h3>
              <p className="leading-relaxed">
                Oceanfront villas, holiday apartments, and scenic serviced land across Nyali,
                Diani Coast, Nanyuki, and emerging growth corridors.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
