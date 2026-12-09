import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  DEFAULT_SITE_CONFIG,
  KES_TO_USD_RATE,
  buildWhatsAppInquiryUrl,
  type SiteSettingsConfig,
} from '../config/siteConfig.ts';
import {
  captureUtmFromUrl,
  initExternalTrackers,
  trackAnalyticsEvent,
} from '../lib/analytics.ts';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';

export type CurrencyCode = 'KES' | 'USD';

const WISHLIST_STORAGE_KEY = 'aurelia_wishlist_refs_v1';

function readLocalWishlist(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed
          .filter((r): r is string => typeof r === 'string')
          .map((r) => r.trim().toUpperCase())
          .filter(Boolean)
      )
    );
  } catch {
    return [];
  }
}

function writeLocalWishlist(refs: string[]) {
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(refs));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

interface SiteContextValue {
  settings: SiteSettingsConfig;
  refreshSettings: () => Promise<void>;
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  formatPrice: (priceKes: number, pricePeriod?: string) => string;
  triggerWhatsApp: (propertyRef?: string, propertyContext?: string) => void;
  viewingModalOpen: boolean;
  viewingModalRefCode: string;
  openViewingModal: (propertyRef?: string) => void;
  closeViewingModal: () => void;
  // Wishlist & profile sync
  wishlistRefs: string[];
  isWishlisted: (refCode: string) => boolean;
  toggleWishlist: (refCode: string) => void;
  clearWishlist: () => void;
  wishlistDrawerOpen: boolean;
  openWishlistDrawer: () => void;
  closeWishlistDrawer: () => void;
  wishlistUser: User | null;
  signInForWishlist: () => Promise<void>;
  signOutWishlist: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export const SiteProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [settings, setSettings] = useState<SiteSettingsConfig>(DEFAULT_SITE_CONFIG);
  const [currency, setCurrency] = useState<CurrencyCode>('KES');
  const [viewingModalOpen, setViewingModalOpen] = useState(false);
  const [viewingModalRefCode, setViewingModalRefCode] = useState('');

