import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  ChevronDown,
  Compass,
  Landmark,
  Layers,
  MapPin,
  Phone,
  Plus,
  Quote,
  Search,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import {
  MARKET_HUBS,
  PORTFOLIO_IMAGES,
  PROPERTY_CATEGORIES,
  REAL_ESTATE_SERVICES,
} from '../config/siteConfig.ts';
import type { ClientReviewRecord, PropertyRecord } from '../db/schema.ts';
import {
  INTERNEST_EASE,
  prefersReducedMotion,
  usePageTitle,
  useScrollRevealSection,
} from '../lib/animations.ts';
import { useSite } from '../context/SiteContext.tsx';
import { WordMask } from '../components/WordMask.tsx';
import { PropertyCard } from '../components/PropertyCard.tsx';
import { BrandLogo } from '../components/BrandLogo.tsx';

interface HotspotItem {
  id: string;
  x: string;
  y: string;
  kicker: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const ADVISORY_HOTSPOTS: HotspotItem[] = [
  {
    id: 'residential',
    x: '28%',
    y: '46%',
    kicker: '01 · Residential & Luxury',
    title: 'Apartments, Villas & Signature Homes',
    description:
      'Representing thoughtfully finished residences, gated townhouses, family villas, and coastal retreats vetted for construction integrity and title clarity.',
    icon: <Building2 className="w-4 h-4" />,
  },
  {
    id: 'commercial',
    x: '54%',
    y: '34%',
    kicker: '02 · Commercial & Office',
    title: 'Grade-A Workspaces & Retail',
    description:
      'Flexible commercial floor plates, headquarters compounds, and high-street retail spaces aligned with corporate occupiers and established retailers.',
    icon: <Layers className="w-4 h-4" />,
  },
  {
    id: 'land',
    x: '72%',
    y: '62%',
    kicker: '03 · Land & Developments',
    title: 'Serviced Land & New Projects',
    description:
      'Freehold and long-leasehold land parcels alongside newly delivered residential and mixed-use schemes curated for developers and private buyers.',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: 'management',
    x: '42%',
    y: '68%',
    kicker: '04 · Asset Stewardship',
    title: 'Leasing & Property Management',
    description:
      'Dedicated tenant onboarding, rental administration, facilities maintenance, and ongoing owner reporting protecting asset condition over time.',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
  {
    id: 'investment',
    x: '65%',
    y: '48%',
    kicker: '05 · Advisory & Capital',
    title: 'Investment & Transaction Guidance',
    description:
      'Objective valuations, marketing campaigns, buyer-seller coordination, and legal due diligence support across residential and income portfolios.',
    icon: <Landmark className="w-4 h-4" />,
  },
];

const GALLERY_ITEMS = [
  {
    src: PORTFOLIO_IMAGES.living,
    title: 'Luxury Homes & Penthouses',
    caption: 'Architectural living spaces across premier urban and suburban addresses',
    span: 'md:col-span-7',
  },
  {
    src: PORTFOLIO_IMAGES.kitchen,
    title: 'Bespoke Residential Interiors',
    caption: 'Apartments, villas, and turnkey family residences',
    span: 'md:col-span-5',
  },
  {
    src: PORTFOLIO_IMAGES.hero,
    title: 'Commercial & New Developments',
    caption: 'Grade-A offices, flagship retail, and modern mixed-use towers',
    span: 'md:col-span-5',
  },
  {
    src: PORTFOLIO_IMAGES.pool,
    title: 'Villas, Resorts & Lifestyle Estates',
    caption: 'Private gardens, coastal sanctuaries, and courtyard leisure decks',
    span: 'md:col-span-7',
  },
];

const FAQ_ITEMS = [
  {
    q: 'What types of properties does your company represent?',
    a: 'We list residential apartments, houses and villas, luxury homes, commercial buildings, office spaces, retail showrooms, serviced land and plots, new developments, and multi-unit investment properties across multiple destinations.',
  },
  {
    q: 'Do you handle both property sales and rentals or leasing?',
    a: 'Yes. Every property in our catalogue is clearly marked For Sale or For Rent, allowing residential buyers, corporate tenants, retailers, and long-term investors to filter listings seamlessly.',
  },
  {
    q: 'Which advisory services do you provide beyond property brokerage?',
    a: 'Alongside buyer and seller assistance, our team delivers property management, dedicated property marketing, leasing administration, development positioning, and independent real estate consultancy.',
  },
  {
    q: 'Can business details, prices, and listings be updated as our portfolio grows?',
    a: 'Yes. Our administrative command portal supports unlimited property listings across any location or category, complete with gallery images, floor plans, videos, availability controls, and editable company settings.',
  },
];

let introPlayedThisLoad = false;

export const HomePage: React.FC = () => {
  const { settings, formatPrice } = useSite();
  const navigate = useNavigate();
  const pageRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  usePageTitle(
    `${settings.businessName} — Residential, Commercial & Investment Real Estate`,
    'Explore apartments, villas, luxury homes, offices, retail spaces, land, new developments, and investment properties for sale or rent.'
  );

  const [showIntro, setShowIntro] = useState(
    () => !introPlayedThisLoad && !prefersReducedMotion()
  );
  const [featuredProperties, setFeaturedProperties] = useState<PropertyRecord[]>([]);
  const [newDevelopments, setNewDevelopments] = useState<PropertyRecord[]>([]);
  const [clientReviews, setClientReviews] = useState<ClientReviewRecord[]>([]);
  const [activeReviewIdx, setActiveReviewIdx] = useState(0);
  const [reviewSummary, setReviewSummary] = useState({ averageRating: 5.0, totalCount: 0 });
  const [availableLocations, setAvailableLocations] = useState<string[]>([]);
  const [activeHotspot, setActiveHotspot] = useState<string>('residential');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(
    null
  );

  // Hero search bar state (Location, Category, Sale/Rent)
  const [searchLocation, setSearchLocation] = useState('all');
  const [searchCategory, setSearchCategory] = useState('all');
  const [searchListingType, setSearchListingType] = useState('all');
  const [openDropdown, setOpenDropdown] = useState<'location' | 'category' | 'intent' | null>(null);

  const revealRefreshKey = `${featuredProperties.length}-${newDevelopments.length}-${clientReviews.length}`;
  useScrollRevealSection(pageRef, revealRefreshKey);

  // Fetch curated multi-category featured listings, New Developments & Google Client Reviews
  useEffect(() => {
    fetch('/api/properties?featured=true')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.properties)) {
          setFeaturedProperties(data.properties.slice(0, 6));
        }
        if (Array.isArray(data.facets?.locations)) {
          setAvailableLocations(data.facets.locations);
        }
      })
      .catch(() => {});

