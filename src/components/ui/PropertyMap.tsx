import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapPin } from "lucide-react";

// Fix Leaflet's default marker icon issue in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

interface PropertyMapProps {
  location?: { lat: number; lng: number } | null;
  address?: string;
  isInteractive?: boolean;
  onLocationSelect?: (lat: number, lng: number) => void;
}

function LocationMarker({ location, setLocation, isInteractive }: any) {
  useMapEvents({
    click(e) {
      if (isInteractive && setLocation) {
        setLocation({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    },
  });

  return location ? <Marker position={[location.lat, location.lng]} /> : null;
}

export function PropertyMap({ location: initialLocation, address, isInteractive = false, onLocationSelect }: PropertyMapProps) {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(initialLocation || null);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(!initialLocation && !!address);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (initialLocation) {
      setLocation(initialLocation);
      return;
    }

    if (address && !initialLocation) {
      // Free fallback geocoding via OpenStreetMap Nominatim
      const geocode = async () => {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`);
          const data = await res.json();
          if (data && data.length > 0) {
            const newLoc = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
            setLocation(newLoc);
          }
        } catch (error) {
          console.error("Geocoding failed", error);
        } finally {
          setIsGeocoding(false);
        }
      };
      geocode();
    }
  }, [address, initialLocation]);

  const handleLocationChange = (newLoc: { lat: number; lng: number }) => {
    setLocation(newLoc);
    if (onLocationSelect) onLocationSelect(newLoc.lat, newLoc.lng);
  };

  if (!isMounted || isGeocoding) {
    return (
      <div className="w-full h-full bg-muted flex items-center justify-center border border-border rounded-xl">
        <MapPin className="w-6 h-6 animate-bounce text-primary/50" />
      </div>
    );
  }

  // Default to central India if no location
  const center = location ? [location.lat, location.lng] : [20.5937, 78.9629];
  const zoom = location ? 14 : 4;

  return (
    <div className="w-full h-full min-h-[300px] rounded-xl overflow-hidden shadow-inner border border-border relative z-0">
      <MapContainer 
        center={center as any} 
        zoom={zoom} 
        scrollWheelZoom={isInteractive}
        style={{ height: "100%", width: "100%", zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker location={location} setLocation={handleLocationChange} isInteractive={isInteractive} />
      </MapContainer>
    </div>
  );
}