  const [wishlistRefs, setWishlistRefs] = useState<string[]>(() => readLocalWishlist());
  const [wishlistDrawerOpen, setWishlistDrawerOpen] = useState(false);
  const [wishlistUser, setWishlistUser] = useState<User | null>(null);
  const wishlistRefsRef = useRef(wishlistRefs);
  wishlistRefsRef.current = wishlistRefs;

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) {
        const s = data.settings;
        const merged: SiteSettingsConfig = {
          businessName: s.businessName || DEFAULT_SITE_CONFIG.businessName,
          logoUrl: s.logoUrl || DEFAULT_SITE_CONFIG.logoUrl,
          tagline: s.tagline || DEFAULT_SITE_CONFIG.tagline,
          companyDescription:
            s.companyDescription || DEFAULT_SITE_CONFIG.companyDescription,
          whatsappNumber: s.whatsappNumber || DEFAULT_SITE_CONFIG.whatsappNumber,
          telephone: s.telephone || DEFAULT_SITE_CONFIG.telephone,
          email: s.email || DEFAULT_SITE_CONFIG.email,
          officeAddress: s.officeAddress || DEFAULT_SITE_CONFIG.officeAddress,
          domainName: s.domainName || DEFAULT_SITE_CONFIG.domainName,
          ga4Id: s.ga4Id || DEFAULT_SITE_CONFIG.ga4Id,
          metaPixelId: s.metaPixelId || DEFAULT_SITE_CONFIG.metaPixelId,
        };
        setSettings(merged);
        initExternalTrackers(merged.ga4Id, merged.metaPixelId);
      }
    } catch {
      // Keep defaults on transient load
    }
  }, []);

  useEffect(() => {
    captureUtmFromUrl();
    void refreshSettings();
  }, [refreshSettings]);

  // Sync localStorage wishlist with signed-in user profile when authenticated
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setWishlistUser(user);
      if (!user) return;
      try {
        const res = await authFetch('/api/wishlist');
        if (!res.ok) return;
        const data = await res.json();
        const remoteRefs: string[] = Array.isArray(data.savedRefs) ? data.savedRefs : [];
        const localRefs = readLocalWishlist();
        const merged = Array.from(new Set([...remoteRefs, ...localRefs]));
        setWishlistRefs(merged);
        writeLocalWishlist(merged);
        if (merged.length !== remoteRefs.length) {
          await authFetch('/api/wishlist', {
            method: 'PUT',
            body: JSON.stringify({ savedRefs: merged }),
          });
        }
      } catch {
        // Keep localStorage wishlist on offline/transient error
      }
    });
    return () => unsub();
  }, []);

  const syncProfileWishlist = useCallback(async (nextRefs: string[]) => {
    if (!auth.currentUser) return;
    try {
      await authFetch('/api/wishlist', {
        method: 'PUT',
        body: JSON.stringify({ savedRefs: nextRefs }),
      });
    } catch {
      // localStorage already updated
    }
  }, []);

  const isWishlisted = useCallback(
    (refCode: string) => wishlistRefs.includes(refCode.trim().toUpperCase()),
    [wishlistRefs]
  );

  const toggleWishlist = useCallback(
    (refCode: string) => {
      const normalized = refCode.trim().toUpperCase();
      if (!normalized) return;
      const current = wishlistRefsRef.current;
      const exists = current.includes(normalized);
      const next = exists
        ? current.filter((r) => r !== normalized)
        : [normalized, ...current];
      setWishlistRefs(next);
      writeLocalWishlist(next);
      void syncProfileWishlist(next);
    },
    [syncProfileWishlist]
  );

  const clearWishlist = useCallback(() => {
    setWishlistRefs([]);
    writeLocalWishlist([]);
    void syncProfileWishlist([]);
  }, [syncProfileWishlist]);

  const signInForWishlist = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const signOutWishlist = useCallback(async () => {
    await logOut();
  }, []);

  const formatPrice = useCallback(
    (priceKes: number, pricePeriod?: string) => {
      if (!priceKes || priceKes <= 0) return 'Price on Request';
      let baseFormatted = '';
      if (currency === 'USD') {
        const usd = Math.round(priceKes / KES_TO_USD_RATE);
        baseFormatted = `USD ${usd.toLocaleString('en-US')}`;
      } else if (priceKes < 1_000_000) {
        baseFormatted = `KES ${priceKes.toLocaleString('en-US')}`;
      } else {
        baseFormatted = `KES ${(priceKes / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
      }
      return pricePeriod ? `${baseFormatted} / ${pricePeriod.replace(/^per\s+/i, '')}` : baseFormatted;
    },
    [currency]
  );

  const triggerWhatsApp = useCallback(
    (propertyRef?: string, propertyContext?: string) => {
      void trackAnalyticsEvent('whatsapp_click', propertyRef);
      const url = buildWhatsAppInquiryUrl(
        settings.whatsappNumber,
        propertyRef,
        propertyContext
      );
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    },
    [settings.whatsappNumber]
  );

  const openViewingModal = useCallback((propertyRef = '') => {
    setViewingModalRefCode(propertyRef);
    setViewingModalOpen(true);
  }, []);

  const closeViewingModal = useCallback(() => {
    setViewingModalOpen(false);
    setViewingModalRefCode('');
  }, []);

  return (
    <SiteContext.Provider
      value={{
        settings,
        refreshSettings,
        currency,
        setCurrency,
        formatPrice,
        triggerWhatsApp,
        viewingModalOpen,
        viewingModalRefCode,
        openViewingModal,
        closeViewingModal,
        wishlistRefs,
        isWishlisted,
        toggleWishlist,
        clearWishlist,
        wishlistDrawerOpen,
        openWishlistDrawer: () => setWishlistDrawerOpen(true),
        closeWishlistDrawer: () => setWishlistDrawerOpen(false),
        wishlistUser,
        signInForWishlist,
        signOutWishlist,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
};

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
