import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  X,
} from 'lucide-react';
import { PORTFOLIO_IMAGES } from '../config/siteConfig.ts';
import { INTERNEST_EASE, prefersReducedMotion } from '../lib/animations.ts';
import { getCapturedUtm } from '../lib/analytics.ts';
import { useSite } from '../context/SiteContext.tsx';
import { WordMask } from './WordMask.tsx';

gsap.registerPlugin(ScrollTrigger);

const CALLBACK_WINDOWS = ['Morning (9am–12pm)', 'Afternoon (12pm–5pm)', 'Anytime'] as const;
const CONTACT_INTENTS = ['Buying', 'Selling', 'Renting / Leasing', 'Off-Market'] as const;

export const ClosingContactSection: React.FC = () => {
  const { settings, triggerWhatsApp, wishlistRefs } = useSite();
  const { pathname } = useLocation();
  const wrapperRef = useRef<HTMLElement | null>(null);
  const portalRef = useRef<HTMLDivElement | null>(null);
  const curtainLeftRef = useRef<HTMLDivElement | null>(null);
  const curtainRightRef = useRef<HTMLDivElement | null>(null);
  const seamRef = useRef<HTMLDivElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const dividerTopRef = useRef<HTMLDivElement | null>(null);
  const detailsRef = useRef<HTMLDivElement | null>(null);
  const formCardRef = useRef<HTMLDivElement | null>(null);

  const [mobileFormOpen, setMobileFormOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [propertyRef, setPropertyRef] = useState('');
  const [intent, setIntent] = useState<(typeof CONTACT_INTENTS)[number]>('Buying');
  const [callbackWindow, setCallbackWindow] =
    useState<(typeof CALLBACK_WINDOWS)[number]>('Anytime');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  // Pre-populate property reference from saved shortlist if helpful
  useEffect(() => {
    if (!propertyRef && wishlistRefs.length > 0) {
      setPropertyRef(wishlistRefs.slice(0, 3).join(', '));
    }
  }, [wishlistRefs, propertyRef]);

  // Smooth Internest-inspired architectural opening & parted sliding reveal right above footer
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const portal = portalRef.current;
    if (!wrapper || !portal || prefersReducedMotion()) return;

    let ctx: gsap.Context | null = null;
    let bodyObserver: ResizeObserver | null = null;
    let loaderObserver: MutationObserver | null = null;
    let rafId = 0;
    let t1 = 0;
    let t2 = 0;
    let initialized = false;

    const initAnimations = () => {
      if (initialized) return;
      // Wait until lazy route Suspense loader has cleared so vertical offsets are real
      if (document.querySelector('[data-page-loader="true"]')) return;
      initialized = true;
      loaderObserver?.disconnect();

      ctx = gsap.context(() => {
        // 1. Scrubbed architectural aperture opening + lift right above footer
        gsap.fromTo(
          portal,
          {
            clipPath: 'inset(10% 4% 10% 4% round 32px)',
            scale: 0.94,
            y: 52,
          },
          {
            clipPath: 'inset(0% 0% 0% 0% round 24px)',
            scale: 1,
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: wrapper,
              start: 'top 98%',
              end: 'top 56%',
              scrub: 0.75,
            },
          }
        );

        // 2. Smoothly parted sliding bronze-trimmed curtain panels synchronized with scroll
        if (curtainLeftRef.current && curtainRightRef.current) {
          const curtainTl = gsap.timeline({
            scrollTrigger: {
              trigger: wrapper,
              start: 'top 96%',
              end: 'top 58%',
              scrub: 0.75,
            },
          });

          curtainTl
            .fromTo(
              curtainLeftRef.current,
              { xPercent: 0, opacity: 1 },
              { xPercent: -105, opacity: 0, ease: 'power2.inOut' },
              0
            )
            .fromTo(
              curtainRightRef.current,
              { xPercent: 0, opacity: 1 },
              { xPercent: 105, opacity: 0, ease: 'power2.inOut' },
              0
            );

          if (seamRef.current) {
            curtainTl.fromTo(
              seamRef.current,
              { opacity: 0.85, scaleY: 1 },
              { opacity: 0, scaleY: 0.25, ease: 'power2.out' },
              0
            );
          }
        }

        // 3. Dusk architecture optical de-zoom & continuous vertical parallax glide
        if (bgImgRef.current) {
          gsap.fromTo(
            bgImgRef.current,
            { scale: 1.22, yPercent: -7 },
            {
              scale: 1.03,
              yPercent: 6,
              ease: 'none',
              scrollTrigger: {
                trigger: wrapper,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.8,
              },
            }
          );
        }

        // 4. Bidirectional smooth sliding entrance for typography, contact details & callback card
        const contentTl = gsap.timeline({
          scrollTrigger: {
            trigger: wrapper,
            start: 'top 84%',
            toggleActions: 'play none none reverse',
          },
        });

        if (dividerTopRef.current) {
          contentTl.fromTo(
            dividerTopRef.current,
            { scaleX: 0, transformOrigin: 'center center' },
            { scaleX: 1, duration: 0.95, ease: INTERNEST_EASE },
            0.05
          );
        }

        const words = portal.querySelectorAll('.rv-i');
        if (words.length) {
          contentTl.fromTo(
            words,
            { yPercent: 115 },
            {
              yPercent: 0,
              duration: 1.0,
              stagger: 0.04,
              ease: INTERNEST_EASE,
            },
            0.12
          );
        }

        if (detailsRef.current) {
          const items = detailsRef.current.querySelectorAll('[data-contact-item]');
          if (items.length) {
            contentTl.fromTo(
              items,
              { opacity: 0, x: -30, y: 18 },
              {
                opacity: 1,
                x: 0,
                y: 0,
                duration: 0.95,
                stagger: 0.065,
                ease: INTERNEST_EASE,
              },
              0.16
            );
          }
        }

        if (formCardRef.current) {
          contentTl.fromTo(
            formCardRef.current,
            { x: 44, y: 36, opacity: 0, scale: 0.96 },
            {
              x: 0,
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 1.05,
              ease: 'power4.out',
            },
            0.18
          );
        }
      }, wrapper);

      // Resync ScrollTrigger whenever async page content or images expand layout
      const scheduleRefresh = () => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => ScrollTrigger.refresh());
      };

      bodyObserver =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(scheduleRefresh)
          : null;
      bodyObserver?.observe(document.body);

      t1 = window.setTimeout(() => ScrollTrigger.refresh(), 250);
      t2 = window.setTimeout(() => ScrollTrigger.refresh(), 900);
    };

    if (document.querySelector('[data-page-loader="true"]')) {
      loaderObserver = new MutationObserver(() => {
        if (!document.querySelector('[data-page-loader="true"]')) {
          requestAnimationFrame(initAnimations);
        }
      });
      loaderObserver.observe(document.body, { childList: true, subtree: true });
    } else {
      initAnimations();
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      loaderObserver?.disconnect();
      bodyObserver?.disconnect();
      ctx?.revert();
    };
  }, [pathname]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const utm = getCapturedUtm();
      const combinedMessage = [
        message.trim(),
        `Preferred callback time: ${callbackWindow}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          email,
          propertyRef,
          message: combinedMessage,
          leadSource: `Contact Curtain · ${intent}`,
          ...utm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit callback request.');
      setSubmitted(true);
      setCustomerName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderCallbackForm = () =>
    submitted ? (
      <div className="py-10 px-4 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-[#f1e8da] flex items-center justify-center text-[#8f6a43]">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="font-display font-medium text-xl text-[#161616]">
          Callback Scheduled
        </h3>
        <p className="text-sm text-[#5f5a52] max-w-sm mx-auto leading-relaxed">
          Thank you. An advisor at {settings.businessName} has logged your request for a{' '}
          <strong className="font-medium text-[#161616]">{callbackWindow}</strong>{' '}
          follow-up.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="btn-s sm"
        >
          Send Another Request
        </button>
      </div>
    ) : (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/10">
          <div>
            <p className="eyebrow-label">Request a Private Callback</p>
            <h3 className="font-display font-normal text-lg sm:text-xl text-[#161616]">
              Open Advisory Desk
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-display uppercase tracking-[0.1em] text-[#8f6a43]">
            <Clock className="w-3.5 h-3.5" />
            Direct Response
          </span>
        </div>

        {/* Intent Selector */}
        <div>
          <span className="block text-[10px] font-display font-semibold uppercase tracking-[0.14em] text-[#5f5a52] mb-1.5">
            Mandate Focus
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {CONTACT_INTENTS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setIntent(item)}
                className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-display font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer whitespace-nowrap truncate ${
                  intent === item
                    ? 'bg-[#161616] text-white'
                    : 'bg-[#f7f5f1] text-[#5f5a52] hover:text-[#161616]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your name"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm text-[#161616] focus:outline-none focus:border-[#b8936a]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-1">
              Phone / WhatsApp *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+254 7XX XXX XXX"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm text-[#161616] focus:outline-none focus:border-[#b8936a]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-1">
              Email (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm text-[#161616] focus:outline-none focus:border-[#b8936a]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-1">
              Property Ref (Optional)
            </label>
            <input
              type="text"
              value={propertyRef}
              onChange={(e) => setPropertyRef(e.target.value)}
              placeholder="e.g. ARE-109"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm text-[#161616] focus:outline-none focus:border-[#b8936a]"
            />
          </div>
        </div>

        {/* Preferred Callback Window (Internest style) */}
        <div>
          <span className="block text-[10px] font-display font-semibold uppercase tracking-[0.14em] text-[#5f5a52] mb-1.5">
            Preferred Callback Time
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {CALLBACK_WINDOWS.map((win) => (
              <button
                key={win}
                type="button"
                onClick={() => setCallbackWindow(win)}
                className={`min-h-[34px] px-2 py-1 rounded-lg text-[10.5px] font-display font-semibold uppercase tracking-[0.04em] transition-colors cursor-pointer truncate ${
                  callbackWindow === win
                    ? 'bg-[#efe5d4] text-[#5a3f23] ring-1 ring-[#b8936a]'
                    : 'bg-[#f7f5f1] text-[#5f5a52] hover:text-[#161616]'
                }`}
              >
                {win.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-1">
            Brief Notes (Optional)
          </label>
          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Preferred location, viewing dates, or discreet off-market criteria..."
            className="w-full px-3.5 py-2 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm text-[#161616] focus:outline-none focus:border-[#b8936a]"
          />
        </div>

        <button type="submit" disabled={submitting} className="btn-p w-full">
          <Send className="w-4 h-4" />
          {submitting ? 'Submitting Request...' : 'Request Private Callback'}
        </button>
      </form>
    );

  return (
    <section
      ref={wrapperRef}
      aria-label="Private Advisory & Contact"
      className="py-10 sm:py-16 md:py-24 bg-white overflow-x-clip"
    >
      <div className="wrap-editorial">
        <div
          ref={portalRef}
          className="relative rounded-[24px] overflow-hidden bg-[#161616] text-white on-dark shadow-2xl"
        >
          {/* Architectural Dusk Backdrop */}
          <img
            ref={bgImgRef}
            src={PORTFOLIO_IMAGES.hero}
            alt="Architectural exterior dusk illumination"
            loading="lazy"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#161616] via-[#161616]/90 to-[#161616]/65 pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#b8936a]/15 blur-3xl pointer-events-none" />

          {/* Scrubbed Parted Bronze-Trimmed Sliding Curtain Panels */}
          {!prefersReducedMotion() && (
            <>
              <div
                ref={curtainLeftRef}
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1/2 z-20 pointer-events-none bg-gradient-to-r from-[#141414] via-[#161616]/95 to-[#1c1a17]/90 border-r border-[#b8936a]/45"
              />
              <div
                ref={curtainRightRef}
                aria-hidden="true"
                className="absolute inset-y-0 right-0 w-1/2 z-20 pointer-events-none bg-gradient-to-l from-[#141414] via-[#161616]/95 to-[#1c1a17]/90 border-l border-[#b8936a]/45"
              />
              <div
                ref={seamRef}
                aria-hidden="true"
                className="absolute inset-y-8 left-1/2 -translate-x-1/2 w-px z-20 pointer-events-none bg-gradient-to-b from-transparent via-[#e6cfb4]/80 to-transparent"
              />
            </>
          )}

          <div className="relative z-10 px-5 py-9 sm:px-10 sm:py-14 lg:px-14 lg:py-16 space-y-6 lg:space-y-8">
            {/* Expanding Bronze Hairline Rule */}
            <div ref={dividerTopRef} className="h-px w-full bg-white/20" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left Architectural Invitation & Direct Contact Coordinates */}
              <div ref={detailsRef} className="lg:col-span-6 space-y-5 min-w-0">
                <p data-contact-item className="eyebrow-label !text-[#e6cfb4]">
                  Private Advisory Desk
                </p>

                <WordMask
                  text="Open a direct"
                  accent="advisory conversation."
                  dataReveal="contact-words"
                  className="heading-editorial text-white"
                />

                <p
                  data-contact-item
                  className="text-white/80 text-sm sm:text-base font-light max-w-lg leading-relaxed"
                >
                  Reach our specialists directly for sales, leasing, off-market access, or private viewings.
                </p>

                {/* Direct Coordinates */}
                <div
                  data-contact-item
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/15 text-sm"
                >
                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 text-[#e6cfb4] shrink-0 mt-1" />
                    <div>
                      <span className="block text-[10px] font-display uppercase tracking-[0.14em] text-[#a9a39a]">
                        Telephone
                      </span>
                      <a
                        href={`tel:${settings.telephone}`}
                        className="hv-l text-white font-light"
                      >
                        {settings.telephone}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 text-[#e6cfb4] shrink-0 mt-1" />
                    <div className="min-w-0">
                      <span className="block text-[10px] font-display uppercase tracking-[0.14em] text-[#a9a39a]">
                        Email
                      </span>
                      <a
                        href={`mailto:${settings.email}`}
                        className="hv-l text-white font-light break-all"
                      >
                        {settings.email}
                      </a>
                    </div>
                  </div>

                  <div className="sm:col-span-2 flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#e6cfb4] shrink-0 mt-1" />
                    <div>
                      <span className="block text-[10px] font-display uppercase tracking-[0.14em] text-[#a9a39a]">
                        Advisory Suite
                      </span>
                      <span className="text-white/85 font-light leading-relaxed">
                        {settings.officeAddress}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Triggers */}
                <div
                  data-contact-item
                  className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => triggerWhatsApp()}
                    className="btn-p lg w-full sm:w-auto"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp Advisory
                  </button>

                  <button
                    type="button"
                    onClick={() => setMobileFormOpen((v) => !v)}
                    aria-expanded={mobileFormOpen}
                    className="btn-t lg w-full sm:w-auto lg:hidden"
                  >
                    <span>
                      {mobileFormOpen ? 'Hide Callback Form' : 'Open Callback Desk'}
                    </span>
                    {mobileFormOpen ? (
                      <X className="w-4 h-4" />
                    ) : (
                      <ArrowDown className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Right Unfolded Interactive Callback Desk (Always visible inside desktop aperture) */}
              <div className="hidden lg:block lg:col-span-6">
                <div
                  ref={formCardRef}
                  className="rounded-[20px] bg-white text-[#161616] p-7 xl:p-8 shadow-2xl border border-white/10"
                >
                  {renderCallbackForm()}
                </div>
              </div>
            </div>

            {/* Mobile & Tablet Smooth Curtain Drop Form */}
            <AnimatePresence initial={false}>
              {mobileFormOpen && (
                <motion.div
                  key="mobile-contact-curtain"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden lg:hidden"
                >
                  <div className="rounded-[20px] bg-white text-[#161616] p-5 sm:p-7 shadow-xl">
                    {renderCallbackForm()}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
