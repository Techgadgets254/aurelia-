export type AnalyticsEventType =
  | 'property_view'
  | 'enquiry_submit'
  | 'viewing_request'
  | 'whatsapp_click';

export interface UtmParams {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
}

let capturedUtm: UtmParams = {
  utmSource: '',
  utmMedium: '',
  utmCampaign: '',
};

export function captureUtmFromUrl(): UtmParams {
  if (typeof window === 'undefined') return capturedUtm;
  const params = new URLSearchParams(window.location.search);
  const src = params.get('utm_source') || '';
  const med = params.get('utm_medium') || '';
  const cmp = params.get('utm_campaign') || '';
  if (src || med || cmp) {
    capturedUtm = {
      utmSource: src,
      utmMedium: med,
      utmCampaign: cmp,
    };
  }
  return capturedUtm;
}

export function getCapturedUtm(): UtmParams {
  return capturedUtm;
}

export function initExternalTrackers(ga4Id?: string, metaPixelId?: string) {
  if (typeof window === 'undefined') return;
  const win = window as unknown as Record<string, unknown>;

  if (ga4Id && !win.__ga4Initialized) {
    win.__ga4Initialized = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
    document.head.appendChild(script);

    const inline = document.createElement('script');
    inline.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id.replace(/[^a-zA-Z0-9_-]/g, '')}');`;
    document.head.appendChild(inline);
  }

  if (metaPixelId && !win.__metaPixelInitialized) {
    win.__metaPixelInitialized = true;
    const cleanPixel = metaPixelId.replace(/[^0-9]/g, '');
    if (cleanPixel) {
      const inline = document.createElement('script');
      inline.textContent = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${cleanPixel}');fbq('track','PageView');`;
      document.head.appendChild(inline);
    }
  }
}

export async function trackAnalyticsEvent(
  eventType: AnalyticsEventType,
  propertyRef?: string
): Promise<void> {
  const utm = getCapturedUtm();
  const win = window as unknown as {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  };

  if (typeof win.gtag === 'function') {
    win.gtag('event', eventType, {
      property_ref: propertyRef || 'general',
      utm_source: utm.utmSource,
      utm_campaign: utm.utmCampaign,
    });
  }

  if (typeof win.fbq === 'function') {
    const fbEvent =
      eventType === 'property_view'
        ? 'ViewContent'
        : eventType === 'whatsapp_click'
          ? 'Contact'
          : 'Lead';
    win.fbq('track', fbEvent, { content_ids: propertyRef ? [propertyRef] : [] });
  }

  try {
    await fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType,
        propertyRef: propertyRef || '',
        ...utm,
      }),
    });
  } catch {
    // Non-blocking analytics call
  }
}
