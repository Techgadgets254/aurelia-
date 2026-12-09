import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  Pin,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { DEFAULT_MAP_COORDS, MARKET_HUBS } from '../config/siteConfig.ts';

export type NearbyCategoryKey =
  | 'shopping'
  | 'school'
  | 'hospital'
  | 'restaurant'
  | 'transit';

interface CategorySpec {
  key: NearbyCategoryKey;
  label: string;
  includedTypes: string[];
}

const CATEGORIES: CategorySpec[] = [
  {
    key: 'shopping',
    label: 'Shopping & Retail',
    includedTypes: ['shopping_mall', 'supermarket'],
  },
  {
    key: 'school',
    label: 'Schools',
    includedTypes: ['school', 'primary_school', 'secondary_school'],
  },
  {
    key: 'hospital',
    label: 'Hospitals & Clinics',
    includedTypes: ['hospital', 'medical_clinic'],
  },
  {
    key: 'restaurant',
    label: 'Dining & Hospitality',
    includedTypes: ['restaurant', 'cafe'],
  },
  {
    key: 'transit',
    label: 'Transit & Access',
    includedTypes: ['bus_station', 'transit_station'],
  },
];

export interface VerifiedNearbyPlace {
  id: string;
  name: string;
  address: string;
  rating?: number;
  location: { lat: number; lng: number };
  googleMapsURI?: string;
}

export function resolveMarketCoords(locationText?: string): {
  coords: { lat: number; lng: number };
  label: string;
} {
  if (!locationText) {
    return { coords: DEFAULT_MAP_COORDS, label: 'Westlands & Nairobi Metro' };
  }
  const lower = locationText.toLowerCase();
  if (lower.includes('karen') || lower.includes('langata')) {
    return { coords: MARKET_HUBS[1].coords, label: locationText };
  }
  if (lower.includes('kilimani') || lower.includes('lavington') || lower.includes('kileleshwa')) {
    return { coords: MARKET_HUBS[2].coords, label: locationText };
  }
  if (lower.includes('upper hill')) {
    return { coords: MARKET_HUBS[3].coords, label: locationText };
  }
  if (lower.includes('nyali') || lower.includes('mombasa')) {
    return { coords: MARKET_HUBS[4].coords, label: locationText };
  }
  if (lower.includes('diani') || lower.includes('kwale')) {
    return { coords: { lat: -4.3168, lng: 39.5764 }, label: locationText };
  }
  if (lower.includes('nanyuki') || lower.includes('laikipia')) {
    return { coords: { lat: 0.0167, lng: 37.0728 }, label: locationText };
  }
  if (lower.includes('runda') || lower.includes('kiambu')) {
    return { coords: { lat: -1.2133, lng: 36.8266 }, label: locationText };
  }
  if (lower.includes('westlands') || lower.includes('riverside')) {
    return { coords: MARKET_HUBS[0].coords, label: locationText };
  }
  return { coords: DEFAULT_MAP_COORDS, label: locationText };
}

interface InnerMapProps {
  centerCoords: { lat: number; lng: number };
  centerLabel: string;
  activeCategory: NearbyCategoryKey;
  onPlacesLoaded: (cacheKey: string, items: VerifiedNearbyPlace[]) => void;
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string | null) => void;
}

interface GooglePlaceItem {
  id: string;
  displayName?: string | null;
  formattedAddress?: string | null;
  rating?: number | null;
  location?: { lat: () => number; lng: () => number } | null;
  googleMapsURI?: string | null;
}

type MarkerAnchorElement = unknown;

