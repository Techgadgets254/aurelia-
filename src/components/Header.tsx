import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Bookmark, Menu, MessageCircle, Phone, X } from 'lucide-react';
import { useSite } from '../context/SiteContext.tsx';
import { BrandLogo } from './BrandLogo.tsx';

export const Header: React.FC = () => {
  const {
    settings,
    currency,
    setCurrency,
    openViewingModal,
    triggerWhatsApp,
    wishlistRefs,
    openWishlistDrawer,
  } = useSite();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Touch gesture state for swipe-up-to-close on slide-down drawer
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartTimeRef = useRef<number>(0);
  const drawerScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 48);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setDragOffsetY(0);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setMobileOpen(false);
        setDragOffsetY(0);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!mobileOpen) {
      document.body.style.overflow = '';
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartYRef.current = e.touches[0].clientY;
    touchStartTimeRef.current = performance.now();
    setIsSwiping(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null || e.touches.length !== 1) return;
    const deltaY = e.touches[0].clientY - touchStartYRef.current;

    const scroller = drawerScrollRef.current;
    const atBottom =
      !scroller ||
      scroller.scrollHeight <= scroller.clientHeight + 2 ||
      scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;

    if (deltaY < 0 && atBottom) {
      setDragOffsetY(Math.max(-240, deltaY * 0.85));
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (touchStartYRef.current === null) return;
    const elapsed = Math.max(1, performance.now() - touchStartTimeRef.current);
    const velocity = dragOffsetY / elapsed;

    if (dragOffsetY < -64 || velocity < -0.45) {
      setMobileOpen(false);
    }
    setDragOffsetY(0);
    setIsSwiping(false);
    touchStartYRef.current = null;
  }, [dragOffsetY]);

  const overHero = isHome && !scrolled && !mobileOpen;

  const desktopLinks = [
    { label: 'Properties', to: '/properties' },
    { label: 'Services', to: '/services' },
    { label: 'Markets', to: '/location' },
    { label: 'About', to: '/about' },
    { label: 'Contact', to: '/contact' },
  ];

  const mobileLinks = [
    { label: 'Properties', to: '/properties' },
    { label: 'New Developments', to: '/properties?newDevelopment=true' },
    { label: 'Services', to: '/services' },
    { label: 'Markets', to: '/location' },
    { label: 'About', to: '/about' },
    { label: 'Contact', to: '/contact' },
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ${
          overHero
            ? 'bg-gradient-to-b from-black/60 to-transparent text-white border-b border-white/15'
            : 'bg-white/95 backdrop-blur-md text-[#161616] border-b border-black/10'
        }`}
      >
        <div className="wrap-editorial h-[56px] sm:h-[64px] lg:h-[74px] flex items-center justify-between gap-3 sm:gap-5 lg:gap-8">
          {/* Zone 1: Stacked Brand Logo + Name Below */}
          <Link
            to="/"
            aria-label={settings.businessName}
            className="shrink-0 min-w-0 py-0.5 transition-opacity duration-300 hover:opacity-80"
          >
            <BrandLogo variant="header" light={overHero} />
          </Link>

          {/* Zone 2: Desktop Single-line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-[13px] font-display font-medium tracking-[0.06em] uppercase"
          >
            {desktopLinks.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 hv-l transition-colors ${
                    active
                      ? overHero
                        ? 'text-[#e6cfb4]'
                        : 'text-[#8f6a43]'
                      : overHero
                        ? 'text-white/90 hover:text-white'
                        : 'text-[#1f1e1c]/80 hover:text-[#161616]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Wishlist Trigger + Primary CTA + Mobile/Tablet Drawer Trigger */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openWishlistDrawer}
              aria-label={`Saved properties (${wishlistRefs.length})`}
              title="Saved properties"
              className={`relative inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] px-2.5 rounded-xl transition-colors cursor-pointer ${
                overHero
                  ? 'text-white bg-white/10 hover:bg-white/20'
                  : 'text-[#161616] bg-[#f7f5f1] hover:bg-[#ebe5da]'
              }`}
            >
              <Bookmark
                className="w-4 h-4"
                fill={wishlistRefs.length > 0 ? 'currentColor' : 'none'}
              />
              {wishlistRefs.length > 0 && (
                <span className="ml-1.5 text-[11px] font-display font-semibold tabular-nums">
                  {wishlistRefs.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => openViewingModal('')}
              className="hidden md:inline-flex btn-p sm whitespace-nowrap shrink-0"
            >
              Book Consultation
            </button>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
              className={`lg:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] rounded-xl transition-colors cursor-pointer ${
                overHero
                  ? 'text-white bg-white/10 hover:bg-white/20'
                  : 'text-[#161616] bg-[#f7f5f1] hover:bg-[#ebe5da]'
              }`}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Concise Slide-Down Navigation Drawer with Touch Swipe-Up Dismissal */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="nav-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-x-0 bottom-0 top-[56px] sm:top-[64px] z-30 bg-[#161616]/50 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              key="nav-sheet"
              initial={{ y: '-100%', opacity: 0.6 }}
              animate={{ y: dragOffsetY, opacity: Math.max(0.45, 1 + dragOffsetY / 360) }}
              exit={{ y: '-100%', opacity: 0 }}
              transition={
                isSwiping
                  ? { duration: 0 }
                  : { duration: 0.34, ease: [0.16, 1, 0.3, 1] }
              }
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[calc(100dvh-56px)] sm:max-h-[calc(100dvh-64px)] bg-white text-[#161616] rounded-b-[24px] shadow-2xl border-b border-black/10 flex flex-col overflow-hidden touch-pan-y"
            >
              <div
                ref={drawerScrollRef}
                className="flex-1 overflow-y-auto px-5 sm:px-8 pt-4 pb-3 space-y-4"
              >
                <nav className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-x-6 divide-black/10 border-t border-b border-black/10">
                  {mobileLinks.map((item, idx) => {
                    const active =
                      item.to === '/properties'
                        ? location.pathname === '/properties' && !location.search.includes('newDevelopment=true')
                        : item.to.includes('newDevelopment=true')
                          ? location.search.includes('newDevelopment=true')
                          : location.pathname.startsWith(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="min-h-[48px] py-2.5 flex items-center justify-between gap-3 group sm:border-b sm:border-black/10"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-[11px] font-display font-semibold tracking-[0.14em] text-[#8f6a43] tabular-nums shrink-0">
                            0{idx + 1}
                          </span>
                          <span
                            className={`font-display text-base tracking-tight truncate ${
                              active ? 'font-medium text-[#8f6a43]' : 'font-normal text-[#161616]'
                            }`}
                          >
                            {item.label}
                          </span>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#8f6a43] shrink-0" />
                      </Link>
                    );
                  })}
                </nav>

                {/* Instant Essentials: Call, Currency, Saved & Admin */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <a
                    href={`tel:${settings.telephone}`}
                    className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl bg-[#f7f5f1] text-xs font-display font-medium text-[#161616] tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#8f6a43] shrink-0" />
                    <span>{settings.telephone}</span>
                  </a>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-lg border border-black/10 p-0.5 bg-[#f7f5f1]">
                      {(['KES', 'USD'] as const).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setCurrency(code)}
                          className={`min-h-[34px] px-3 text-xs font-display font-semibold rounded-md transition-colors cursor-pointer ${
                            currency === code
                              ? 'bg-[#161616] text-white'
                              : 'text-[#5f5a52] hover:text-[#161616]'
                          }`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>

                    <Link
                      to="/admin"
                      className="min-h-[38px] px-3 rounded-lg bg-[#f7f5f1] inline-flex items-center text-[11px] font-display font-semibold tracking-[0.08em] uppercase text-[#5f5a52] hover:text-[#161616]"
                    >
                      Admin
                    </Link>
                  </div>
                </div>
              </div>

              {/* Drawer Actions + Tactile Swipe-Up Handle */}
              <div className="px-5 sm:px-8 pt-3 pb-3 bg-[#f7f5f1]/70 border-t border-black/10 space-y-2 shrink-0">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      triggerWhatsApp();
                    }}
                    className="btn-s sm w-full"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      openViewingModal('');
                    }}
                    className="btn-p sm w-full"
                  >
                    Book Viewing
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Swipe up or tap to close menu"
                  className="w-full pt-1 pb-0.5 flex flex-col items-center cursor-pointer"
                >
                  <span className="w-10 h-1 rounded-full bg-black/20" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
