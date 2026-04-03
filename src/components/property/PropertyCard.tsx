import { Link } from "react-router-dom";
import { Heart, MapPin, Maximize2, Bed, Bath, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { Property } from "@/types";
import { MediaCarousel } from "@/components/ui/MediaCarousel";

interface PropertyCardProps {
  property: Property;
  className?: string;
  style?: React.CSSProperties;
}

export function PropertyCard({ property, className, style }: PropertyCardProps) {
  const { user, savedPropertyIds } = useAuth();
  const liked = savedPropertyIds.includes(property.id);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.error("Please login or register to save properties");
      return;
    }

    const docRef = doc(db, "users", user.uid, "savedProperties", property.id);
    if (liked) {
      try {
        await deleteDoc(docRef);
        toast.success("Removed from saved");
      } catch (err) {
        toast.error("Failed to remove");
      }
    } else {
      try {
        await setDoc(docRef, { ...property, savedAt: new Date().toISOString() });
        toast.success("Saved to favorites");
      } catch (err) {
        toast.error("Failed to save");
      }
    }
  };

  const displayLocation = property.location || (property.city ? `${property.city}, ${property.state || ""}` : "Location not specified");

  return (
    <Link
      to={`/listing/${property.id}`}
      className={cn("property-card group block bg-card rounded-2xl overflow-hidden border border-border/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 will-change-transform", className)}
      style={style}
    >
      <div className="relative aspect-[4/3] overflow-hidden z-0">
        <MediaCarousel 
          media={property.images && property.images.length > 0 ? property.images : [property.thumbnail || "/placeholder-property.jpg"]} 
          className="absolute inset-0" 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 pointer-events-none z-10" />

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
            "absolute top-3 right-3 w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg backdrop-blur-md z-20",
            liked 
              ? "bg-destructive text-white scale-110" 
              : "bg-white/20 text-white hover:bg-white hover:text-primary"
          )}
          aria-label={liked ? "Remove from favorites" : "Add to favorites"}
        >
          <Heart className={cn("w-5 h-5", liked && "fill-current")} />
        </button>

        <div className="absolute bottom-4 left-4 right-4 text-white z-10">
          <p className="text-xl sm:text-2xl font-black drop-shadow-md">
            ₹{property.price >= 10000000 ? (property.price / 10000000).toFixed(2) + " Cr" : property.price >= 100000 ? (property.price / 100000).toFixed(2) + " Lac" : property.price?.toLocaleString("en-IN")}
            {property.priceType === "rent" && <span className="text-[10px] font-bold opacity-90 tracking-tighter uppercase whitespace-nowrap"> / Month</span>}
          </p>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <h3 className="text-base sm:text-lg font-bold text-foreground mb-1.5 line-clamp-1 group-hover:text-primary transition-colors">
          {property.title}
        </h3>
        <div className="flex items-center gap-1.5 text-muted-foreground mb-4">
          <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-primary" />
          <span className="text-[11px] sm:text-xs font-medium line-clamp-1 italic">{displayLocation}</span>
        </div>
        
        <div className="flex items-center justify-between pt-4 border-t border-border/50">
          <div className="flex items-center gap-1.5">
            <Maximize2 className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-[11px] sm:text-xs font-bold text-foreground">{property.area.toLocaleString()} <span className="text-[9px] font-medium text-muted-foreground uppercase">Sq.ft</span></span>
          </div>
          <div className="flex items-center gap-3">
             {property.bedrooms && (
               <div className="flex items-center gap-1">
                 <Bed className="w-3.5 h-3.5 text-muted-foreground" />
                 <span className="text-[11px] sm:text-xs font-bold text-foreground">{property.bedrooms}</span>
               </div>
             )}
             {property.bathrooms && (
               <div className="flex items-center gap-1">
                 <Bath className="w-3.5 h-3.5 text-muted-foreground" />
                 <span className="text-[11px] sm:text-xs font-bold text-foreground">{property.bathrooms}</span>
               </div>
             )}
          </div>
        </div>
      </div>
    </Link>
  );
}