const MarketMapInner: React.FC<InnerMapProps> = ({
  centerCoords,
  centerLabel,
  activeCategory,
  onPlacesLoaded,
  selectedPlaceId,
  onSelectPlace,
}) => {
  const placesLib = useMapsLibrary('places');
  const [places, setPlaces] = useState<VerifiedNearbyPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const markerRefs = useRef<Record<string, MarkerAnchorElement | null>>({});
  const markerRefCallbacks = useRef<
    Record<string, (el: MarkerAnchorElement | null) => void>
  >({});
  const cacheRef = useRef<Record<string, VerifiedNearbyPlace[]>>({});
  const inFlightKeysRef = useRef<Record<string, boolean>>({});
  const onPlacesLoadedRef = useRef(onPlacesLoaded);
  onPlacesLoadedRef.current = onPlacesLoaded;

  const categorySpec = useMemo(
    () => CATEGORIES.find((c) => c.key === activeCategory) || CATEGORIES[0],
    [activeCategory]
  );

  const cacheKey = `${centerCoords.lat.toFixed(3)}_${centerCoords.lng.toFixed(3)}_${activeCategory}`;

  useEffect(() => {
    if (!placesLib) return;

    const existing = cacheRef.current[cacheKey];
    if (existing) {
      setPlaces(existing);
      setError(null);
      onPlacesLoadedRef.current(cacheKey, existing);
      return;
    }

    if (inFlightKeysRef.current[cacheKey]) return;
    inFlightKeysRef.current[cacheKey] = true;

    let cancelled = false;
    setLoading(true);
    setError(null);

    const request = {
      fields: ['id', 'displayName', 'location', 'formattedAddress', 'rating', 'googleMapsURI'],
      locationRestriction: {
        center: centerCoords,
        radius: 3000,
      },
      includedPrimaryTypes: categorySpec.includedTypes,
      maxResultCount: 6,
    };

    (placesLib.Place.searchNearby(request) as Promise<{ places?: GooglePlaceItem[] }>)
      .then(({ places: found }) => {
        if (cancelled) return;
        const mapped: VerifiedNearbyPlace[] = (found || [])
          .filter((p) => Boolean(p.location))
          .map((p) => ({
            id: p.id,
            name: p.displayName || 'Nearby Amenity',
            address: p.formattedAddress || centerLabel,
            rating: typeof p.rating === 'number' ? p.rating : undefined,
            location: {
              lat: p.location!.lat(),
              lng: p.location!.lng(),
            },
            googleMapsURI: p.googleMapsURI || undefined,
          }));

        cacheRef.current[cacheKey] = mapped;
        setPlaces(mapped);
        onPlacesLoadedRef.current(cacheKey, mapped);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setError('Unable to load verified nearby places right now.');
      })
      .finally(() => {
        inFlightKeysRef.current[cacheKey] = false;
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      inFlightKeysRef.current[cacheKey] = false;
    };
  }, [placesLib, cacheKey, centerCoords, centerLabel, categorySpec]);

  const getMarkerRef = useCallback((id: string) => {
    if (!markerRefCallbacks.current[id]) {
      markerRefCallbacks.current[id] = (el: MarkerAnchorElement | null) => {
        markerRefs.current[id] = el;
      };
    }
    return markerRefCallbacks.current[id];
  }, []);

  const selectedPlace = places.find((p) => p.id === selectedPlaceId) || null;
  const selectedAnchor = (selectedPlaceId ? markerRefs.current[selectedPlaceId] : null) as never;

  return (
    <div className="relative w-full h-[320px] sm:h-[400px] md:h-[500px] rounded-[20px] overflow-hidden border border-black/10 bg-[#ece8e1]">
      <GoogleMap
        key={`${centerCoords.lat}_${centerCoords.lng}`}
        defaultCenter={centerCoords}
        defaultZoom={14}
        mapId="DEMO_MAP_ID"
        gestureHandling="cooperative"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        <AdvancedMarker position={centerCoords} title={centerLabel}>
          <Pin
            background="#161616"
            borderColor="#b8936a"
            glyphColor="#f6eadb"
          />
        </AdvancedMarker>

        {places.map((place) => (
          <AdvancedMarker
            key={place.id}
            ref={getMarkerRef(place.id)}
            position={place.location}
            title={place.name}
            onClick={() => onSelectPlace(place.id)}
          >
            <Pin
              background={selectedPlaceId === place.id ? '#8f6a43' : '#b8936a'}
              borderColor="#161616"
              glyphColor="#ffffff"
            />
          </AdvancedMarker>
        ))}

        {selectedPlace && (
          <InfoWindow
            anchor={selectedAnchor || undefined}
            position={selectedAnchor ? undefined : selectedPlace.location}
            onCloseClick={() => onSelectPlace(null)}
          >
            <div className="p-1 max-w-[220px] text-[#161616]">
              <p className="font-display font-semibold text-sm">{selectedPlace.name}</p>
              <p className="text-xs text-[#5f5a52] mt-1">{selectedPlace.address}</p>
              {selectedPlace.rating !== undefined && (
                <p className="text-xs text-[#8f6a43] mt-1 font-medium">
                  Google rating: {selectedPlace.rating.toFixed(1)} / 5
                </p>
              )}
              {selectedPlace.googleMapsURI && (
                <a
                  href={selectedPlace.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-2 text-xs underline text-[#161616]"
                >
                  Open in Google Maps
                </a>
              )}
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      {(loading || error) && (
        <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur px-4 py-2 rounded-xl border border-black/10 text-xs text-[#161616] shadow-sm">
          {loading ? `Fetching verified amenities near ${centerLabel}...` : error}
        </div>
      )}
    </div>
  );
};

interface KilimaniMapProps {
  compact?: boolean;
  locationName?: string;
  coordinates?: { lat: number; lng: number };
}

export const KilimaniMap: React.FC<KilimaniMapProps> = ({
  compact = false,
  locationName,
  coordinates,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const [activeCategory, setActiveCategory] = useState<NearbyCategoryKey>('shopping');
  const [placesByCacheKey, setPlacesByCacheKey] = useState<
    Record<string, VerifiedNearbyPlace[]>
  >({});
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);

  const resolved = useMemo(() => {
    if (coordinates) {
      return { coords: coordinates, label: locationName || 'Selected Market' };
    }
    return resolveMarketCoords(locationName);
  }, [coordinates, locationName]);

  const cacheKey = `${resolved.coords.lat.toFixed(3)}_${resolved.coords.lng.toFixed(3)}_${activeCategory}`;

  const handlePlacesLoaded = useCallback(
    (key: string, items: VerifiedNearbyPlace[]) => {
      setPlacesByCacheKey((prev) => ({ ...prev, [key]: items }));
    },
    []
  );

  const activePlaces = placesByCacheKey[cacheKey] || [];

  if (!apiKey) {
    return (
      <div className="rounded-[20px] border border-black/10 bg-[#f7f5f1] p-8 text-center space-y-2">
        <p className="font-display font-medium text-[#161616]">
          Interactive Location Map · {resolved.label}
        </p>
        <p className="text-sm text-[#5f5a52]">
          Map coordinates: {resolved.coords.lat.toFixed(4)}, {resolved.coords.lng.toFixed(4)}
        </p>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language="en" region="KE">
      <div className="space-y-6">
        <div className="flex sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => {
                setActiveCategory(cat.key);
                setSelectedPlaceId(null);
              }}
              className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-display font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCategory === cat.key
                  ? 'bg-[#161616] text-white'
                  : 'bg-[#f7f5f1] text-[#5f5a52] hover:bg-[#ebe5da] hover:text-[#161616]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className={compact ? '' : 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'}>
          <div className={compact ? '' : 'lg:col-span-8'}>
            <MarketMapInner
              centerCoords={resolved.coords}
              centerLabel={resolved.label}
              activeCategory={activeCategory}
              onPlacesLoaded={handlePlacesLoaded}
              selectedPlaceId={selectedPlaceId}
              onSelectPlace={setSelectedPlaceId}
            />
          </div>

          {!compact && (
            <div className="lg:col-span-4 space-y-3">
              <p className="eyebrow-label">
                Verified {CATEGORIES.find((c) => c.key === activeCategory)?.label}
              </p>
              {activePlaces.length === 0 ? (
                <p className="text-sm text-[#5f5a52] py-6">
                  Loading verified amenities near {resolved.label}...
                </p>
              ) : (
                <ul className="divide-y divide-black/10 border-t border-b border-black/10">
                  {activePlaces.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedPlaceId(p.id)}
                        className={`w-full text-left py-4 px-2 transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                          selectedPlaceId === p.id
                            ? 'bg-[#f7f5f1]'
                            : 'hover:bg-[#f7f5f1]/60'
                        }`}
                      >
                        <div>
                          <p className="font-display font-medium text-sm text-[#161616]">
                            {p.name}
                          </p>
                          <p className="text-xs text-[#5f5a52] mt-0.5">{p.address}</p>
                        </div>
                        {p.rating !== undefined && (
                          <span className="text-xs font-display font-semibold text-[#8f6a43] shrink-0 tabular-nums">
                            {p.rating.toFixed(1)} ★
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </APIProvider>
  );
};
