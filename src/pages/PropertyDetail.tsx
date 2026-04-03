import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Helmet } from "react-helmet-async";
import { 
  ChevronLeft, 
  ChevronRight, 
  Heart, 
  Share2, 
  MapPin, 
  Maximize2, 
  Bed, 
  Bath,
  Calendar,
  Phone,
  MessageCircle,
  Check,
  Download,
  X,
  Eye,
  Home,
  Mail
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getPropertyById, savePropertyToFavorites, removePropertyFromFavorites, getSimilarProperties } from "@/lib/services/propertyService";
import { createInquiry } from "@/lib/services/inquiryService";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { PropertyMap } from "@/components/ui/PropertyMap";
import { PropertyCard } from "@/components/property/PropertyCard";
import { VRTour } from "@/components/property/VRTour";
import { motion, AnimatePresence } from "framer-motion";

export default function PropertyDetail() {
  const { id } = useParams();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showGallery, setShowGallery] = useState(false);
  const [property, setProperty] = useState<any>(null);
  const [similarProperties, setSimilarProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, savedPropertyIds, isAdmin } = useAuth();
  const navigate = useNavigate();
  const isSaved = savedPropertyIds?.includes(id || "") || false;

  useEffect(() => {
    if (!id) return;
    const fetchProperty = async () => {
      try {
        const data = await getPropertyById(id);
        if (data) {
          setProperty(data);
          // Fetch similar properties
          const similar = await getSimilarProperties(data.propertyType, id, 3);
          setSimilarProperties(similar);
        }
      } catch (error) {
        console.error("Error fetching property:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProperty();
  }, [id]);

  if (loading) {
    return (
      <>
        <div className="pt-32 text-center min-h-screen">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading property details...</p>
        </div>
      </>
    );
  }

  if (!property) {
    return (
      <>
        <div className="pt-32 text-center min-h-screen">
          <h2 className="text-2xl font-bold mb-4">Property not found</h2>
          <Link to="/listings" className="text-primary hover:underline">Back to listings</Link>
        </div>
      </>
    );
  }

  // Security Gate: Only owner or admin can view pending/rejected properties
  const canView = property.status === "approved" || (user && (user.uid === property.userId || isAdmin));

  if (!canView) {
    return (
      <div className="pt-32 pb-20 text-center min-h-screen container max-w-2xl">
        <div className="bg-destructive/5 p-10 rounded-[2rem] border border-destructive/10 shadow-xl">
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <X className="w-10 h-10 text-destructive" />
          </div>
          <h2 className="text-3xl font-black mb-3 text-foreground">Listing Not Available</h2>
          <p className="text-muted-foreground mb-8 font-medium leading-relaxed">
            This property listing is currently <span className="text-destructive font-bold uppercase tracking-tight">{property.status || 'pending approval'}</span> and is only visible to the owner and administrators.
          </p>
          
          {property.status === "rejected" && user?.uid === property.userId && (
            <div className="bg-white dark:bg-black/20 p-6 rounded-2xl mb-8 text-left border border-destructive/20 shadow-inner">
              <p className="text-[10px] font-black uppercase tracking-widest text-destructive mb-2">Rejection Reason from Admin:</p>
              <p className="text-base font-medium italic text-foreground leading-relaxed">
                "{property.rejectionReason || "Listing does not meet our community guidelines."}"
              </p>
            </div>
          )}
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/listings">
              <Button variant="outline" className="rounded-xl px-8 h-12 shadow-sm">Explore Other Listings</Button>
            </Link>
            <Link to="/contact">
              <Button className="rounded-xl px-8 h-12 shadow-lg shadow-primary/20">Contact Support</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const formatPrice = (price: number | undefined | null) => {
    if (price === undefined || price === null) return "Price on request";
    if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
    if (price >= 100000) return `₹${(price / 100000).toFixed(2)} Lac`;
    return `₹${price.toLocaleString("en-IN")}`;
  };

  const nextImage = () => setActiveImageIndex((prev) => (prev + 1) % (property.images?.length || 1));
  const prevImage = () => setActiveImageIndex((prev) => (prev - 1 + (property.images?.length || 1)) % (property.images?.length || 1));

  const handleScheduleVisit = async () => {
    if (!user) {
      toast.error("Please login to schedule a visit");
      navigate("/auth/login");
      return;
    }

    const lastVisitStr = localStorage.getItem(`last_visit_submit_${property.id}`);
    if (lastVisitStr) {
      const lastVisit = new Date(lastVisitStr).getTime();
      if (new Date().getTime() - lastVisit < 60 * 60 * 1000) { // 1 hour cooldown per property
        toast.error("You have already requested a visit for this property recently. Please wait before asking again.");
        return;
      }
    }

    try {
      await createInquiry({
        userId: user.uid,
        userEmail: user.email || "",
        userName: user.displayName || "",
        propertyId: property.id,
        propertyTitle: property.title,
        propertyOwnerId: property.userId,
        type: "visit",
        createdAt: new Date().toISOString(),
        status: "pending"
      });
      localStorage.setItem(`last_visit_submit_${property.id}`, new Date().toISOString());
      toast.success("Visit request sent! The owner/agent will contact you soon.");
    } catch (error) {
      toast.error("Failed to send request");
    }
  };

  return (
    <>
      <Helmet>
        <title>{property.title} | KC Associates</title>
        <meta name="description" content={property.description?.substring(0, 160)} />
      </Helmet>
      
      <>
        <div className="pt-16 min-h-screen bg-background">
          {/* Image Gallery */}
          <div className="relative bg-muted/30">
            <div className="container px-0 sm:px-4 py-0 sm:py-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-1 sm:gap-2 h-[280px] sx:h-[350px] md:h-[400px] lg:h-[500px]">
                <div className="relative overflow-hidden cursor-pointer group sm:rounded-xl" onClick={() => setShowGallery(true)}>
                  <img src={property.thumbnail || (property.images && property.images[0])} alt={property.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white font-medium bg-black/40 px-4 py-2 rounded-full backdrop-blur-sm shadow-xl">View all {property.images?.length || 0} photos</span>
                  </div>
                  <div className="absolute bottom-4 right-4 sm:hidden bg-black/60 backdrop-blur-md text-white text-[10px] px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 shadow-lg border border-white/10 uppercase tracking-widest">
                    <Eye className="w-3 h-3" />
                    {property.images?.length || 0} Photos
                  </div>
                </div>

                <div className="hidden lg:grid grid-cols-2 gap-2">
                  {property.images?.slice(1, 5).map((image: string, index: number) => (
                    <div key={index} className="relative rounded-xl overflow-hidden cursor-pointer group" onClick={() => { setActiveImageIndex(index + 1); setShowGallery(true); }}>
                      <img src={image} alt="" className="w-full h-full object-cover" />
                      {index === 3 && property.images.length > 5 && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <span className="text-white font-semibold text-lg">+{property.images.length - 5} more</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="absolute top-4 sm:top-8 right-4 sm:right-8 flex items-center gap-2">
                <button
                  onClick={async () => {
                    if (!user) { toast.error("Please login to save properties"); navigate("/auth/login"); return; }
                    if (isSaved) { await removePropertyFromFavorites(user.uid, property.id); toast.success("Removed from saved"); }
                    else { await savePropertyToFavorites(user.uid, property); toast.success("Saved to favorites"); }
                  }}
                  className={cn("w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-xl active:scale-90 border", isSaved ? "bg-destructive text-white border-destructive shadow-destructive/20" : "bg-white/90 backdrop-blur-md text-foreground hover:bg-white border-white/20")}
                  aria-label={isSaved ? "Remove from favorites" : "Add to favorites"}
                >
                  <Heart className={cn("w-5 h-5", isSaved && "fill-current")} />
                </button>
                <button 
                  onClick={() => {
                    const shareData = {
                      title: property.title,
                      text: `Check out this property: ${property.title} at ${property.city}`,
                      url: window.location.href,
                    };
                    if (navigator.share) {
                      navigator.share(shareData).catch(console.error);
                    } else {
                      navigator.clipboard.writeText(window.location.href);
                      toast.success("Link copied to clipboard!");
                    }
                  }}
                  className="w-11 h-11 bg-white/90 backdrop-blur-md border border-white/20 shadow-xl rounded-full flex items-center justify-center text-foreground hover:bg-white transition-all active:scale-90"
                  aria-label="Share property"
                >
                  <Share2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          <div className="container py-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                <div>
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span>{property.address}, {property.locality}, {property.city}, {property.state} - {property.pincode}</span>
                  </div>
                  <h1 className="text-2xl md:text-4xl font-bold text-foreground mb-4">{property.title}</h1>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="text-3xl font-extrabold text-primary">{formatPrice(property.price)}</span>
                    <Badge variant="secondary" className="px-4 py-1.5 text-sm capitalize">For {property.priceType}</Badge>
                    <Badge variant="outline" className="px-4 py-1.5 text-sm capitalize border-primary text-primary">{property.propertyType}</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
                  {[
                    { icon: Maximize2, label: "Area", value: `${property.area?.toLocaleString()} sq.ft` },
                    { icon: Bed, label: "Bedrooms", value: property.bedrooms || "N/A" },
                    { icon: Bath, label: "Bathrooms", value: property.bathrooms || "N/A" },
                    { icon: Home, label: "Furnishing", value: property.furnishing || "Unfurnished" },
                  ].map((feature) => (
                    <div key={feature.label} className="p-4 sm:p-5 bg-card/60 backdrop-blur-sm rounded-3xl border border-border/50 shadow-sm transition-all hover:border-primary/20 hover:bg-card">
                      <feature.icon className="w-5 h-5 sm:w-6 sm:h-6 text-primary mb-2.5 sm:mb-3" />
                      <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-widest font-black mb-0.5">{feature.label}</p>
                      <p className="text-base sm:text-lg font-black text-foreground capitalize tracking-tight leading-none">{feature.value}</p>
                    </div>
                  ))}
                </div>

                {property.vrTour && (
                  <div className="glass-card p-6 md:p-8 space-y-6">
                    <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                      <div className="w-1.5 h-6 bg-primary rounded-full" />
                      Virtual 360° Tour
                    </h2>
                    <VRTour vrTour={property.vrTour} />
                  </div>
                )}

                <div className="glass-card p-6 md:p-8 space-y-6">
                  <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                    <div className="w-1.5 h-6 bg-primary rounded-full" />
                    Description
                  </h2>
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{property.description}</p>
                </div>

                {property.amenities && property.amenities.filter((a: any) => typeof a === 'string' ? a.trim() !== '' : a.name?.trim() !== '').length > 0 && (
                  <div className="glass-card p-6 md:p-8 space-y-6">
                    <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                      <div className="w-1.5 h-6 bg-primary rounded-full" />
                      Amenities
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
                      {property.amenities.filter((a: any) => typeof a === 'string' ? a.trim() !== '' : a.name?.trim() !== '').map((amenity: any, index: number) => {
                        const name = typeof amenity === "string" ? amenity : amenity.name;
                        const quantity = typeof amenity === "string" ? 1 : (amenity.quantity || 1);
                        
                        return (
                          <div key={index} className="flex items-center gap-2 text-foreground/80">
                            <Check className="w-4 h-4 text-green-500" />
                            <span className="text-sm font-medium">
                              {name} {quantity > 1 ? `(${quantity})` : ""}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                
                {property.googleMapsLink && (
                  <div className="glass-card p-6 md:p-8">
                    <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
                       <div className="w-1.5 h-6 bg-primary rounded-full" />
                       Location Overview
                    </h2>
                    <div className="rounded-2xl overflow-hidden border border-border bg-muted/30">
                        <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-card to-muted/50 group">
                          <div className="absolute inset-0 bg-[url('https://www.google.com/maps/vt/pb=!1m4!1m3!1i13!2i5956!3i3693!2m3!1e0!2sm!3i618151909!3m8!2sen!3sin!5e1105!12m4!1e68!2m2!1sset!2sRoadmap!4e0!5m1!1e0!23i1351187!26m4!1e12!2m2!1s1i:1,t:1!2s1')] opacity-10 grayscale group-hover:grayscale-0 transition-all duration-700 pointer-events-none" />
                          <div className="relative z-10 flex flex-col items-center text-center max-w-md">
                            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6 shadow-inner group-hover:scale-110 transition-transform duration-500">
                              <MapPin className="w-10 h-10 text-primary animate-pulse" />
                            </div>
                            <h3 className="text-xl font-black mb-2 text-foreground">Verified Location Available</h3>
                            <p className="text-sm text-muted-foreground mb-8 leading-relaxed">
                              This property has a verified location link. View it directly on Google Maps for better navigation and neighborhood insights.
                            </p>
                            <a 
                              href={property.googleMapsLink} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="flex items-center gap-3 bg-primary text-white px-10 py-4 rounded-2xl font-black hover:scale-105 active:scale-95 transition-all shadow-xl shadow-primary/30 group/btn hover:shadow-primary/40 hover:-translate-y-1"
                            >
                              <span>Open Google Maps</span>
                              <div className="w-7 h-7 bg-white/20 rounded-lg flex items-center justify-center group-hover/btn:translate-x-1 transition-transform">
                                <ChevronRight className="w-4 h-4" />
                              </div>
                            </a>
                          </div>
                        </div>
                   </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-1">
                <div className="sticky top-24 space-y-6">
                  <div className="property-card p-6 shadow-xl border-primary/10">
                    <h3 className="text-lg font-bold mb-4">Contact for Inquiry</h3>
                    <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-xl mb-6">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                        {property.name?.charAt(0) || "A"}
                      </div>
                      <div>
                        <h4 className="font-bold text-foreground">{property.name || "Real Estate Agent"}</h4>
                        <p className="text-xs text-muted-foreground">Listing Owner</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Button className="w-full bg-primary hover:bg-primary-hover h-12 text-lg font-semibold shadow-lg shadow-primary/20" onClick={handleScheduleVisit}>
                        <Calendar className="w-5 h-5 mr-2" /> Schedule Visit
                      </Button>
                      <a href={`tel:${property.phone}`} className="block">
                        <Button variant="outline" className="w-full h-11">
                          <Phone className="w-4 h-4 mr-2 text-primary" /> {property.phone || "Call Agent"}
                        </Button>
                      </a>
                      <a href={`mailto:${property.email}`} className="block">
                        <Button variant="outline" className="w-full h-11">
                          <Mail className="w-4 h-4 mr-2 text-primary" /> Email Inquiry
                        </Button>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {similarProperties.length > 0 && (
              <div className="container py-16 border-t border-border mt-16">
                <h2 className="text-2xl font-bold mb-8 text-foreground">Similar Properties</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {similarProperties.map((p) => (
                    <PropertyCard key={p.id} property={p} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {showGallery && (
            <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center backdrop-blur-xl">
              <button onClick={() => setShowGallery(false)} className="absolute top-6 right-6 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-all z-[101] shadow-2xl border border-white/10 active:scale-90">
                <X className="w-6 h-6" />
              </button>
              <button onClick={prevImage} className="absolute left-4 sm:left-6 w-12 h-12 sm:w-16 sm:h-16 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center text-white transition-all shadow-2xl border border-white/5 active:scale-90">
                <ChevronLeft className="w-8 h-8 sm:w-10 sm:h-10" />
              </button>
              <div className="max-w-full max-h-[90vh] px-4 sm:px-16 flex items-center justify-center select-none">
                <motion.img 
                  key={activeImageIndex}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  src={property.images?.[activeImageIndex]} 
                  alt="" 
                  className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl" 
                />
              </div>
              <button onClick={nextImage} className="absolute right-4 sm:right-6 w-12 h-12 sm:w-16 sm:h-16 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center text-white transition-all shadow-2xl border border-white/5 active:scale-90">
                <ChevronRight className="w-8 h-8 sm:w-10 sm:h-10" />
              </button>
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 px-6 py-2.5 bg-white/10 backdrop-blur-xl rounded-full text-white text-sm font-black border border-white/10 tracking-widest shadow-2xl">
                {activeImageIndex + 1} / {property.images?.length || 0}
              </div>
            </div>
          )}

          {/* Mobile Sticky CTA Bar */}
          <div className="lg:hidden fixed bottom-6 left-6 right-6 z-[40]">
            <motion.div 
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5, type: "spring", stiffness: 100 }}
              className="bg-card/80 backdrop-blur-2xl p-4 rounded-[2rem] border border-border shadow-2xl flex items-center justify-between gap-4"
            >
              <div className="flex flex-col pl-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground leading-none mb-1">Total Price</span>
                <span className="text-xl font-black text-primary leading-none">{formatPrice(property.price)}</span>
              </div>
              <div className="flex items-center gap-2 flex-1">
                <Button 
                  className="flex-1 rounded-2xl h-12 font-black shadow-lg shadow-primary/20 bg-primary text-primary-foreground hover:bg-primary-hover active:scale-95 transition-all text-xs"
                  onClick={handleScheduleVisit}
                >
                  <Calendar className="w-4 h-4 mr-2" /> Book Visit
                </Button>
                <a href={`tel:${property.phone}`} className="shrink-0">
                  <Button variant="outline" size="icon" className="w-12 h-12 rounded-2xl border-primary/20 text-primary active:scale-95 transition-all">
                    <Phone className="w-5 h-5 flex-shrink-0" />
                  </Button>
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </>
    </>
  );
}
