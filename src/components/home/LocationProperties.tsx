import { Link } from "react-router-dom";
import { MapPin, ArrowRight, TrendingUp, Loader2, Navigation } from "lucide-react";
import { useState, useEffect } from "react";
import { Property } from "@/types";
import { getPropertiesByCity, getFeaturedProperties } from "@/lib/services/propertyService";
import { PropertyCard } from "@/components/property/PropertyCard";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

interface LocationData {
  name: string;
  image: string;
  propertyCount: number;
  avgPrice: string;
  trending: boolean;
  href: string;
}

const locations: LocationData[] = [];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
};

export function LocationProperties() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [city, setCity] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPermissionButton, setShowPermissionButton] = useState(false);

  const fetchPropertiesForCity = async (cityName: string) => {
    setLoading(true);
    try {
      const props = await getPropertiesByCity(cityName, 3);
      setProperties(props);
      setCity(cityName);
      setError(props.length === 0 ? "No Properties Found!" : null);
    } catch (err) {
      console.error("Error fetching properties for city:", err);
      setError("Failed to load properties for your area.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const detectLocationByIP = async () => {
      // Check session storage first to avoid redundant API calls and rate limits
      const cachedCity = sessionStorage.getItem("detected_city");
      if (cachedCity) {
        fetchPropertiesForCity(cachedCity);
        return;
      }

      try {
        // Switching to geolocation-db.com which supports HTTPS and is more permissive
        const response = await fetch("https://geolocation-db.com/json/");
        if (!response.ok) throw new Error("IP Geolocation failed");
        const data = await response.json();
        
        if (data.city && data.city !== "Not found") {
          sessionStorage.setItem("detected_city", data.city);
          fetchPropertiesForCity(data.city);
        } else {
          setShowPermissionButton(true);
          setLoading(false);
        }
      } catch (err) {
        console.error("IP detection error:", err);
        setShowPermissionButton(true);
        setLoading(false);
      }
    };

    detectLocationByIP();
  }, []);

  const handleManualLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await response.json();
          const detectedCity = data.address.city || data.address.town || data.address.village;
          
          if (detectedCity) {
            fetchPropertiesForCity(detectedCity);
            setShowPermissionButton(false);
          } else {
            setError("Could not determine your city from GPS.");
          }
        } catch (err) {
          console.error("Reverse geocoding error:", err);
          setError("Failed to detect city from GPS.");
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        console.warn("GPS Permission Denied:", err);
        setError("Enable location to discover properties near you.");
        setLoading(false);
      }
    );
  };

  return (
    <section className="py-16 md:py-24 bg-muted/30 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -mr-48 -mt-48" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl -ml-48 -mb-48" />

      <div className="container relative z-10">
        <motion.div
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 bg-primary/10 rounded-lg">
                <Navigation className="w-4 h-4 text-primary" />
              </div>
              <span className="text-xs font-black text-primary uppercase tracking-[0.2em]">
                Local Opportunities
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-foreground mb-4">
              Properties in your city!
            </h2>
            <p className="text-muted-foreground max-w-xl text-lg">
              Discover hand-picked residences and commercial spaces in your city.
            </p>
          </div>
          
          <div className="flex flex-wrap gap-4">
            {showPermissionButton && !loading && (
              <Button 
                onClick={handleManualLocation}
                variant="outline"
                className="group flex items-center gap-2 px-6 py-6 bg-white border-primary/20 text-primary hover:bg-primary/5 rounded-2xl font-black shadow-sm transition-all"
              >
                <MapPin className="w-4 h-4" />
                Allow Location to See Nearby Properties
              </Button>
            )}
            <Link
              to="/listings"
              className="group flex items-center gap-2 px-6 py-3 bg-white border border-border rounded-xl font-bold shadow-sm hover:shadow-md transition-all text-sm"
            >
              Explore all areas
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </motion.div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-10">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-[4/5] rounded-3xl bg-muted animate-pulse border border-border/50" />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
              <MapPin className="w-10 h-10 text-muted-foreground opacity-20" />
            </div>
            <h3 className="text-2xl font-black text-foreground mb-2">{error}</h3>
            <p className="text-muted-foreground max-w-xs">
              {error.includes("Enable location") 
                ? "Please check your browser settings to allow location access."
                : "We couldn't find any listed properties in your specific city yet."}
            </p>
            {error.includes("No Properties") && (
              <Button
                variant="link"
                className="mt-4 text-primary font-bold"
                onClick={() => {
                  setCity(null);
                  setError(null);
                  setShowPermissionButton(true);
                }}
              >
                Try detecting again or use GPS
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {properties.map((property, index) => (
              <motion.div
                key={property.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <PropertyCard property={property} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
