import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { PORTFOLIO_IMAGES, REAL_ESTATE_SERVICES } from '../config/siteConfig.ts';
import { usePageTitle, useScrollRevealSection } from '../lib/animations.ts';
import { useSite } from '../context/SiteContext.tsx';
import { WordMask } from '../components/WordMask.tsx';

export const ServicesPage: React.FC = () => {
  const { settings, openViewingModal, triggerWhatsApp } = useSite();
  const ref = useRef<HTMLDivElement | null>(null);
  useScrollRevealSection(ref);

  usePageTitle(
    `Real Estate Services — ${settings.businessName}`,
    'Comprehensive real estate sales, rentals and leasing, property management, marketing, investment opportunities, development, and consultancy.'
  );

  return (
    <div ref={ref} className="pt-[60px] md:pt-[68px] lg:pt-[72px] bg-white">
      <section className="relative bg-[#161616] text-white py-16 md:py-24 lg:py-28 overflow-hidden">
        <img
          src={PORTFOLIO_IMAGES.pool}
          alt="Architectural lifestyle estate representing full-spectrum real estate advisory"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#161616] via-[#161616]/70 to-transparent" />
        <div className="wrap-editorial relative z-10 max-w-3xl space-y-4 md:space-y-5">
          <p className="eyebrow-label !text-[#e6cfb4]">
            Advisory &amp; Execution · {settings.businessName}
          </p>
          <h1 className="heading-editorial text-white">
            End-to-end real estate <strong className="font-medium">services.</strong>
          </h1>
          <p className="text-white/80 text-sm sm:text-base md:text-lg font-light leading-relaxed">
            From individual home acquisitions and corporate office leasing to institutional
            asset management and development positioning, every mandate receives senior-led
            discipline.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24 lg:py-28 bg-white">
        <div className="wrap-editorial space-y-12">
          <div className="max-w-2xl space-y-4">
            <p className="eyebrow-label" data-reveal="up">
              Eight Practice Disciplines
            </p>
            <WordMask
              text="Structured support across"
              accent="every stage of ownership."
              className="heading-editorial text-[#161616]"
            />
          </div>

          <div
            data-reveal="cards"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10"
          >
            {REAL_ESTATE_SERVICES.map((svc) => (
              <div
                key={svc.number}
                data-reveal-card
                className="pt-6 border-t border-black/15 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <span className="font-display text-xs font-semibold tracking-[0.18em] text-[#8f6a43] tabular-nums">
                    {svc.number}
                  </span>
                  <h2 className="font-display font-medium text-xl text-[#161616]">
                    {svc.title}
                  </h2>
                  <p className="text-sm text-[#5f5a52] leading-relaxed">{svc.summary}</p>
                </div>

                <button
                  type="button"
                  onClick={() => openViewingModal('')}
                  className="pt-2 self-start inline-flex items-center gap-2 text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#7a5a39] hover:text-[#161616] transition-colors cursor-pointer"
                >
                  <span className="hv-l">Enquire on {svc.title.split(' ')[0]}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-[#f7f5f1] border-t border-black/10">
        <div className="wrap-editorial grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center">
          <div className="md:col-span-7 space-y-4">
            <p className="eyebrow-label">List or Mandate With Us</p>
            <h2 className="heading-editorial text-[#161616]">
              Partner with an established{' '}
              <strong className="font-medium">advisory desk.</strong>
            </h2>
            <p className="text-sm sm:text-base text-[#5f5a52] leading-relaxed max-w-2xl">
              Whether placing a residential estate on the market, launching a multi-unit
              development, or seeking ongoing management for commercial tenants, schedule a
              confidential briefing with our team.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openViewingModal('')}
                className="btn-p w-full sm:w-auto"
              >
                Schedule Advisory Meeting
              </button>
              <button
                type="button"
                onClick={() => triggerWhatsApp()}
                className="btn-t w-full sm:w-auto"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Advisory Desk
              </button>
              <Link to="/properties" className="btn-s w-full sm:w-auto">
                View Active Listings
              </Link>
            </div>
          </div>

          <div className="md:col-span-5">
            <div className="h-[280px] md:h-[360px] rounded-[20px] overflow-hidden bg-[#ebe5da]">
              <img
                src={PORTFOLIO_IMAGES.living}
                alt="Architectural reception lounge"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
