import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Bookmark,
  LogOut,
  MapPin,
  MessageCircle,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { PropertyRecord } from '../db/schema.ts';
import { useSite } from '../context/SiteContext.tsx';

export const WishlistDrawer: React.FC = () => {
  const {
    wishlistRefs,
    wishlistDrawerOpen,
    closeWishlistDrawer,
    toggleWishlist,
    clearWishlist,
    formatPrice,
    triggerWhatsApp,
    wishlistUser,
    signInForWishlist,
    signOutWishlist,
  } = useSite();

  const [savedItems, setSavedItems] = useState<PropertyRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [authMsg, setAuthMsg] = useState('');

  useEffect(() => {
    if (!wishlistDrawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [wishlistDrawerOpen]);

  useEffect(() => {
    if (!wishlistDrawerOpen) return;
    if (wishlistRefs.length === 0) {
      setSavedItems([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetch(`/api/properties?refs=${encodeURIComponent(wishlistRefs.join(','))}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data.properties)) {
          // Preserve bookmark order
          const byRef = new Map<string, PropertyRecord>(
            data.properties.map((p: PropertyRecord) => [p.refCode, p])
          );
          const ordered = wishlistRefs
            .map((ref) => byRef.get(ref))
            .filter((item): item is PropertyRecord => Boolean(item));
          setSavedItems(ordered);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [wishlistDrawerOpen, wishlistRefs]);

  const handleProfileSyncSignIn = async () => {
    setAuthMsg('');
    try {
      await signInForWishlist();
    } catch {
      setAuthMsg('Sign-in popup dismissed. Bookmarks remain saved locally on this device.');
    }
  };

  return (
    <AnimatePresence>
      {wishlistDrawerOpen && (
        <motion.div
          key="wishlist-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={closeWishlistDrawer}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex justify-end"
        >
          <motion.aside
            key="wishlist-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            aria-label="Saved properties wishlist"
            className="w-full max-w-md h-full bg-white text-[#161616] shadow-2xl flex flex-col border-l border-black/10"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-5 border-b border-black/10 flex items-center justify-between gap-4 shrink-0">
              <div>
                <p className="eyebrow-label">Saved Shortlist</p>
                <h2 className="font-display font-light text-2xl text-[#161616]">
                  Bookmarked <strong className="font-medium">Properties</strong>
                </h2>
              </div>
              <button
                type="button"
                onClick={closeWishlistDrawer}
                aria-label="Close saved properties"
                className="w-11 h-11 rounded-xl bg-[#f7f5f1] hover:bg-[#ebe5da] flex items-center justify-center text-[#161616] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Profile Sync Bar */}
            <div className="px-5 sm:px-6 py-3.5 bg-[#f7f5f1] border-b border-black/10 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              {wishlistUser ? (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[#161616] font-medium truncate max-w-[240px]">
                    <UserCheck className="w-3.5 h-3.5 text-[#8f6a43] shrink-0" />
                    <span className="truncate">Synced: {wishlistUser.email}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void signOutWishlist()}
                    className="inline-flex items-center gap-1 text-[#5f5a52] hover:text-[#161616] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <span className="text-[#5f5a52]">
                    Saved locally on this browser.
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleProfileSyncSignIn()}
                    className="font-display font-semibold uppercase tracking-[0.08em] text-[#8f6a43] hover:text-[#161616] cursor-pointer"
                  >
                    Sync to Profile
                  </button>
                </>
              )}
            </div>

            {authMsg && (
              <div className="px-5 sm:px-6 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
                {authMsg}
              </div>
            )}

            {/* Saved Items List */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
              {wishlistRefs.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-[#f7f5f1] flex items-center justify-center text-[#8f6a43]">
                    <Bookmark className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-display font-medium text-base text-[#161616]">
                      Your shortlist is currently empty
                    </p>
                    <p className="text-sm text-[#5f5a52] max-w-xs mx-auto leading-relaxed">
                      Tap the bookmark icon on any residence, commercial space, or land
                      parcel to compare favourites here.
                    </p>
                  </div>
                  <Link
                    to="/properties"
                    onClick={closeWishlistDrawer}
                    className="btn-p sm"
                  >
                    Browse Portfolio
                  </Link>
                </div>
              ) : loading && savedItems.length === 0 ? (
                <div className="space-y-4 animate-pulse">
                  {wishlistRefs.map((ref) => (
                    <div key={ref} className="h-24 rounded-2xl bg-[#f7f5f1]" />
                  ))}
                </div>
              ) : (
                savedItems.map((prop) => (
                  <div
                    key={prop.refCode}
                    className="group rounded-2xl border border-black/10 bg-white p-3 flex gap-3.5 items-center hover:border-[#b8936a] transition-colors"
                  >
                    <Link
                      to={`/properties/${prop.slug}`}
                      onClick={closeWishlistDrawer}
                      className="w-20 h-20 rounded-xl overflow-hidden bg-[#ebe5da] shrink-0"
                    >
                      <img
                        src={prop.mainImage}
                        alt={prop.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-[#8f6a43] truncate">
                        {prop.refCode} · {prop.listingType} · {prop.status}
                      </p>
                      <Link
                        to={`/properties/${prop.slug}`}
                        onClick={closeWishlistDrawer}
                        className="block font-display font-medium text-sm text-[#161616] hover:text-[#8f6a43] truncate"
                      >
                        {prop.title}
                      </Link>
                      <p className="inline-flex items-center gap-1 text-xs text-[#5f5a52] max-w-full">
                        <MapPin className="w-3 h-3 shrink-0 text-[#8f6a43]" />
                        <span className="truncate">{prop.location}</span>
                      </p>
                      <p className="font-display font-medium text-sm text-[#161616] tabular-nums">
                        {formatPrice(prop.priceKes, prop.pricePeriod)}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleWishlist(prop.refCode)}
                        aria-label={`Remove ${prop.refCode} from shortlist`}
                        title="Remove from shortlist"
                        className="w-9 h-9 rounded-lg bg-[#f7f5f1] hover:bg-red-50 text-[#5f5a52] hover:text-red-700 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <Link
                        to={`/properties/${prop.slug}`}
                        onClick={closeWishlistDrawer}
                        aria-label={`Open ${prop.title}`}
                        className="w-9 h-9 rounded-lg bg-[#efe5d4] text-[#5a3f23] flex items-center justify-center"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Actions */}
            {wishlistRefs.length > 0 && (
              <div className="p-5 sm:p-6 border-t border-black/10 bg-[#f7f5f1]/70 space-y-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    closeWishlistDrawer();
                    triggerWhatsApp(
                      wishlistRefs.join(', '),
                      `my bookmarked shortlist (${wishlistRefs.length} properties)`
                    );
                  }}
                  className="btn-p w-full"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enquire Shortlist on WhatsApp ({wishlistRefs.length})
                </button>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={clearWishlist}
                    className="text-xs font-display font-medium uppercase tracking-[0.1em] text-[#5f5a52] hover:text-red-700 transition-colors cursor-pointer"
                  >
                    Clear All
                  </button>
                  <Link
                    to="/properties"
                    onClick={closeWishlistDrawer}
                    className="hv-l text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#161616]"
                  >
                    Add More Properties
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
