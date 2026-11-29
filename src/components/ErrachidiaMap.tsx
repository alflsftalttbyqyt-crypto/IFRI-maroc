import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  APILoadingStatus,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { ExternalLink, LocateFixed, MapPin, Minus, Plus } from 'lucide-react';
import { ERRACHIDIA_BOUNDS } from '../data/errachidia';
import { Coordinates, DistrictId, Language, Listing } from '../types/housing';
import { Translations } from '../i18n/translations';
import {
  findNearestDistrict,
  formatPriceMAD,
  getDistrictLabel,
  getLocalizedListingText,
} from '../utils/listings';

interface ErrachidiaMapProps {
  lang: Language;
  t: Translations;
  mode: 'view-single' | 'view-many' | 'picker';
  listings?: Listing[];
  selectedListingId?: string | null;
  pinCoordinates?: Coordinates | null;
  onSelectListing?: (id: string) => void;
  onPickCoordinates?: (coords: Coordinates, nearestDistrict: DistrictId) => void;
  heightClass?: string;
}

const ERRACHIDIA_CENTER: Coordinates = {
  lat: ERRACHIDIA_BOUNDS.centerLat,
  lng: ERRACHIDIA_BOUNDS.centerLng,
};

let cachedRuntimeMapsKey: string | null = null;
let pendingKeyRequest: Promise<string> | null = null;

