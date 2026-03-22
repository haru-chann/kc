import { Link } from "react-router-dom";
import { Heart, MapPin, Maximize2, Bed, Bath, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";

export interface Property {
  id: string;
  title: string;
  price: number;
  area: number;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  location?: string; // Legacy support
  propertyType: string;
  priceType: "sale" | "rent";
  bedrooms?: number;
  bathrooms?: number;
  thumbnail: string;
  category?: string;
  isNew?: boolean;
  hasVR?: boolean;
  sponsored?: boolean;
}

interface PropertyCardProps {
  property: Property;
  className?: string;
  style?: React.CSSProperties;
}

export function PropertyCard({ property, className, style }: PropertyCardProps) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    if (!user) return;
    const checkSaved = async () => {
      const docRef = doc(db, "users", user.uid, "savedProperties", property.id);
      const snap = await getDoc(docRef);
      setLiked(snap.exists());
    };
    checkSaved();
  }, [user, property.id]);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.error("Please login or register to save properties");
      return;
    }

    const docRef = doc(db, "users", user.uid, "savedProperties", property.id);
    if (liked) {
      setLiked(false);
      try {
        await deleteDoc(docRef);
        toast.success("Removed from saved");
      } catch (err) {
        setLiked(true);
      }
    } else {
      setLiked(true);
      try {
        await setDoc(docRef, { ...property, savedAt: new Date().toISOString() });
        toast.success("Saved to favorites");
      } catch (err) {
        setLiked(false);
      }
    }
  };

  const displayLocation = property.location || (property.city ? `${property.city}, ${property.state || ""}` : "Location not specified");

  return (
    <Link
      to={`/listing/${property.id}`}
      className={cn("property-card group block bg-card rounded-2xl overflow-hidden border border-border/50 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300", className)}
      style={style}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={property.thumbnail}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />

        <div className="absolute top-3 left-3 flex gap-2">
          {property.sponsored && (
            <span className="px-3 py-1 bg-amber-500 text-white text-[10px] font-bold rounded-full uppercase tracking-tighter shadow-lg">Featured</span>
          )}
          <span className="px-3 py-1 bg-primary text-white text-[10px] font-bold rounded-full uppercase tracking-tighter shadow-lg">
            For {property.priceType || "Sale"}
          </span>
        </div>

        <button 
          onClick={handleLike}
          className={cn(
            "absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg backdrop-blur-md",
            liked 
              ? "bg-destructive text-white scale-110" 
              : "bg-white/20 text-white hover:bg-white hover:text-primary"
          )}
        >
          <Heart className={cn("w-4 h-4", liked && "fill-current")} />
        </button>

        <div className="absolute bottom-4 left-4 right-4 text-white">
          <p className="text-2xl font-black">
            ₹{property.price >= 10000000 ? (property.price / 10000000).toFixed(2) + " Cr" : property.price >= 100000 ? (property.price / 100000).toFixed(2) + " Lac" : property.price?.toLocaleString("en-IN")}
            {property.priceType === "rent" && <span className="text-xs font-medium opacity-80"> /mo</span>}
          </p>
        </div>
      </div>

      <div className="p-5">
        <h3 className="text-lg font-bold text-foreground mb-2 line-clamp-1 group-hover:text-primary transition-colors">
          {property.title}
        </h3>
        <div className="flex items-center gap-1 text-muted-foreground mb-4">
          <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-primary" />
          <span className="text-xs font-medium line-clamp-1">{displayLocation}</span>
        </div>
        
        <div className="flex items-center justify-between pt-4 border-t border-border/50">
          <div className="flex items-center gap-1.5">
            <Maximize2 className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs font-bold text-foreground">{property.area.toLocaleString()} <span className="text-[10px] font-medium text-muted-foreground uppercase">Sq.ft</span></span>
          </div>
          <div className="flex items-center gap-3">
             {property.bedrooms && (
               <div className="flex items-center gap-1">
                 <Bed className="w-3.5 h-3.5 text-muted-foreground" />
                 <span className="text-xs font-bold text-foreground">{property.bedrooms}</span>
               </div>
             )}
             {property.bathrooms && (
               <div className="flex items-center gap-1">
                 <Bath className="w-3.5 h-3.5 text-muted-foreground" />
                 <span className="text-xs font-bold text-foreground">{property.bathrooms}</span>
               </div>
             )}
          </div>
        </div>
      </div>
    </Link>
  );
}
