import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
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
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, deleteDoc, collection, addDoc } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { PropertyMap } from "@/components/ui/PropertyMap";
import { VRTour } from "@/components/property/VRTour";

export default function PropertyDetail() {
  const { id } = useParams();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showGallery, setShowGallery] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [property, setProperty] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!id || !user) return;
    const checkSaved = async () => {
      const savedRef = doc(db, "users", user.uid, "savedProperties", id);
      const savedSnap = await getDoc(savedRef);
      setIsSaved(savedSnap.exists());
    };
    checkSaved();
  }, [id, user]);

  useEffect(() => {
    if (!id) return;
    const fetchProperty = async () => {
      try {
        const docRef = doc(db, "properties", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProperty({ id: docSnap.id, ...docSnap.data() });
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
      <Layout>
        <div className="pt-32 text-center min-h-screen">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading property details...</p>
        </div>
      </Layout>
    );
  }

  if (!property) {
    return (
      <Layout>
        <div className="pt-32 text-center min-h-screen">
          <h2 className="text-2xl font-bold mb-4">Property not found</h2>
          <Link to="/listings" className="text-primary hover:underline">Back to listings</Link>
        </div>
      </Layout>
    );
  }

  const formatPrice = (price: number) => {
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
      await addDoc(collection(db, "inquiries"), {
        userId: user.uid,
        userEmail: user.email,
        userName: user.displayName,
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
      
      <Layout>
        <div className="pt-16 min-h-screen bg-background">
          {/* Image Gallery */}
          <div className="relative bg-muted/30">
            <div className="container py-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 h-[300px] md:h-[400px] lg:h-[500px]">
                <div className="relative rounded-xl overflow-hidden cursor-pointer group" onClick={() => setShowGallery(true)}>
                  <img src={property.thumbnail || (property.images && property.images[0])} alt={property.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white font-medium bg-black/40 px-4 py-2 rounded-full backdrop-blur-sm">View all {property.images?.length || 0} photos</span>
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

              <div className="absolute top-8 right-8 flex items-center gap-2">
                <button
                  onClick={async () => {
                    if (!user) { toast.error("Please login to save properties"); navigate("/auth/login"); return; }
                    const savedRef = doc(db, "users", user.uid, "savedProperties", property.id);
                    if (isSaved) { await deleteDoc(savedRef); setIsSaved(false); toast.success("Removed from saved"); }
                    else { await setDoc(savedRef, { savedAt: new Date().toISOString(), ...property }); setIsSaved(true); toast.success("Saved to favorites"); }
                  }}
                  className={cn("w-10 h-10 rounded-lg flex items-center justify-center transition-colors shadow-lg", isSaved ? "bg-destructive text-white" : "bg-white text-foreground hover:bg-gray-100")}
                >
                  <Heart className={cn("w-5 h-5", isSaved && "fill-current")} />
                </button>
                <button className="w-10 h-10 bg-white shadow-lg rounded-lg flex items-center justify-center text-foreground hover:bg-gray-100 transition-colors">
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
                    <span>{property.address}, {property.city}, {property.state} - {property.pincode}</span>
                  </div>
                  <h1 className="text-2xl md:text-4xl font-bold text-foreground mb-4">{property.title}</h1>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="text-3xl font-extrabold text-primary">{formatPrice(property.price)}</span>
                    <Badge variant="secondary" className="px-4 py-1.5 text-sm capitalize">For {property.priceType}</Badge>
                    <Badge variant="outline" className="px-4 py-1.5 text-sm capitalize border-primary text-primary">{property.propertyType}</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { icon: Maximize2, label: "Area", value: `${property.area?.toLocaleString()} sq.ft` },
                    { icon: Bed, label: "Bedrooms", value: property.bedrooms || "N/A" },
                    { icon: Bath, label: "Bathrooms", value: property.bathrooms || "N/A" },
                    { icon: Home, label: "Furnishing", value: property.furnishing || "Unfurnished" },
                  ].map((feature) => (
                    <div key={feature.label} className="p-4 bg-muted/50 rounded-2xl border border-border/50">
                      <feature.icon className="w-5 h-5 text-primary mb-2" />
                      <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{feature.label}</p>
                      <p className="text-lg font-bold text-foreground capitalize">{feature.value}</p>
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

                {property.amenities && property.amenities.length > 0 && (
                  <div className="glass-card p-6 md:p-8 space-y-6">
                    <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                      <div className="w-1.5 h-6 bg-primary rounded-full" />
                      Amenities
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4">
                      {property.amenities.map((amenity: string) => (
                        <div key={amenity} className="flex items-center gap-2 text-foreground/80">
                          <Check className="w-4 h-4 text-green-500" />
                          <span className="text-sm font-medium">{amenity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="glass-card p-6 md:p-8">
                   <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
                      <div className="w-1.5 h-6 bg-primary rounded-full" />
                      Location Overview
                   </h2>
                   <div className="h-64 sm:h-80 w-full bg-muted rounded-xl overflow-hidden border border-border">
                     <PropertyMap 
                        location={property.location} 
                        address={`${property.address}, ${property.city}, ${property.state}, ${property.pincode}`} 
                     />
                  </div>
                </div>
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
          </div>

          {showGallery && (
            <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center">
              <button onClick={() => setShowGallery(false)} className="absolute top-6 right-6 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors z-20">
                <X className="w-6 h-6" />
              </button>
              <button onClick={prevImage} className="absolute left-6 w-14 h-14 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center text-white transition-colors">
                <ChevronLeft className="w-8 h-8" />
              </button>
              <div className="max-w-5xl max-h-[85vh] mx-16 select-none">
                <img src={property.images?.[activeImageIndex]} alt="" className="max-w-full max-h-[85vh] object-contain" />
              </div>
              <button onClick={nextImage} className="absolute right-6 w-14 h-14 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center text-white transition-colors">
                <ChevronRight className="w-8 h-8" />
              </button>
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 px-4 py-2 bg-black/50 backdrop-blur-md rounded-full text-white text-sm font-medium">
                {activeImageIndex + 1} / {property.images?.length || 0}
              </div>
            </div>
          )}
        </div>
      </Layout>
    </>
  );
}