function useMapsApiKey(): { apiKey: string; resolving: boolean } {
  const envKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
  const initialKey = envKey || cachedRuntimeMapsKey || '';
  const [apiKey, setApiKey] = useState<string>(initialKey);
  const [resolving, setResolving] = useState<boolean>(!initialKey);

  useEffect(() => {
    if (envKey) {
      setApiKey(envKey);
      setResolving(false);
      return;
    }
    if (cachedRuntimeMapsKey !== null) {
      setApiKey(cachedRuntimeMapsKey);
      setResolving(false);
      return;
    }

    let cancelled = false;
    if (!pendingKeyRequest) {
      pendingKeyRequest = fetch('/api/maps-config')
        .then((r) => (r.ok ? r.json() : { apiKey: '' }))
        .then((data: { apiKey?: string }) => (typeof data.apiKey === 'string' ? data.apiKey.trim() : ''))
        .catch(() => '');
    }

    pendingKeyRequest.then((resolved) => {
      cachedRuntimeMapsKey = resolved;
      if (!cancelled) {
        setApiKey(resolved);
        setResolving(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [envKey]);

  return { apiKey, resolving };
}

function clampToErrachidia(lat: number, lng: number): Coordinates {
  return {
    lat: Number(Math.min(ERRACHIDIA_BOUNDS.maxLat, Math.max(ERRACHIDIA_BOUNDS.minLat, lat)).toFixed(5)),
    lng: Number(Math.min(ERRACHIDIA_BOUNDS.maxLng, Math.max(ERRACHIDIA_BOUNDS.minLng, lng)).toFixed(5)),
  };
}

interface SinglePinMarkerProps {
  position: Coordinates;
  draggable: boolean;
  label: string;
  districtLabel: string;
  onDragPosition?: (coords: Coordinates) => void;
}

function SinglePinMarker({
  position,
  draggable,
  label,
  districtLabel,
  onDragPosition,
}: SinglePinMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        draggable={draggable}
        title={label}
        onClick={() => setInfoOpen((prev) => !prev)}
        onDragEnd={(ev) => {
          if (!draggable || !ev.latLng || !onDragPosition) return;
          onDragPosition(clampToErrachidia(ev.latLng.lat(), ev.latLng.lng()));
        }}
      >
        <Pin
          background="#0F766E"
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          scale={1.15}
        />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          pixelOffset={[0, -6]}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="px-1 py-0.5 text-xs text-slate-800 space-y-0.5">
            <p className="font-bold text-slate-900">{label}</p>
            <p className="text-slate-600">{districtLabel}</p>
            <p className="font-mono text-[11px] text-slate-500" dir="ltr">
              {position.lat.toFixed(4)}, {position.lng.toFixed(4)}
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface MapInnerProps {
  lang: Language;
  t: Translations;
  mode: 'view-single' | 'view-many' | 'picker';
  listings: Listing[];
  selectedListingId?: string | null;
  pinCoordinates?: Coordinates | null;
  onSelectListing?: (id: string) => void;
  onPickCoordinates?: (coords: Coordinates, nearestDistrict: DistrictId) => void;
  zoomCommandRef: { current: { zoomIn: () => void; zoomOut: () => void; reset: () => void } | null };
}

function ErrachidiaGoogleMapInner({
  lang,
  t,
  mode,
  listings,
  selectedListingId,
  pinCoordinates,
  onSelectListing,
  onPickCoordinates,
  zoomCommandRef,
}: MapInnerProps) {
  const map = useMap();
  const loadingStatus = useApiLoadingStatus();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const defaultCenter = useMemo<Coordinates>(() => {
    if ((mode === 'view-single' || mode === 'picker') && pinCoordinates) {
      return pinCoordinates;
    }
    return ERRACHIDIA_CENTER;
  }, [mode, pinCoordinates]);

  const defaultZoom = mode === 'view-single' ? 15 : mode === 'picker' ? 14 : 13;

  useEffect(() => {
    zoomCommandRef.current = {
      zoomIn: () => {
        if (!map) return;
        const current = map.getZoom() ?? defaultZoom;
        map.setZoom(Math.min(18, current + 1));
      },
      zoomOut: () => {
        if (!map) return;
        const current = map.getZoom() ?? defaultZoom;
        map.setZoom(Math.max(11, current - 1));
      },
      reset: () => {
        if (!map) return;
        const target =
          (mode === 'view-single' || mode === 'picker') && pinCoordinates
            ? pinCoordinates
            : ERRACHIDIA_CENTER;
        map.panTo(target);
        map.setZoom(defaultZoom);
      },
    };
  }, [map, mode, pinCoordinates, defaultZoom, zoomCommandRef]);

  useEffect(() => {
    if (!map) return;
    if ((mode === 'view-single' || mode === 'picker') && pinCoordinates) {
      map.panTo(pinCoordinates);
    }
  }, [map, mode, pinCoordinates?.lat, pinCoordinates?.lng]);

  const sortedListings = useMemo(() => {
    return [...listings]
      .sort((a, b) => b.coordinates.lat - a.coordinates.lat)
      .map((item, idx) => ({ item, baseZ: idx + 1 }));
  }, [listings]);

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      if (mode !== 'picker' || !onPickCoordinates) return;
      const latLng = ev.detail?.latLng;
      if (!latLng) return;
      const coords = clampToErrachidia(latLng.lat, latLng.lng);
      const nearest = findNearestDistrict(coords.lat, coords.lng);
      onPickCoordinates(coords, nearest);
    },
    [mode, onPickCoordinates]
  );

  const handlePinDrag = useCallback(
    (coords: Coordinates) => {
      if (mode !== 'picker' || !onPickCoordinates) return;
      const nearest = findNearestDistrict(coords.lat, coords.lng);
      onPickCoordinates(coords, nearest);
    },
    [mode, onPickCoordinates]
  );

  if (
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    const fallbackTarget = pinCoordinates || ERRACHIDIA_CENTER;
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-50 space-y-3">
        <MapPin className="w-7 h-7 text-teal-700" aria-hidden="true" />
        <div className="space-y-1 max-w-md">
          <p className="text-sm font-bold text-slate-900">{t.map.unavailableTitle}</p>
          <p className="text-xs text-slate-600">{t.map.unavailableDesc}</p>
        </div>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${fallbackTarget.lat},${fallbackTarget.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
        >
          <span>{t.map.openGoogleMaps}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      {loadingStatus === APILoadingStatus.LOADING && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-100/80 text-xs font-semibold text-slate-700">
          {t.map.loadingMap}
        </div>
      )}
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={defaultCenter}
        defaultZoom={defaultZoom}
        gestureHandling="greedy"
        mapTypeControl={true}
        streetViewControl={false}
        fullscreenControl={true}
        zoomControl={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onClick={handleMapClick}
        style={{ width: '100%', height: '100%' }}
        className={`w-full h-full ${mode === 'picker' ? 'cursor-crosshair' : ''}`}
      >
        {mode === 'view-many' &&
          sortedListings.map(({ item, baseZ }) => {
            const isSelected = item.id === selectedListingId;
            const isHovered = item.id === hoveredId;
            const zIndex = isSelected ? 1000 : isHovered ? 900 : baseZ;
            const { title } = getLocalizedListingText(item, lang);
            return (
              <AdvancedMarker
                key={item.id}
                position={item.coordinates}
                zIndex={zIndex}
                title={title}
                anchorPoint={AdvancedMarkerAnchorPoint.BOTTOM_CENTER}
                onClick={() => onSelectListing?.(item.id)}
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <div className="flex flex-col items-center cursor-pointer group">
                  <div
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold font-mono-num whitespace-nowrap border-2 border-white shadow-md transition-transform ${
                      isSelected
                        ? 'bg-teal-700 text-white scale-105'
                        : 'bg-slate-900 text-white group-hover:bg-teal-700'
                    }`}
                  >
                    {formatPriceMAD(item.priceMAD, lang)}
                  </div>
                  <div
                    className={`w-2.5 h-2.5 rotate-45 -mt-1.5 border-r border-b border-white ${
                      isSelected ? 'bg-teal-700' : 'bg-slate-900 group-hover:bg-teal-700'
                    }`}
                  />
                </div>
              </AdvancedMarker>
            );
          })}

        {(mode === 'view-single' || mode === 'picker') && pinCoordinates && (
          <SinglePinMarker
            position={pinCoordinates}
            draggable={mode === 'picker'}
            label={t.map.pinLabel}
            districtLabel={getDistrictLabel(
              findNearestDistrict(pinCoordinates.lat, pinCoordinates.lng),
              lang
            )}
            onDragPosition={handlePinDrag}
          />
        )}
      </GoogleMap>
    </div>
  );
}

export function ErrachidiaMap({
  lang,
  t,
  mode,
  listings = [],
  selectedListingId,
  pinCoordinates,
  onSelectListing,
  onPickCoordinates,
  heightClass = 'h-80 sm:h-96',
}: ErrachidiaMapProps) {
  const { apiKey, resolving } = useMapsApiKey();
  const zoomCommandRef = useMemo<{
    current: { zoomIn: () => void; zoomOut: () => void; reset: () => void } | null;
  }>(() => ({ current: null }), []);

  const targetCoords = pinCoordinates || ERRACHIDIA_CENTER;

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
      {/* Map Toolbar */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-800">
          <MapPin className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          <span>{t.map.errachidiaBadge}</span>
          {mode === 'picker' && (
            <span className="text-slate-500 font-normal">— {t.map.clickToPin}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => zoomCommandRef.current?.zoomIn()}
            aria-label={t.map.zoomIn}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => zoomCommandRef.current?.zoomOut()}
            aria-label={t.map.zoomOut}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => zoomCommandRef.current?.reset()}
            aria-label={t.map.resetView}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Real Google Map of Errachidia */}
      <div
        className={`relative w-full bg-[#F1F5F2] ${heightClass}`}
        data-testid="errachidia-google-map"
        aria-label={t.map.errachidiaBadge}
      >
        {resolving ? (
          <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-slate-600">
            {t.map.loadingMap}
          </div>
        ) : !apiKey ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-50 space-y-3">
            <MapPin className="w-7 h-7 text-teal-700" aria-hidden="true" />
            <div className="space-y-1 max-w-md">
              <p className="text-sm font-bold text-slate-900">{t.map.unavailableTitle}</p>
              <p className="text-xs text-slate-600">{t.map.unavailableDesc}</p>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${targetCoords.lat},${targetCoords.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
            >
              <span>{t.map.openGoogleMaps}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        ) : (
          <APIProvider
            apiKey={apiKey}
            libraries={['marker']}
            language={lang}
            region="MA"
          >
            <ErrachidiaGoogleMapInner
              lang={lang}
              t={t}
              mode={mode}
              listings={listings}
              selectedListingId={selectedListingId}
              pinCoordinates={pinCoordinates}
              onSelectListing={onSelectListing}
              onPickCoordinates={onPickCoordinates}
              zoomCommandRef={zoomCommandRef}
            />
          </APIProvider>
        )}
      </div>

      {/* Map Footer Info */}
      <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2.5 h-2.5 rounded-xs bg-teal-700" aria-hidden="true" />
          <span>{t.map.landmarksLegend}</span>
        </div>
        {pinCoordinates && (
          <div className="font-mono-num text-slate-700" data-testid="map-selected-coords">
            {t.map.selectedCoords}: {pinCoordinates.lat.toFixed(4)}, {pinCoordinates.lng.toFixed(4)} (
            {getDistrictLabel(findNearestDistrict(pinCoordinates.lat, pinCoordinates.lng), lang)})
          </div>
        )}
      </div>
    </div>
  );
}
