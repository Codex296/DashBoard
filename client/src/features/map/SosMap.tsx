import React, { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Maximize2, MapPin } from 'lucide-react';
import { SosAlert } from '../../types/alert';
import {
  EffectiveCoordinates,
  formatTimestamp,
  getEffectiveCoordinates,
} from '../../utils/formatters';

const DEFAULT_CENTER: [number, number] = [12.9716, 77.5946]; // Bengaluru, India
const DEFAULT_ZOOM = 12;

const sosRedIcon = L.divIcon({
  className: 'hoplink-sos-marker',
  html: `<div style="
    width: 24px;
    height: 24px;
    border-radius: 9999px;
    background-color: #EF4444;
    border: 3px solid #F8FAFC;
    box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.35), 0 4px 10px rgba(0,0,0,0.5);
  "></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -14],
});

interface GeolocatedAlert {
  alert: SosAlert;
  coords: EffectiveCoordinates;
}

interface MapControllerProps {
  selectedPacketId: string | null;
  focusRequestTick: number;
  geolocatedAlerts: GeolocatedAlert[];
  markerRefs: React.MutableRefObject<Record<string, L.Marker | null>>;
}

const MapController: React.FC<MapControllerProps> = ({
  selectedPacketId,
  focusRequestTick,
  geolocatedAlerts,
  markerRefs,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!selectedPacketId) return;
    const match = geolocatedAlerts.find((item) => item.alert.packetId === selectedPacketId);
    if (!match) {
      // Alert has no valid coordinates: keep map stationary
      return;
    }

    const { latitude, longitude } = match.coords;
    const targetZoom = Math.max(map.getZoom(), 15);
    map.setView([latitude, longitude], targetZoom, { animate: true });

    const marker = markerRefs.current[selectedPacketId];
    if (marker) {
      marker.openPopup();
    }
  }, [selectedPacketId, focusRequestTick, geolocatedAlerts, map, markerRefs]);

  return null;
};

interface FitBoundsButtonProps {
  geolocatedAlerts: GeolocatedAlert[];
}

const FitBoundsButton: React.FC<FitBoundsButtonProps> = ({ geolocatedAlerts }) => {
  const map = useMap();

  const handleFit = () => {
    if (geolocatedAlerts.length === 0) {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: true });
      return;
    }

    if (geolocatedAlerts.length === 1) {
      const { latitude, longitude } = geolocatedAlerts[0].coords;
      map.setView([latitude, longitude], 15, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(
      geolocatedAlerts.map((item) => [item.coords.latitude, item.coords.longitude] as [number, number])
    );
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 });
  };

  return (
    <button
      type="button"
      onClick={handleFit}
      className="absolute top-3 right-3 z-[400] flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#111C2E]/95 hover:bg-[#17243A] border border-slate-700 text-xs font-medium text-[#F8FAFC] shadow-lg cursor-pointer"
      title="Fit all SOS markers in view"
    >
      <Maximize2 className="w-3.5 h-3.5 text-[#38BDF8]" />
      <span>Fit Markers</span>
    </button>
  );
};

interface SosMapProps {
  alerts: SosAlert[];
  selectedPacketId: string | null;
  focusRequestTick: number;
  onSelectAlert: (alert: SosAlert) => void;
}

export const SosMap: React.FC<SosMapProps> = ({
  alerts,
  selectedPacketId,
  focusRequestTick,
  onSelectAlert,
}) => {
  const markerRefs = useRef<Record<string, L.Marker | null>>({});

  const geolocatedAlerts = useMemo<GeolocatedAlert[]>(() => {
    const items: GeolocatedAlert[] = [];
    for (const alert of alerts) {
      const coords = getEffectiveCoordinates(alert);
      if (coords) {
        items.push({ alert, coords });
      }
    }
    return items;
  }, [alerts]);

  return (
    <div className="bg-[#111C2E] border border-slate-800 rounded-lg overflow-hidden flex flex-col h-full min-h-[420px]">
      <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#EF4444]" />
          <h2 className="text-sm font-semibold text-[#F8FAFC]">
            Operational GIS Map (OpenStreetMap)
          </h2>
        </div>
        <span className="text-xs text-[#94A3B8]">
          {geolocatedAlerts.length} plotted{' '}
          {geolocatedAlerts.length === 1 ? 'marker' : 'markers'}
        </span>
      </div>

      <div className="relative flex-1 min-h-[380px]">
        <MapContainer
          center={DEFAULT_CENTER}
          zoom={DEFAULT_ZOOM}
          scrollWheelZoom={true}
          className="w-full h-full min-h-[380px]"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapController
            selectedPacketId={selectedPacketId}
            focusRequestTick={focusRequestTick}
            geolocatedAlerts={geolocatedAlerts}
            markerRefs={markerRefs}
          />

          <FitBoundsButton geolocatedAlerts={geolocatedAlerts} />

          {geolocatedAlerts.map(({ alert, coords }) => (
            <Marker
              key={alert.packetId}
              position={[coords.latitude, coords.longitude]}
              icon={sosRedIcon}
              ref={(ref) => {
                markerRefs.current[alert.packetId] = ref;
              }}
              eventHandlers={{
                click: () => onSelectAlert(alert),
              }}
            >
              <Popup className="hoplink-popup" maxWidth={320}>
                <div className="space-y-1.5 text-xs min-w-[230px]">
                  <div className="flex items-center justify-between border-b border-slate-700 pb-1">
                    <span className="font-bold text-[#F8FAFC]">{alert.senderName}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#EF4444]/20 text-[#EF4444] font-semibold text-[10px]">
                      SOS
                    </span>
                  </div>
                  <p className="text-slate-100 font-medium break-words">{alert.message}</p>
                  <div className="space-y-0.5 text-[11px] text-[#94A3B8] pt-1">
                    <div>
                      <strong className="text-slate-300">Created:</strong>{' '}
                      {formatTimestamp(alert.createdAtMs)}
                    </div>
                    <div>
                      <strong className="text-slate-300">Coordinates:</strong>{' '}
                      {coords.latitude.toFixed(6)}, {coords.longitude.toFixed(6)}
                    </div>
                    <div>
                      <strong className="text-slate-300">Accuracy:</strong>{' '}
                      {alert.accuracyMeters !== null
                        ? `${alert.accuracyMeters} m`
                        : 'Accuracy unavailable'}
                    </div>
                    <div>
                      <strong className="text-slate-300">Hops:</strong> {alert.hopCount}
                    </div>
                    <div className="break-words">
                      <strong className="text-slate-300">Hop Path:</strong>{' '}
                      {alert.hopPath.join(' → ')}
                    </div>
                    <div className="font-mono text-[10px] break-all pt-0.5">
                      <strong className="text-slate-300">Packet ID:</strong> {alert.packetId}
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};
