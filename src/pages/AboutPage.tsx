import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { PORTFOLIO_IMAGES } from '../config/siteConfig.ts';
import { usePageTitle, useScrollRevealSection } from '../lib/animations.ts';
import { useSite } from '../context/SiteContext.tsx';
import { WordMask } from '../components/WordMask.tsx';

export const AboutPage: React.FC = () => {
  const { settings, openViewingModal } = useSite();
  const ref = useRef<HTMLDivElement | null>(null);
  useScrollRevealSection(ref);

  usePageTitle(
    `About Us — ${settings.businessName}`,
    'Established multi-sector real estate brokerage, property management, development advisory, and investment firm.'
  );

  return (
    <div ref={ref} className="pt-[60px] md:pt-[68px] lg:pt-[72px] bg-white">
      <section className="relative bg-[#161616] text-white py-16 md:py-24 lg:py-28 overflow-hidden">
        <img
          src={PORTFOLIO_IMAGES.hero}
          alt="Architectural exterior representing Aurelia Real Estate"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#161616] via-[#161616]/65 to-transparent" />
        <div className="wrap-editorial relative z-10 max-w-3xl space-y-4 md:space-y-5">
          <p className="eyebrow-label !text-[#e6cfb4]">
            The Practice · {settings.businessName}
          </p>
          <h1 className="heading-editorial text-white">
            A modern standard for <strong className="font-medium">real estate advisory.</strong>
          </h1>
          <p className="text-white/80 text-sm sm:text-base md:text-lg font-light leading-relaxed">
            {settings.companyDescription}
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24 lg:py-28">
        <div className="wrap-editorial grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 lg:gap-12 items-center">
          <div className="md:col-span-6 space-y-5 md:space-y-6">
            <p className="eyebrow-label" data-reveal="up">
              Our Philosophy
            </p>
            <WordMask
              text="Independent insight paired with"
              accent="editorial precision."
              className="heading-editorial text-[#161616]"
            />
            <p className="text-sm sm:text-base text-[#5f5a52] leading-relaxed" data-reveal="up">
              Whether advising a family relocating into a suburban villa, structuring a
              multi-floor corporate office lease, evaluating coastal land, or positioning a
              new residential development, our practice treats every square metre as
              long-term capital and craft.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4" data-reveal="up">
              <Link to="/properties" className="btn-p w-full sm:w-auto">
                Explore Property Portfolio
              </Link>
              <button
                type="button"
                onClick={() => openViewingModal('')}
                className="btn-t w-full sm:w-auto"
              >
                Schedule Consultation
              </button>
            </div>
          </div>

          <div className="md:col-span-6">
            <div
              data-reveal="open"
              className="h-[300px] sm:h-[380px] md:h-[440px] lg:h-[480px] rounded-[20px] md:rounded-[22px] overflow-hidden bg-[#f7f5f1]"
            >
              <img
                src={PORTFOLIO_IMAGES.kitchen}
                alt="Refined residential interior detail"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 lg:py-28 bg-[#f7f5f1]">
        <div className="wrap-editorial grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 lg:gap-12 items-center">
          <div className="md:col-span-6 order-2 md:order-1">
            <div
              data-reveal="open"
              className="h-[300px] sm:h-[380px] md:h-[440px] lg:h-[480px] rounded-[20px] md:rounded-[22px] overflow-hidden bg-[#ebe5da]"
            >
              <img
                src={PORTFOLIO_IMAGES.pool}
                alt="Outdoor architectural courtyard and residences"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="md:col-span-6 order-1 md:order-2 space-y-5 md:space-y-6">
            <p className="eyebrow-label" data-reveal="up">
              Practice Pillars
            </p>
            <WordMask
              text="Three commitments across"
              accent="all asset classes."
              className="heading-editorial text-[#161616]"
            />
            <ul className="space-y-4 text-sm text-[#1f1e1c]" data-reveal="up">
              <li className="py-3 border-b border-black/10">
                <strong className="font-display font-medium block text-base">
                  Multi-Category Market Reach
                </strong>
                <span className="text-[#5f5a52]">
                  Active desks spanning residential sales and leasing, Grade-A corporate
                  offices, retail storefronts, titled land, and new property developments.
                </span>
              </li>
              <li className="py-3 border-b border-black/10">
                <strong className="font-display font-medium block text-base">
                  Transparent Documentation &amp; Conveyancing Liaison
                </strong>
                <span className="text-[#5f5a52]">
                  Structured due diligence coordination across searches, title verification,
                  valuation support, and contract execution.
                </span>
              </li>
              <li className="py-3 border-b border-black/10">
                <strong className="font-display font-medium block text-base">
                  Bespoke Property Marketing &amp; Ongoing Management
                </strong>
                <span className="text-[#5f5a52]">
                  Architectural media presentation and attentive post-acquisition
                  management for private owners and institutional landlords.
                </span>
              </li>
            </ul>
            <Link to="/services" className="go-link" data-reveal="up">
              <span>Our Eight Services</span>
              <span className="go-disc" aria-hidden="true">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