    fetch('/api/properties?newDevelopment=true')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.properties)) {
          setNewDevelopments(data.properties.slice(0, 6));
        }
      })
      .catch(() => {});

    fetch('/api/reviews')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.reviews)) {
          setClientReviews(data.reviews);
        }
        if (data.summary) {
          setReviewSummary({
            averageRating: Number(data.summary.averageRating) || 5.0,
            totalCount: Number(data.summary.totalCount) || 0,
          });
        }
      })
      .catch(() => {});
  }, []);

  // Internest intro & hero entrance choreography
  useEffect(() => {
    if (prefersReducedMotion()) {
      setShowIntro(false);
      return;
    }

    const runHeroEntrance = () => {
      const heroEl = heroRef.current;
      if (!heroEl) return;
      const words = heroEl.querySelectorAll('.hero-word');
      const lead = heroEl.querySelector('.hero-lead');
      const sb = heroEl.querySelector('.hero-sb');
      const foot = heroEl.querySelector('.hero-foot');

      const tl = gsap.timeline({ defaults: { ease: INTERNEST_EASE } });
      tl.fromTo(
        words,
        { yPercent: 120, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 1.05, stagger: 0.08, clearProps: 'transform,opacity' },
        0.05
      )
        .fromTo(
          lead,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.85, clearProps: 'transform,opacity' },
          0.35
        )
        .fromTo(
          sb,
          { y: 24, opacity: 0, scale: 0.98 },
          { y: 0, opacity: 1, scale: 1, duration: 0.9, clearProps: 'transform,opacity' },
          0.5
        )
        .fromTo(
          foot,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, clearProps: 'transform,opacity' },
          0.7
        );
    };

    if (showIntro) {
      introPlayedThisLoad = true;
      const timer = window.setTimeout(() => {
        setShowIntro(false);
        requestAnimationFrame(runHeroEntrance);
      }, 800);
      return () => window.clearTimeout(timer);
    } else {
      runHeroEntrance();
    }
  }, [showIntro]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.hero-sb')) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchLocation !== 'all') params.set('location', searchLocation);
    if (searchCategory !== 'all') params.set('propertyCategory', searchCategory);
    if (searchListingType !== 'all') params.set('listingType', searchListingType);
    navigate(`/properties${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const selectedHotspot =
    ADVISORY_HOTSPOTS.find((h) => h.id === activeHotspot) || ADVISORY_HOTSPOTS[0];

  const locationChoices =
    availableLocations.length > 0
      ? availableLocations
      : [
          'Karen, Nairobi',
          'Westlands, Nairobi',
          'Kilimani, Nairobi',
          'Upper Hill, Nairobi',
          'Runda, Nairobi',
          'Lavington, Nairobi',
          'Nyali, Mombasa',
          'Diani Beach, Kwale',
        ];

  return (
    <div ref={pageRef}>
      {/* Signature Architectural Curtain Lift Reveal */}
      <AnimatePresence>
        {showIntro && (
          <motion.div
            key="internest-curtain"
            aria-hidden="true"
            initial={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ duration: 0.78, ease: [0.77, 0, 0.175, 1] }}
            className="fixed inset-0 z-50 bg-[#161616] flex flex-col items-center justify-center text-white px-6"
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center gap-5"
            >
              <BrandLogo variant="curtain" light />
              <div className="w-32 h-px bg-white/15 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: 'left center' }}
                  className="h-full w-full bg-[#e6cfb4]"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. CINEMATIC HERO SECTION */}
      <section
        ref={heroRef}
        className="hero-landscape-safe relative min-h-[min(92svh,640px)] sm:min-h-[min(88svh,760px)] lg:min-h-[min(92svh,840px)] h-auto flex flex-col justify-end bg-[#161616] text-white overflow-x-clip pt-[76px] sm:pt-[88px] pb-6 md:pb-12"
      >
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <img
            src={PORTFOLIO_IMAGES.hero}
            alt="Modern residential and commercial architecture curated by Aurelia Real Estate"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover hero-ken-burns"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-black/85" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-transparent to-transparent" />
        </div>

        <div className="wrap-editorial relative z-10 flex flex-col gap-4 sm:gap-5 md:gap-7">
          <div className="max-w-3xl space-y-2.5 md:space-y-4">
            <p className="eyebrow-label !text-[#e6cfb4]">
              Sales · Leasing · Advisory
            </p>
            <h1 className="font-display font-light text-[clamp(1.75rem,5vw,4.75rem)] leading-[1.08] tracking-[-0.025em] text-white break-words">
              {['Spaces', 'of', 'lasting'].map((w, i) => (
                <span key={i} className="rv-w mr-[0.22em]">
                  <span className="rv-i hero-word">{w}</span>
                </span>
              ))}
              <br className="hidden sm:inline" />
              {['architectural', 'value'].map((w, i) => (
                <span key={`b-${i}`} className="rv-w mr-[0.22em]">
                  <span className="rv-i hero-word font-medium">{w}</span>
                </span>
              ))}
            </h1>
            <p className="hero-lead hidden md:block text-base md:text-lg font-light text-white/85 max-w-xl leading-relaxed">
              Curated homes, commercial spaces, land, and new developments across premier addresses.
            </p>
          </div>

          {/* Search Bar: Sleek single-row mobile bar; crisp multi-filter capsule on md+/lg+ */}
          <form
            onSubmit={handleHeroSearchSubmit}
            className="hero-sb relative w-full max-w-4xl bg-white text-[#161616] rounded-2xl lg:rounded-full p-1.5 md:p-2 shadow-2xl grid grid-cols-[1fr_auto] md:grid-cols-[1fr_1fr_1fr_auto] items-center gap-1.5 md:gap-1"
          >
            {/* Location Field (Tablet & Desktop) */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((d) => (d === 'location' ? null : 'location'))
                }
                className="w-full min-h-[48px] px-4 lg:px-5 py-2.5 text-left flex items-center justify-between gap-2 rounded-xl lg:rounded-full hover:bg-[#f7f5f1] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-[10px] font-display font-semibold uppercase tracking-[0.14em] text-[#8f6a43]">
                    Location
                  </span>
                  <span className="block text-sm font-medium text-[#161616] truncate">
                    {searchLocation === 'all' ? 'All Locations' : searchLocation}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-[#5f5a52] transition-transform duration-300 ${
                    openDropdown === 'location' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'location' && (
                <div className="absolute left-0 w-[min(calc(100vw-32px),18rem)] max-h-72 overflow-y-auto top-[calc(100%+10px)] bg-white rounded-2xl shadow-2xl border border-black/10 p-2.5 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchLocation('all');
                      setOpenDropdown(null);
                    }}
                    className={`w-full min-h-[40px] text-left px-3.5 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                      searchLocation === 'all'
                        ? 'bg-[#161616] text-white font-medium'
                        : 'hover:bg-[#f7f5f1] text-[#161616]'
                    }`}
                  >
                    All Locations
                  </button>
                  {locationChoices.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => {
                        setSearchLocation(loc);
                        setOpenDropdown(null);
                      }}
                      className={`w-full min-h-[40px] text-left px-3.5 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                        searchLocation === loc
                          ? 'bg-[#161616] text-white font-medium'
                          : 'hover:bg-[#f7f5f1] text-[#161616]'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Category Field (Always visible — sleek single selector on mobile) */}
            <div className="relative md:border-l md:border-black/10">
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((d) => (d === 'category' ? null : 'category'))
                }
                className="w-full min-h-[48px] px-3.5 sm:px-4 lg:px-5 py-2 text-left flex items-center justify-between gap-2 rounded-xl lg:rounded-full hover:bg-[#f7f5f1] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-[10px] font-display font-semibold uppercase tracking-[0.14em] text-[#8f6a43]">
                    Category
                  </span>
                  <span className="block text-sm font-medium text-[#161616] truncate">
                    {searchCategory === 'all' ? 'All Properties' : searchCategory}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-[#5f5a52] transition-transform duration-300 ${
                    openDropdown === 'category' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'category' && (
                <div className="absolute left-0 w-[min(calc(100vw-32px),18rem)] max-h-72 overflow-y-auto bottom-[calc(100%+10px)] md:bottom-auto md:top-[calc(100%+10px)] bg-white rounded-2xl shadow-2xl border border-black/10 p-2.5 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchCategory('all');
                      setOpenDropdown(null);
                    }}
                    className={`w-full min-h-[40px] text-left px-3.5 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                      searchCategory === 'all'
                        ? 'bg-[#161616] text-white font-medium'
                        : 'hover:bg-[#f7f5f1] text-[#161616]'
                    }`}
                  >
                    All Property Categories
                  </button>
                  {PROPERTY_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSearchCategory(cat);
                        setOpenDropdown(null);
                      }}
                      className={`w-full min-h-[40px] text-left px-3.5 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                        searchCategory === cat
                          ? 'bg-[#161616] text-white font-medium'
                          : 'hover:bg-[#f7f5f1] text-[#161616]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sale / Rent Field (Tablet & Desktop) */}
            <div className="relative hidden md:block md:border-l md:border-black/10">
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((d) => (d === 'intent' ? null : 'intent'))
                }
                className="w-full min-h-[48px] px-4 lg:px-5 py-2.5 text-left flex items-center justify-between gap-2 rounded-xl lg:rounded-full hover:bg-[#f7f5f1] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-[10px] font-display font-semibold uppercase tracking-[0.14em] text-[#8f6a43]">
                    Transaction
                  </span>
                  <span className="block text-sm font-medium text-[#161616] truncate">
                    {searchListingType === 'all' ? 'For Sale & Rent' : searchListingType}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-[#5f5a52] transition-transform duration-300 ${
                    openDropdown === 'intent' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'intent' && (
                <div className="absolute right-0 lg:left-0 lg:right-auto w-56 top-[calc(100%+10px)] bg-white rounded-2xl shadow-2xl border border-black/10 p-2.5 z-30">
                  {[
                    { value: 'all', label: 'For Sale & For Rent' },
                    { value: 'For Sale', label: 'For Sale' },
                    { value: 'For Rent', label: 'For Rent / Lease' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setSearchListingType(opt.value);
                        setOpenDropdown(null);
                      }}
                      className={`w-full min-h-[40px] text-left px-3.5 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                        searchListingType === opt.value
                          ? 'bg-[#161616] text-white font-medium'
                          : 'hover:bg-[#f7f5f1] text-[#161616]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn-p !rounded-xl lg:!rounded-full h-[48px] md:h-[52px] px-5 md:px-7 whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span className="md:hidden">Search</span>
              <span className="hidden md:inline">Explore Portfolio</span>
            </button>
          </form>

          {/* 1-Tap Quick Portfolio & Direct Call Access (Zero Scroll Required) */}
          <div className="hero-foot flex flex-wrap items-center justify-between gap-3 text-[11px] sm:text-xs font-display tracking-[0.1em] uppercase text-white/90">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full py-0.5">
              <Link
                to="/properties?listingType=For+Sale"
                className="min-h-[36px] px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white inline-flex items-center whitespace-nowrap shrink-0 transition-colors"
              >
                For Sale
              </Link>
              <Link
                to="/properties?listingType=For+Rent"
                className="min-h-[36px] px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white inline-flex items-center whitespace-nowrap shrink-0 transition-colors"
              >
                For Rent
              </Link>
              <Link
                to="/properties?newDevelopment=true"
                className="min-h-[36px] px-3 rounded-lg bg-[#e6cfb4]/25 hover:bg-[#e6cfb4]/35 text-[#e6cfb4] inline-flex items-center whitespace-nowrap shrink-0 transition-colors"
              >
                New Developments
              </Link>
              <a
                href={`tel:${settings.telephone}`}
                className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors tabular-nums"
              >
                <Phone className="w-3 h-3 text-[#e6cfb4]" />
                <span>{settings.telephone}</span>
              </a>
            </div>

            <button
              type="button"
              onClick={() =>
                document.getElementById('brand-intro')?.scrollIntoView({ behavior: 'smooth' })
              }
              className="hidden sm:inline-flex items-center gap-2 text-white/80 hover:text-white transition-colors cursor-pointer py-1 shrink-0"
            >
              <ChevronDown className="w-4 h-4 animate-bounce" />
              <span>Explore</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. BRAND INTRODUCTION (Split Storytelling) */}
      <section id="brand-intro" className="py-10 sm:py-14 md:py-20 lg:py-24 bg-white">
        <div className="wrap-editorial grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-8 lg:gap-16 items-stretch">
          <div className="md:col-span-6 lg:col-span-5 flex flex-col justify-center space-y-4 md:space-y-5 min-w-0">
            <p className="eyebrow-label" data-reveal="up">
              01 · About {settings.businessName}
            </p>
            <WordMask
              text="Measured representation"
              accent="across every asset class."
              className="heading-editorial text-[#161616]"
            />
            <p className="text-sm sm:text-base text-[#5f5a52] leading-relaxed line-clamp-3 md:line-clamp-none" data-reveal="up">
              {settings.companyDescription}
            </p>

            <div
              className="grid grid-cols-3 gap-3 sm:gap-5 pt-3 border-t border-black/10"
              data-reveal="up"
            >
              <div>
                <span className="block font-display font-light text-xl sm:text-3xl lg:text-4xl text-[#161616] tabular-nums">
                  10
                </span>
                <span className="text-[11px] sm:text-xs text-[#5f5a52]">Asset classes</span>
              </div>
              <div>
                <span className="block font-display font-light text-xl sm:text-3xl lg:text-4xl text-[#161616] tabular-nums">
                  8
                </span>
                <span className="text-[11px] sm:text-xs text-[#5f5a52]">Core services</span>
              </div>
              <div>
                <span className="block font-display font-light text-lg sm:text-2xl lg:text-3xl text-[#161616] leading-tight">
                  Sale &amp; Lease
                </span>
                <span className="text-[11px] sm:text-xs text-[#5f5a52]">Full advisory</span>
              </div>
            </div>

            <div className="pt-1" data-reveal="up">
              <Link to="/about" className="go-link">
                <span>Our Practice</span>
                <span className="go-disc" aria-hidden="true">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </Link>
            </div>
          </div>

          <div className="md:col-span-6 lg:col-span-7">
            <div
              data-reveal="open"
              className="relative h-[240px] sm:h-[340px] md:h-full min-h-[240px] md:min-h-[400px] rounded-[20px] md:rounded-[22px] overflow-hidden bg-[#f7f5f1]"
            >
              <img
                src={PORTFOLIO_IMAGES.living}
                alt="Curated living room interior showcasing architectural craftsmanship"
                loading="lazy"
                referrerPolicy="no-referrer"
                data-parallax="image"
                className="w-full h-full object-cover scale-105"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. CURATED PORTFOLIO ACROSS CATEGORIES & LOCATIONS */}
      <section className="py-10 sm:py-14 md:py-20 lg:py-24 bg-[#f7f5f1]">
        <div className="wrap-editorial">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-8 md:mb-12">
            <div className="space-y-2.5 md:space-y-3 max-w-2xl">
              <p className="eyebrow-label" data-reveal="up">
                02 · Curated Selection
              </p>
              <WordMask
                text="Selected properties across"
                accent="sectors and locations."
                className="heading-editorial text-[#161616]"
              />
              <p className="hidden sm:block text-sm sm:text-base text-[#5f5a52]" data-reveal="up">
                Residential villas, penthouses, offices, retail spaces, and prime developments open for viewing.
              </p>
            </div>

            <Link to="/properties" className="go-link shrink-0" data-reveal="up">
              <span>All Properties</span>
              <span className="go-disc" aria-hidden="true">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </Link>
          </div>

          <div
            data-reveal="cards"
            className="flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-5 -mx-[var(--gutter)] px-[var(--gutter)] pb-3 no-scrollbar md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-x-7 lg:gap-x-8 md:gap-y-12"
          >
            {featuredProperties.map((prop) => (
              <div
                key={prop.id}
                className="w-[82vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none"
              >
                <PropertyCard property={prop} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. NEW DEVELOPMENTS SHOWCASE (Marked from Admin Portal) */}
      {newDevelopments.length > 0 && (() => {
        const flagship = newDevelopments[0];
        const secondary = newDevelopments.slice(1);
        const flagshipSize =
          flagship.areaDisplay?.trim() ||
          (flagship.floorAreaSqm > 0 ? `${flagship.floorAreaSqm} m²` : '');

        return (
          <section className="py-16 md:py-24 lg:py-28 bg-[#161616] text-white on-dark">
            <div className="wrap-editorial space-y-12 md:space-y-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-3 md:space-y-4 max-w-2xl">
                  <p className="eyebrow-label !text-[#e6cfb4]" data-reveal="up">
                    03 · New Developments
                  </p>
                  <WordMask
                    text="Newly delivered releases"
                    accent="and architectural enclaves."
                    className="heading-editorial text-white"
                  />
                  <p className="text-sm sm:text-base text-[#a9a39a] leading-relaxed" data-reveal="up">
                    Direct developer and newly completed releases curated for handover
                    readiness, design integrity, and enduring asset value.
                  </p>
                </div>

                <Link
                  to="/properties?newDevelopment=true"
                  className="go-link !text-white shrink-0"
                  data-reveal="up"
                >
                  <span>All New Developments</span>
                  <span className="go-disc" aria-hidden="true">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </Link>
              </div>

              {/* Flagship Editorial Split Release */}
              <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <Link
                  to={`/properties/${flagship.slug}`}
                  data-reveal="open"
                  className="lg:col-span-7 group relative aspect-[4/3] sm:aspect-[16/10] rounded-[22px] overflow-hidden bg-[#222220] block"
                >
                  <img
                    src={flagship.mainImage}
                    alt={`${flagship.title} in ${flagship.location}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    data-parallax="image"
                    className="w-full h-full object-cover scale-105 transition-transform duration-1000 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 sm:bottom-7 sm:left-7 sm:right-7 flex items-center justify-between gap-3 text-xs font-display tracking-[0.14em] uppercase text-white">
                    <span className="text-[#e6cfb4] font-semibold">
                      01 · {flagship.refCode} · Flagship Development
                    </span>
                    <span className="text-white/90">{flagship.status}</span>
                  </div>
                </Link>

                <div className="lg:col-span-5 space-y-6" data-reveal="up">
                  <div className="space-y-3">
                    <p className="inline-flex items-center gap-1.5 text-xs font-display tracking-[0.1em] uppercase text-[#e6cfb4]">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{flagship.location}</span>
                    </p>
                    <Link
                      to={`/properties/${flagship.slug}`}
                      className="block font-display font-light text-2xl sm:text-3xl lg:text-4xl text-white hover:text-[#e6cfb4] transition-colors leading-[1.16]"
                    >
                      {flagship.title}
                    </Link>
                    <p className="text-sm sm:text-base text-[#a9a39a] leading-relaxed">
                      {flagship.description}
                    </p>
                  </div>

                  {/* Clean Architectural Specification Band */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 py-5 border-y border-white/15">
                    <div>
                      <span className="block text-[10px] font-display uppercase tracking-[0.14em] text-[#a9a39a]">
                        {flagship.listingType === 'For Rent' ? 'Guide Rent' : 'Guide Price'}
                      </span>
                      <span className="font-display font-medium text-lg text-white tabular-nums">
                        {formatPrice(flagship.priceKes, flagship.pricePeriod)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-display uppercase tracking-[0.14em] text-[#a9a39a]">
                        Category
                      </span>
                      <span className="font-display font-normal text-base text-white">
                        {flagship.propertyCategory}
                      </span>
                    </div>
                    {(flagshipSize || flagship.bedrooms > 0) && (
                      <div className="col-span-2 sm:col-span-1">
                        <span className="block text-[10px] font-display uppercase tracking-[0.14em] text-[#a9a39a]">
                          Configuration
                        </span>
                        <span className="font-display font-normal text-base text-white tabular-nums">
                          {[
                            flagship.bedrooms > 0 ? `${flagship.bedrooms} Bed` : null,
                            flagshipSize || null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <Link to={`/properties/${flagship.slug}`} className="go-link !text-white">
                      <span>Inspect Development</span>
                      <span className="go-disc" aria-hidden="true">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </Link>
                  </div>
                </div>
              </article>

              {/* Secondary Newly Released Schemes */}
              {secondary.length > 0 && (
                <div
                  data-reveal="cards"
                  className="pt-10 border-t border-white/15 flex overflow-x-auto snap-x snap-mandatory gap-6 -mx-[var(--gutter)] px-[var(--gutter)] pb-2 no-scrollbar md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-2 md:gap-10"
                >
                  {secondary.map((dev, sIdx) => (
                    <article
                      key={dev.id}
                      data-reveal-card
                      className="w-[84vw] max-w-[360px] shrink-0 snap-start md:w-auto md:max-w-none group grid grid-cols-1 sm:grid-cols-12 gap-5 items-center"
                    >
                      <Link
                        to={`/properties/${dev.slug}`}
                        className="sm:col-span-5 relative aspect-[4/3] rounded-[18px] overflow-hidden bg-[#222220] block"
                      >
                        <img
                          src={dev.mainImage}
                          alt={dev.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                        <span className="absolute bottom-3 left-3.5 text-[10px] font-display font-semibold tracking-[0.14em] uppercase text-[#e6cfb4]">
                          {String(sIdx + 2).padStart(2, '0')} · {dev.refCode}
                        </span>
                      </Link>

                      <div className="sm:col-span-7 space-y-2.5">
                        <p className="inline-flex items-center gap-1.5 text-xs text-[#a9a39a]">
                          <MapPin className="w-3.5 h-3.5 text-[#e6cfb4] shrink-0" />
                          <span className="truncate">{dev.location}</span>
                        </p>
                        <Link
                          to={`/properties/${dev.slug}`}
                          className="block font-display font-normal text-lg sm:text-xl text-white group-hover:text-[#e6cfb4] transition-colors leading-snug"
                        >
                          {dev.title}
                        </Link>
                        <p className="text-xs text-[#a9a39a] line-clamp-2 leading-relaxed">
                          {dev.description}
                        </p>
                        <div className="pt-2.5 flex items-center justify-between gap-3 border-t border-white/10">
                          <span className="font-display font-medium text-sm sm:text-base text-white tabular-nums">
                            {formatPrice(dev.priceKes, dev.pricePeriod)}
                          </span>
                          <Link
                            to={`/properties/${dev.slug}`}
                            className="go-link !text-white shrink-0"
                            aria-label={`Inspect ${dev.title}`}
                          >
                            <span className="text-[11px]">View</span>
                            <span className="go-disc !w-9 !h-9" aria-hidden="true">
                              <ArrowUpRight className="w-4 h-4" />
                            </span>
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* 4. PROPERTY CATEGORIES INDEX */}
      <section className="py-10 sm:py-14 md:py-20 bg-white border-b border-black/10">
        <div className="wrap-editorial">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-7 md:mb-10">
            <div className="space-y-2.5 max-w-2xl">
              <p className="eyebrow-label" data-reveal="up">
                04 · Portfolio Sectors
              </p>
              <WordMask
                text="Browse by property"
                accent="category."
                className="heading-editorial text-[#161616]"
              />
            </div>
            <p className="hidden sm:block text-sm text-[#5f5a52] max-w-md" data-reveal="up">
              Explore listings across residential, commercial, land, and investment sectors.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 border-t border-l border-black/10">
            {PROPERTY_CATEGORIES.map((category, idx) => (
              <Link
                key={category}
                to={`/properties?propertyCategory=${encodeURIComponent(category)}`}
                className="group p-3.5 sm:p-5 border-r border-b border-black/10 bg-white hover:bg-[#f7f5f1] transition-colors flex flex-col justify-between gap-4 min-h-[88px] sm:min-h-[116px] min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] sm:text-[11px] font-display font-semibold tracking-[0.14em] text-[#8f6a43] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#8f6a43] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                </div>
                <span className="font-display font-medium text-xs sm:text-sm md:text-base text-[#161616] group-hover:text-[#7a5a39] transition-colors break-words">
                  {category}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE SECTOR STANDARDS & HOTSPOTS */}
      <section className="py-10 sm:py-14 md:py-20 lg:py-24 bg-white">
        <div className="wrap-editorial">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-end mb-6 md:mb-10">
            <div className="md:col-span-7 space-y-2.5 md:space-y-3">
              <p className="eyebrow-label" data-reveal="up">
                05 · Advisory &amp; Asset Disciplines
              </p>
              <WordMask
                text="Integrated capabilities across"
                accent="every property lifecycle."
                className="heading-editorial text-[#161616]"
              />
            </div>
            <p className="hidden sm:block md:col-span-5 text-sm sm:text-base text-[#5f5a52] leading-relaxed" data-reveal="up">
              Select a marker to inspect our brokerage, management, development, and consultancy scope.
            </p>
          </div>

          {/* Mobile & Tablet Touch Selector Strip */}
          <div className="flex lg:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-2">
            {ADVISORY_HOTSPOTS.map((spot, idx) => {
              const isSelected = spot.id === activeHotspot;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setActiveHotspot(spot.id)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-display font-semibold tracking-[0.06em] uppercase whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#161616] text-white'
                      : 'bg-[#f7f5f1] text-[#5f5a52] hover:bg-[#ebe5da]'
                  }`}
                >
                  <span className="tabular-nums text-[#b8936a]">0{idx + 1}</span>
                  <span>{spot.title.split('&')[0].trim()}</span>
                </button>
              );
            })}
          </div>

          <div
            data-reveal="open"
            className="relative h-[240px] sm:h-[340px] md:h-[440px] lg:h-[540px] rounded-[20px] md:rounded-[22px] overflow-hidden bg-[#ebe5da]"
          >
            <img
              src={PORTFOLIO_IMAGES.pool}
              alt="Architectural courtyard and luxury pool showcase"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/20 pointer-events-none" />

            {ADVISORY_HOTSPOTS.map((spot) => {
              const isSelected = spot.id === activeHotspot;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setActiveHotspot(spot.id)}
                  style={{ left: spot.x, top: spot.y }}
                  aria-label={spot.title}
                  className={`hotspot-dot -translate-x-1/2 -translate-y-1/2 absolute z-10 w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-500 cursor-pointer ${
                    isSelected
                      ? 'bg-[#e6cfb4] text-[#161616] scale-110 shadow-xl'
                      : 'bg-white/90 text-[#161616] hover:bg-white'
                  }`}
                >
                  {isSelected ? spot.icon : <Plus className="w-4 h-4" />}
                </button>
              );
            })}

            {/* Desktop & Landscape Tablet Floating Detail Card */}
            <div className="hidden md:block absolute bottom-5 left-5 z-20 w-full max-w-md bg-white/95 backdrop-blur-md rounded-[18px] p-5 shadow-2xl border border-black/10">
              <p className="eyebrow-label mb-1.5">{selectedHotspot.kicker}</p>
              <h3 className="font-display font-medium text-lg text-[#161616] mb-1.5">
                {selectedHotspot.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#5f5a52] leading-relaxed mb-3.5">
                {selectedHotspot.description}
              </p>
              <Link to="/services" className="btn-s sm">
                Explore Services
              </Link>
            </div>
          </div>

          {/* Mobile Detail Card */}
          <div className="md:hidden mt-3 bg-[#f7f5f1] rounded-[18px] p-4 border border-black/10 space-y-1.5">
            <p className="eyebrow-label">{selectedHotspot.kicker}</p>
            <h3 className="font-display font-medium text-base text-[#161616]">
              {selectedHotspot.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#5f5a52] leading-relaxed">
              {selectedHotspot.description}
            </p>
          </div>
        </div>
      </section>

      {/* 6. ARCHITECTURAL PORTFOLIO GALLERY (Dark Editorial Frame) */}
      <section className="py-10 sm:py-14 md:py-20 lg:py-24 bg-[#161616] text-white on-dark">
        <div className="wrap-editorial">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-7 md:mb-10">
            <div className="space-y-2.5">
              <p className="eyebrow-label !text-[#e6cfb4]" data-reveal="up">
                06 · Visual Portfolio
              </p>
              <WordMask
                text="Proportion, daylight,"
                accent="and tactile materials."
                className="heading-editorial text-white"
              />
            </div>
            <p className="hidden sm:block text-sm text-[#a9a39a] max-w-md" data-reveal="up">
              Representative architecture across our residential, commercial, and estate portfolios.
            </p>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 -mx-[var(--gutter)] px-[var(--gutter)] pb-2 no-scrollbar md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-12 md:gap-5 lg:gap-6">
            {GALLERY_ITEMS.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightboxImage({ src: item.src, title: item.title })}
                data-reveal="open"
                className={`w-[80vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none ${item.span} group relative h-[260px] sm:h-[320px] md:h-[340px] lg:h-[400px] rounded-[20px] overflow-hidden text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e6cfb4]`}
              >
                <img
                  src={item.src}
                  alt={item.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 md:bottom-6 md:left-6 md:right-6">
                  <p className="font-display font-medium text-base md:text-lg text-white">
                    {item.title}
                  </p>
                  <p className="text-xs text-white/75 mt-1">{item.caption}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 7. REAL ESTATE SERVICES (All 8 Core Capabilities) */}
      <section className="py-10 sm:py-14 md:py-20 lg:py-24 bg-white">
        <div className="wrap-editorial">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-8 md:mb-12">
            <div className="max-w-2xl space-y-2.5">
              <p className="eyebrow-label" data-reveal="up">
                07 · Full-Service Capabilities
              </p>
              <WordMask
                text="Advisory built for buyers,"
                accent="tenants, developers, and owners."
                className="heading-editorial text-[#161616]"
              />
            </div>
            <Link to="/services" className="go-link shrink-0" data-reveal="up">
              <span>Service Scope</span>
              <span className="go-disc" aria-hidden="true">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </Link>
          </div>

          <div
            data-reveal="cards"
            className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-6 sm:gap-6 md:gap-8"
          >
            {REAL_ESTATE_SERVICES.map((svc) => (
              <div
                key={svc.number}
                data-reveal-card
                className="pt-4 sm:pt-5 border-t border-black/15 space-y-1.5 sm:space-y-2.5 min-w-0"
              >
                <span className="font-display text-[11px] sm:text-xs font-semibold tracking-[0.16em] text-[#8f6a43] tabular-nums">
                  {svc.number}
                </span>
                <h3 className="font-display font-medium text-sm sm:text-base md:text-lg text-[#161616] leading-snug">
                  {svc.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#5f5a52] leading-relaxed line-clamp-2 sm:line-clamp-none">
                  {svc.summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. MULTI-LOCATION MARKETS INTRODUCTION */}
      <section className="py-10 sm:py-14 md:py-20 lg:py-24 bg-[#f7f5f1]">
        <div className="wrap-editorial grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-8 lg:gap-12 items-center">
          <div className="md:col-span-6">
            <div
              data-reveal="open"
              className="relative h-[240px] sm:h-[340px] md:h-[420px] lg:h-[460px] rounded-[20px] md:rounded-[22px] overflow-hidden bg-[#ebe5da]"
            >
              <img
                src={PORTFOLIO_IMAGES.skyline}
                alt="Tree-lined urban avenues and residential districts"
                loading="lazy"
                referrerPolicy="no-referrer"
                data-parallax="image"
                className="w-full h-full object-cover scale-105"
              />
            </div>
          </div>

          <div className="md:col-span-6 space-y-4 md:space-y-5 min-w-0">
            <p className="eyebrow-label" data-reveal="up">
              08 · Key Locations &amp; Markets
            </p>
            <WordMask
              text="Active coverage across"
              accent="premier addresses."
              className="heading-editorial text-[#161616]"
            />
            <p className="hidden sm:block text-sm sm:text-base text-[#5f5a52] leading-relaxed" data-reveal="up">
              Suburban estates, apartment corridors, commercial hubs, and coastal retreats backed by local expertise.
            </p>

            <ul
              className="grid grid-cols-2 gap-3 sm:gap-4 pt-1 text-sm text-[#1f1e1c]"
              data-reveal="up"
            >
              {MARKET_HUBS.slice(0, 4).map((hub) => (
                <li key={hub.id} className="py-2.5 border-t border-black/10 min-w-0">
                  <Link
                    to={`/properties?location=${encodeURIComponent(hub.name.split('&')[0].trim())}`}
                    className="group block"
                  >
                    <span className="inline-flex items-center gap-1.5 font-display font-medium text-xs sm:text-sm text-[#161616] group-hover:text-[#8f6a43] transition-colors truncate max-w-full">
                      <MapPin className="w-3.5 h-3.5 text-[#8f6a43] shrink-0" />
                      <span className="truncate">{hub.name}</span>
                    </span>
                    <span className="block text-[11px] sm:text-xs text-[#5f5a52] mt-0.5 truncate">
                      {hub.focus}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="pt-1" data-reveal="up">
              <Link to="/location" className="go-link">
                <span>Interactive Market Map</span>
                <span className="go-disc" aria-hidden="true">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. GOOGLE CLIENT REVIEWS SHOWCASE (Admin-Curated Editorial Spotlight) */}
      {clientReviews.length > 0 && (() => {
        const safeIdx = Math.min(activeReviewIdx, clientReviews.length - 1);
        const currentReview = clientReviews[safeIdx];

        return (
          <section className="py-16 md:py-24 lg:py-28 bg-white border-b border-black/10">
            <div className="wrap-editorial space-y-10 md:space-y-12">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-3 md:space-y-4 max-w-2xl">
                  <p className="eyebrow-label" data-reveal="up">
                    09 · Client Feedback
                  </p>
                  <WordMask
                    text="Client experiences across"
                    accent="sales, leasing, and advisory."
                    className="heading-editorial text-[#161616]"
                  />
                </div>

                {/* Verified Google Aggregate Lockup + Carousel Arrows */}
                <div
                  data-reveal="up"
                  className="flex flex-wrap items-center justify-between sm:justify-end gap-5"
                >
                  <div className="flex items-center gap-3.5">
                    <svg viewBox="0 0 24 24" className="w-7 h-7 shrink-0" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-semibold text-xl text-[#161616] tabular-nums">
                          {reviewSummary.averageRating.toFixed(1)}
                        </span>
                        <div
                          className="flex items-center gap-0.5 text-[#8f6a43]"
                          aria-label={`${reviewSummary.averageRating} out of 5 stars`}
                        >
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star key={s} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-[#5f5a52] tabular-nums">
                        {reviewSummary.totalCount} verified Google{' '}
                        {reviewSummary.totalCount === 1 ? 'review' : 'reviews'}
                      </p>
                    </div>
                  </div>

                  {clientReviews.length > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Previous client review"
                        onClick={() =>
                          setActiveReviewIdx(
                            (safeIdx - 1 + clientReviews.length) % clientReviews.length
                          )
                        }
                        className="w-11 h-11 rounded-full border border-black/15 flex items-center justify-center text-[#161616] hover:border-[#8f6a43] hover:bg-[#f7f5f1] transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next client review"
                        onClick={() =>
                          setActiveReviewIdx((safeIdx + 1) % clientReviews.length)
                        }
                        className="w-11 h-11 rounded-full border border-black/15 flex items-center justify-center text-[#161616] hover:border-[#8f6a43] hover:bg-[#f7f5f1] transition-colors cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Editorial Spotlight Quote Canvas */}
              <div
                data-reveal="open"
                className="rounded-[24px] bg-[#f7f5f1] border border-black/10 p-6 sm:p-10 lg:p-14"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentReview.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
                  >
                    <div className="lg:col-span-3 flex lg:flex-col justify-between lg:justify-start gap-4 border-b lg:border-b-0 lg:border-r border-black/10 pb-5 lg:pb-0 lg:pr-8">
                      <div className="space-y-2">
                        <span className="block font-display text-xs font-semibold tracking-[0.16em] uppercase text-[#8f6a43] tabular-nums">
                          {String(safeIdx + 1).padStart(2, '0')} /{' '}
                          {String(clientReviews.length).padStart(2, '0')}
                        </span>
                        <div
                          className="flex items-center gap-0.5 text-[#8f6a43]"
                          aria-label={`${currentReview.rating} out of 5 stars`}
                        >
                          {Array.from({
                            length: Math.min(5, Math.max(1, currentReview.rating)),
                          }).map((_, idx) => (
                            <Star key={idx} className="w-4 h-4 fill-current" />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-0.5 lg:pt-4">
                        <p className="font-display font-medium text-base text-[#161616]">
                          {currentReview.reviewerName}
                        </p>
                        <p className="text-xs text-[#5f5a52]">
                          {currentReview.reviewerRole}
                        </p>
                        {currentReview.propertyContext && (
                          <p className="text-xs font-medium text-[#7a5a39] pt-1">
                            {currentReview.propertyContext}
                          </p>
                        )}
                        <p className="text-[11px] text-[#5f5a52] pt-1 tabular-nums">
                          {currentReview.reviewDateLabel} · Google Review
                        </p>
                      </div>
                    </div>

                    <div className="lg:col-span-9 flex flex-col justify-between gap-6">
                      <Quote
                        className="w-7 h-7 text-[#b8936a]/70"
                        aria-hidden="true"
                      />
                      <blockquote className="font-display font-light text-xl sm:text-2xl lg:text-[28px] text-[#161616] leading-[1.45] tracking-[-0.015em]">
                        “{currentReview.reviewText}”
                      </blockquote>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Minimal Hairline Index Strip */}
              {clientReviews.length > 1 && (
                <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 -mx-[var(--gutter)] px-[var(--gutter)] pb-1 no-scrollbar md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 lg:grid-cols-5 md:gap-5">
                  {clientReviews.map((review, idx) => {
                    const isActive = idx === safeIdx;
                    return (
                      <button
                        key={review.id}
                        type="button"
                        onClick={() => setActiveReviewIdx(idx)}
                        className={`w-[72vw] max-w-[260px] shrink-0 snap-start md:w-auto md:max-w-none text-left pt-4 border-t-2 transition-colors cursor-pointer ${
                          isActive
                            ? 'border-[#8f6a43]'
                            : 'border-black/10 hover:border-black/30 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-display font-medium text-sm text-[#161616] truncate">
                            {review.reviewerName}
                          </span>
                          <span className="text-[10px] font-display font-semibold text-[#8f6a43] tabular-nums shrink-0">
                            {review.rating}.0 ★
                          </span>
                        </div>
                        <p className="text-xs text-[#5f5a52] truncate">
                          {review.propertyContext || review.reviewerRole}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* 10. FREQUENTLY ASKED QUESTIONS */}
      <section className="py-10 sm:py-14 md:py-20 bg-white">
        <div className="wrap-editorial grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 lg:gap-12">
          <div className="md:col-span-5 space-y-3">
            <p className="eyebrow-label" data-reveal="up">
              10 · Client Questions
            </p>
            <WordMask
              text="Practical guidance"
              accent="for every transaction."
              className="heading-editorial text-[#161616]"
            />
            <p className="hidden sm:block text-sm text-[#5f5a52] leading-relaxed">
              Clear answers on buying, leasing, selling, and portfolio stewardship.
            </p>
          </div>

          <div className="md:col-span-7 divide-y divide-black/10 border-t border-b border-black/10">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-4 md:py-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full min-h-[48px] flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-display font-medium text-[15px] md:text-lg text-[#161616]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#8f6a43] shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm text-[#5f5a52] leading-relaxed pr-4 md:pr-8">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Lightbox Modal for Gallery */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            aria-label="Close gallery preview"
            onClick={() => setLightboxImage(null)}
            className="absolute top-6 right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-5xl w-full space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxImage.src}
              alt={lightboxImage.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[80vh] object-contain rounded-2xl"
            />
            <p className="text-center font-display text-sm text-white/85">
              {lightboxImage.title}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
