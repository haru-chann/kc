import { useState, useEffect } from "react";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Helmet } from "react-helmet-async";
import { toast } from "sonner";
import { Upload, Home, Camera, MapPin, IndianRupee, CheckCircle2, Building2, Video, Loader2, Eye as EyeIcon, X, Megaphone, Info, Search, ChevronRight, Plus, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { db, storage } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { MediaCarousel } from "@/components/ui/MediaCarousel";
import { PropertyCard } from "@/components/property/PropertyCard";
import { useForm, Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

interface CitySearchResult {
  id: number;
  name: string;
  state: string;
}

const propertyTypes = ["Residential", "Commercial", "Land", "Plots", "Luxury", "Agricultural", "Hostel", "Rental"];
const steps = [
  { id: 1, title: "Details", icon: Home },
  { id: 2, title: "Location", icon: MapPin },
  { id: 3, title: "Pricing", icon: IndianRupee },
  { id: 4, title: "Media", icon: Camera },
  { id: 5, title: "Preview", icon: EyeIcon },
];
const DRAFT_KEY = "list_property_draft";

const propertySchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  propertyType: z.string().min(1, "Please select a property type"),
  bedrooms: z.coerce.number().min(0).optional(),
  bathrooms: z.coerce.number().min(0).optional(),
  area: z.coerce.number().min(1, "Area must be at least 1 sq.ft"),
  description: z.string().min(20, "Description must be at least 20 characters").max(1000, "Description must be at most 1000 characters"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  pincode: z.string().min(6, "Valid PIN code is required"),
  locality: z.string().min(2, "Locality/Area is required"),
  googleMapsLink: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  price: z.coerce.number().min(1, "Price is required"),
  priceType: z.enum(["sale", "rent"]),
  furnishing: z.string().optional(),
  facing: z.string().optional(),
  amenities: z.array(z.object({ 
    name: z.string(), 
    quantity: z.coerce.number().min(0).optional().or(z.literal(0)) 
  })).optional(),
  parking: z.string().optional(),
  name: z.string().min(2, "Contact Name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(10, "Valid phone number is required"),
});

type PropertyFormValues = z.infer<typeof propertySchema>;

export default function ListProperty() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [fileProgress, setFileProgress] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [sponsorshipRequested, setSponsorshipRequested] = useState(false);
  
  const [files, setFiles] = useState<File[]>([]);
  const [vrFile, setVrFile] = useState<File | null>(null);
  const [vrType, setVrType] = useState<"none" | "panorama" | "youtube">("none");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [citySuggestions, setCitySuggestions] = useState<CitySearchResult[]>([]);
  const [searchCache, setSearchCache] = useState<Record<string, CitySearchResult[]>>({});
  const [isSearchingCities, setIsSearchingCities] = useState(false);
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [isStateLocked, setIsStateLocked] = useState(false);
  const [localitySuggestions, setLocalitySuggestions] = useState<any[]>([]);
  const [isLocalitySearching, setIsLocalitySearching] = useState(false);
  const [thumbnailIndex, setThumbnailIndex] = useState(0);

  const loadDraft = () => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Sanitize amenities from draft
        if (parsed.amenities && Array.isArray(parsed.amenities)) {
          parsed.amenities = parsed.amenities.map((a: any) => 
            typeof a === 'string' ? { name: a, quantity: 1 } : a
          ).filter((a: any) => a && typeof a === 'object' && a.name);
        }
        return parsed;
      }
    } catch (e) {
      // Ignored: No draft found or invalid JSON
    }
    return {
      title: "", description: "", propertyType: "",
      bedrooms: 0, bathrooms: 0, area: 0,
      address: "", city: "", state: "", pincode: "", locality: "", googleMapsLink: "",
      price: 0, priceType: "sale" as const,
      furnishing: "unfurnished", facing: "", amenities: [], parking: "none",
      name: user?.displayName || "", email: user?.email || "", phone: "",
    };
  };

  const form = useForm<PropertyFormValues>({ resolver: zodResolver(propertySchema), defaultValues: loadDraft() });
  const { register, handleSubmit, watch, formState: { errors }, reset, trigger, setValue } = form;

  useEffect(() => {
    if (submitted || isLoading) return;
    const subscription = watch((value) => { 
      if (!submitted && !isLoading) {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(value)); 
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, submitted, isLoading]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files as FileList)]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: PropertyFormValues) => {
    if (!user) { toast.error("Please login to list a property"); navigate("/auth/login"); return; }
    if (files.length === 0) { toast.error("Please upload at least one image or video"); return; }

    setIsLoading(true);
    setFileProgress(new Array(files.length).fill(0));
    setUploadProgress(`Uploading 0 of ${files.length} media files...`);

    try {
      // Upload each file with per-file progress tracking using resumable uploads
      const uploadSingleFile = (file: File, index: number): Promise<string> => {
        return new Promise((resolve, reject) => {
          const storageRef = ref(storage, `properties/${user.uid}/${Date.now()}_${index}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '')}`);
          const uploadTask = uploadBytesResumable(storageRef, file);

          uploadTask.on('state_changed',
            (snapshot) => {
              const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
              setFileProgress(prev => { const next = [...prev]; next[index] = pct; return next; });
              const doneCount = index;
              setUploadProgress(`Uploading ${doneCount + 1} of ${files.length} media files... (${pct}%)`);
            },
            (error) => reject(error),
            async () => {
              try {
                const url = await getDownloadURL(uploadTask.snapshot.ref);
                resolve(url);
              } catch (err) { reject(err); }
            }
          );
        });
      };

      const mediaUrls = await Promise.all(files.map((file, i) => uploadSingleFile(file, i)));
      const thumbnailUrl = mediaUrls[thumbnailIndex] || mediaUrls[0] || "";
      setUploadProgress("Saving to database...");

      const combinedText = `${data.title} ${data.city} ${data.state} ${data.address} ${data.propertyType}`;
      const words = combinedText.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w.length >= 1);
      const searchKeywords = Array.from(new Set(
        words.flatMap(word => {
          const prefixes = [];
          for (let i = 1; i <= word.length; i++) {
            prefixes.push(word.substring(0, i));
          }
          return prefixes;
        })
      )).slice(0, 100);

      let vrTour = null;
      if (vrType === "youtube" && youtubeUrl) {
        vrTour = { type: "youtube", url: youtubeUrl };
      } else if (vrType === "panorama" && vrFile) {
        setUploadProgress("Uploading 360° VR Tour...");
        const vrRef = ref(storage, `vr_tours/${user.uid}/${Date.now()}_${vrFile.name.replace(/[^a-zA-Z0-9.-]/g, '')}`);
        const vrTask = uploadBytesResumable(vrRef, vrFile);
        await new Promise<void>((resolve, reject) => {
          vrTask.on('state_changed', null, reject, () => resolve());
        });
        vrTour = { type: "panorama", url: await getDownloadURL(vrTask.snapshot.ref) };
      }

      setUploadProgress("Finalizing...");
      
      try {
        // Use a timeout to prevent absolute hangs on misconfigured projects or offline states with persistence
        const savePromise = addDoc(collection(db, "properties"), {
          ...data, images: mediaUrls, thumbnail: thumbnailUrl,
          searchKeywords, vrTour, sponsorshipRequested,
          userId: user.uid, status: "pending", createdAt: new Date().toISOString(),
        });

        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error("The connection to the database timed out. This usually means the Firebase project ID is wrong or the Firestore database hasn't been initialized.")), 15000)
        );

        await Promise.race([savePromise, timeoutPromise]);

        setSubmitted(true);
        localStorage.removeItem(DRAFT_KEY);
        reset(); setFiles([]); setVrFile(null); setYoutubeUrl(""); setVrType("none");
        setSponsorshipRequested(false); setFileProgress([]);
        
        toast.success("Property listed successfully! It is now under review.");
      } catch (dbError: any) {
        console.error("Database save error:", dbError);
        let msg = "Failed to save listing to database.";
        if (dbError.message?.includes("not-found") || dbError.message?.includes("404")) {
          msg = "Critical: Firestore Database not found for this project. Please initialize Firestore in the Firebase Console.";
        } else if (dbError.message?.includes("permission")) {
          msg = "Permission denied. Please check your Firestore security rules.";
        } else if (dbError.message?.includes("timeout")) {
          msg = dbError.message;
        }
        throw new Error(msg);
      }

    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Failed to upload media. Please check your network.";
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
      setUploadProgress("");
    }
  };

  const handleNextStep = async () => {
    const fieldMap: Record<number, string[]> = {
      1: ["title", "propertyType", "bedrooms", "bathrooms", "area", "description"],
      2: ["address", "city", "state", "pincode", "locality", "googleMapsLink"],
      3: ["price", "priceType"],
      4: [], // Map to empty, files checked manually
    };
    
    if (currentStep === 4 && files.length === 0) {
      toast.error("Please select at least one photo or video before previewing.");
      return;
    }

    const fieldsToValidate = fieldMap[currentStep];
    if (fieldsToValidate && fieldsToValidate.length > 0) {
      const isValid = await trigger(fieldsToValidate as Path<PropertyFormValues>[]);
      if (isValid) setCurrentStep((prev) => Math.min(5, prev + 1));
    } else {
      setCurrentStep((prev) => Math.min(5, prev + 1));
    }
  };

  return (
    <>
      <Helmet>
        <title>List Your Property | KC Associates</title>
        <meta name="description" content="List your property with KC Associates and reach thousands of potential buyers." />
      </Helmet>

      <>
        {/* Hero */}
        <section className="relative bg-gradient-to-br from-primary via-primary to-primary-hover pt-32 pb-16">
          <div className="container relative z-10">
            <div className="max-w-2xl mx-auto text-center">
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-primary-foreground mb-4">List Your Property</h1>
              <p className="text-lg text-primary-foreground/80">Reach thousands of potential buyers with our premium listing service</p>
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section className="py-8 sm:py-12 bg-muted/50 border-y border-border">
          <div className="container">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {[
                { icon: Building2, title: "Visibility", mdTitle: "Premium Visibility", desc: "Homepage & Search" },
                { icon: Video, title: "Media", mdTitle: "Media Rich", desc: "HD Photos & VR" },
                { icon: CheckCircle2, title: "Verified", mdTitle: "Verified Listing", desc: "Trusted by buyers" },
                { icon: Upload, title: "Fast", mdTitle: "Fast Submit", desc: "Quick process" },
              ].map((item) => (
                <div key={item.title} className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3 p-4 bg-card rounded-2xl border border-border/50 shadow-sm transition-all hover:border-primary/20">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <item.icon className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-foreground leading-tight mb-1">
                      <span className="md:hidden">{item.title}</span>
                      <span className="hidden md:inline">{item.mdTitle}</span>
                    </h3>
                    <p className="text-[10px] sm:text-xs text-muted-foreground font-medium leading-tight">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Form Section - High Contrast Depth */}
        <section className="py-16 md:py-24 bg-slate-100/50 min-h-screen">
          <div className="container">
            <div className="max-w-4xl mx-auto px-4 sm:px-0">
              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.div key="success" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} className="text-center py-20">
                    <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-8">
                      <CheckCircle2 className="w-12 h-12 text-primary" />
                    </div>
                    <h2 className="text-3xl font-bold text-foreground mb-4">Listing Submitted Successfully!</h2>
                    <p className="text-lg text-muted-foreground mb-2">Our team will verify the listing shortly.</p>
                    <div className="mt-8 flex gap-4 justify-center">
                      <Button onClick={() => { setSubmitted(false); setCurrentStep(1); }}>List Another Property</Button>
                      <Button variant="outline" onClick={() => navigate("/profile")}>Go to Dashboard</Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>                    <div className="flex items-center justify-between mb-12 overflow-x-auto pb-4 no-scrollbar -mx-4 px-6 sm:mx-0 sm:px-0 relative z-20">
                      <div className="flex items-center min-w-max sm:min-w-0 sm:w-full px-2">
                        {steps.map((step, index) => (
                          <div key={step.id} className="flex items-center flex-shrink-0 sm:flex-1">
                             <div className={cn(
                               "flex flex-col items-center gap-2 px-6 sm:px-0 transition-all duration-300 relative",
                               currentStep >= step.id ? "text-blue-600" : "text-muted-foreground opacity-40"
                             )}>
                               <div className={cn(
                                 "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-sm border shrink-0 relative z-10",
                                 currentStep >= step.id 
                                   ? "bg-blue-600/10 text-blue-600 border-blue-600/20 shadow-[0_8px_16px_-4px_rgba(37,99,235,0.4)] backdrop-blur-md" 
                                   : "bg-muted/30 text-muted-foreground border-transparent"
                               )}>
                                 <step.icon className="w-5 h-5 stroke-[2.5px]" />
                               </div>
                               <span className="text-[10px] font-black uppercase tracking-widest leading-none text-center">{step.title}</span>
                             </div>
                             {index < steps.length - 1 && (
                               <div className={`w-8 sm:flex-1 h-[2px] mx-1 sm:mx-4 rounded-full transition-colors ${currentStep > step.id ? "bg-blue-600 shadow-[0_0_10px_rgba(37,99,235,0.3)]" : "bg-slate-200"}`} />
                             )}
                          </div>
                        ))}
                      </div>
                    </div>


                    {/* Form — each step is independently animated */}
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (currentStep !== 5) return;
                        handleSubmit(onSubmit)(e);
                      }} 
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
                          e.preventDefault();
                        }
                      }}
                      className="bg-white p-6 sm:p-10 rounded-[2.5rem] border border-slate-200/60 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.08),0_12px_24px_-4px_rgba(37,99,235,0.04)]"
                    >
                      <AnimatePresence mode="wait">
                        <motion.div key={currentStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>

                          {/* STEP 1 */}
                          {currentStep === 1 && (
                            <div className="space-y-6">
                              <div className="flex justify-between items-center mb-4">
                                <h2 className="text-lg font-bold text-foreground">Property Details</h2>
                                <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full uppercase tracking-wider">Draft Auto-Saving</span>
                              </div>
                              <div>
                                <Label htmlFor="title">Property Title *</Label>
                                <Input id="title" {...register("title")} placeholder="e.g., Luxurious 3 BHK Apartment in Bandra" className="mt-1" />
                                {errors.title && <p className="text-destructive text-sm mt-1">{errors.title.message}</p>}
                              </div>
                              <div>
                                <Label htmlFor="propertyType" className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2 block">Property Type *</Label>
                                <div className="relative group">
                                  <Home className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500 transition-transform group-hover:scale-110" />
                                  <select 
                                    id="propertyType" 
                                    {...register("propertyType")} 
                                    className="w-full pl-10 pr-10 py-3 bg-muted/40 border border-transparent hover:border-blue-500/10 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/5 text-sm font-medium transition-all appearance-none cursor-pointer"
                                  >
                                    <option value="">Choose an option</option>
                                    {propertyTypes.map((t) => (<option key={t} value={t.toLowerCase()}>{t}</option>))}
                                  </select>
                                  <ChevronRight className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground rotate-90 pointer-events-none" />
                                </div>
                                {errors.propertyType && <p className="text-destructive text-sm mt-1">{errors.propertyType.message}</p>}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                  <Label htmlFor="bedrooms">Bedrooms</Label>
                                  <Input id="bedrooms" type="number" {...register("bedrooms")} placeholder="3" className="mt-1" />
                                </div>
                                <div>
                                  <Label htmlFor="bathrooms">Bathrooms</Label>
                                  <Input id="bathrooms" type="number" {...register("bathrooms")} placeholder="2" className="mt-1" />
                                </div>
                                <div>
                                  <Label htmlFor="area">Area (sq.ft) *</Label>
                                  <Input id="area" type="number" {...register("area")} placeholder="1500" className="mt-1" />
                                  {errors.area && <p className="text-destructive text-sm mt-1">{errors.area.message}</p>}
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <Label htmlFor="furnishing">Furnishing status</Label>
                                  <select id="furnishing" {...register("furnishing")} className="w-full mt-1 px-4 py-2 bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20">
                                    <option value="unfurnished">Unfurnished</option>
                                    <option value="semi-furnished">Semi-Furnished</option>
                                    <option value="fully-furnished">Fully-Furnished</option>
                                  </select>
                                </div>
                                <div>
                                  <Label htmlFor="facing">Facing (Optional)</Label>
                                  <Input id="facing" {...register("facing")} placeholder="e.g., East, North-East" className="mt-1" />
                                </div>
                              </div>
                              <div>
                                <div className="flex justify-between items-end mb-1">
                                  <Label htmlFor="description">Description *</Label>
                                  <span className={cn("text-[10px] font-bold uppercase tracking-wider", (watch("description")?.length || 0) > 900 ? "text-destructive" : "text-muted-foreground")}>
                                    {watch("description")?.length || 0} / 1000
                                  </span>
                                </div>
                                <Textarea 
                                  id="description" 
                                  {...register("description")} 
                                  placeholder="Describe your property in detail..." 
                                  rows={4} 
                                  className="mt-1" 
                                  maxLength={1000}
                                />
                                {errors.description && <p className="text-destructive text-sm mt-1">{errors.description.message}</p>}
                              </div>
                                <div>
                                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4 block">
                                    Amenities & Features
                                  </Label>
                                  
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {( () => {
                                      const defaultAmenities = ["Gym", "Pool", "Lift", "Security", "Parking", "Power Backup", "Club House", "Garden"];
                                      const currentAmenities = watch("amenities") || [];
                                      const customAmenitiesInState = currentAmenities.filter(a => a && a.name && !defaultAmenities.includes(a.name));
                                      const combinedList = [...defaultAmenities, ...customAmenitiesInState.map(a => a.name)];

                                      return combinedList.map((amenityName) => {
                                        const index = currentAmenities.findIndex(a => a && a.name === amenityName);
                                        const isChecked = index !== -1;

                                        return (
                                          <div 
                                            key={amenityName} 
                                            onClick={() => {
                                              const newAmenities = [...currentAmenities];
                                              if (!isChecked) {
                                                newAmenities.push({ name: amenityName, quantity: 1 });
                                              } else {
                                                const idxToRemove = newAmenities.findIndex(a => a.name === amenityName);
                                                if (idxToRemove !== -1) newAmenities.splice(idxToRemove, 1);
                                              }
                                              setValue("amenities", newAmenities);
                                            }}
                                            className={cn(
                                              "group flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 cursor-pointer",
                                              isChecked 
                                                ? "bg-blue-600/5 border-blue-600/30 shadow-[0_12px_24px_-8px_rgba(37,99,235,0.1)]" 
                                                : "bg-white border-slate-100 hover:border-slate-200 shadow-sm"
                                            )}
                                          >
                                            <div className="flex items-center gap-4">
                                              <div 
                                                className={cn(
                                                  "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300",
                                                  isChecked ? "bg-blue-600 border-blue-600" : "border-slate-200 bg-white group-hover:border-slate-300"
                                                )}
                                              >
                                                {isChecked && <Check className="w-3.5 h-3.5 text-white" />}
                                              </div>
                                              <span className={cn(
                                                "text-sm font-semibold transition-colors",
                                                isChecked ? "text-blue-700" : "text-slate-600"
                                              )}>
                                                {amenityName}
                                              </span>
                                            </div>

                                            {isChecked && (
                                              <div 
                                                onClick={(e) => e.stopPropagation()}
                                                className="flex items-center gap-2 bg-white rounded-xl px-2.5 py-1.5 border border-blue-600/10 shadow-sm animate-in fade-in slide-in-from-right-2 duration-300"
                                              >
                                                <button 
                                                  type="button"
                                                  onClick={() => {
                                                    const newAmt = Math.max(1, (currentAmenities[index].quantity || 1) - 1);
                                                    const nav = [...currentAmenities];
                                                    nav[index].quantity = newAmt;
                                                    setValue("amenities", nav);
                                                  }}
                                                  className="w-5 h-5 flex items-center justify-center text-blue-600 hover:bg-blue-50 rounded transition-colors font-bold"
                                                >
                                                  -
                                                </button>
                                                <span className="text-[11px] font-black w-4 text-center text-blue-700">
                                                  {currentAmenities[index].quantity || 1}
                                                </span>
                                                <button 
                                                  type="button"
                                                  onClick={() => {
                                                    const newAmt = (currentAmenities[index].quantity || 1) + 1;
                                                    const nav = [...currentAmenities];
                                                    nav[index].quantity = newAmt;
                                                    setValue("amenities", nav);
                                                  }}
                                                  className="w-5 h-5 flex items-center justify-center text-blue-600 hover:bg-blue-50 rounded transition-colors font-bold"
                                                >
                                                  +
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        );
                                      });
                                    })()}
                                  </div>

                                  {/* Custom Amenities Section */}
                                  <div className="mt-10">
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">
                                      Add any other amenity
                                    </h4>
                                    <div className="flex gap-2">
                                      <Input 
                                        id="custom-amenity-name" 
                                        placeholder="E.g., Library, Pet Park..." 
                                        className="font-bold rounded-xl"
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            const input = e.target as HTMLInputElement;
                                            if (input.value) {
                                              const current = watch("amenities") || [];
                                              if (!current.some(a => a.name.toLowerCase() === input.value.toLowerCase())) {
                                                setValue("amenities", [...current, { name: input.value, quantity: 1 }]);
                                              }
                                              input.value = "";
                                            }
                                          }
                                        }}
                                      />
                                      <Button 
                                        type="button" 
                                        variant="outline" 
                                        className="font-bold uppercase tracking-tight rounded-xl px-6"
                                        onClick={() => {
                                          const input = document.getElementById("custom-amenity-name") as HTMLInputElement;
                                          if (input.value) {
                                            const current = watch("amenities") || [];
                                            if (!current.some(a => a.name.toLowerCase() === input.value.toLowerCase())) {
                                              setValue("amenities", [...current, { name: input.value, quantity: 1 }]);
                                            }
                                            input.value = "";
                                          }
                                        }}
                                      >
                                        Add
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}

                          {/* STEP 2 */}
                          {currentStep === 2 && (
                            <div className="space-y-6">
                              <h2 className="text-xl font-semibold text-foreground mb-6">Location Details</h2>
                              <div>
                                <Label htmlFor="address">Full Address *</Label>
                                <Textarea id="address" {...register("address")} placeholder="Enter complete address" rows={2} className="mt-1" />
                                {errors.address && <p className="text-destructive text-sm mt-1">{errors.address.message}</p>}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="relative">
                                  <Label htmlFor="city">City *</Label>
                                  <Input 
                                    id="city" 
                                    {...register("city")} 
                                    placeholder="Mumbai" 
                                    className="mt-1"
                                    autoComplete="off"
                                    onFocus={() => {
                                      const value = watch("city");
                                      if (value?.length > 1) setShowCitySuggestions(true);
                                    }}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      setValue("city", value);
                                      
                                      if (searchTimeout) clearTimeout(searchTimeout);
                                                                           if (value.length >= 2) {
                                         const timeout = setTimeout(async () => {
                                           // Check cache first
                                           if (searchCache[value.toLowerCase()]) {
                                             setCitySuggestions(searchCache[value.toLowerCase()]);
                                             setShowCitySuggestions(true);
                                             return;
                                           }

                                           // Abort previous request before starting new one
                                           if (abortController) abortController.abort();
                                           const controller = new AbortController();
                                           setAbortController(controller);

                                           setIsSearchingCities(true);
                                           try {
                                             const response = await fetch(
                                               `https://nominatim.openstreetmap.org/search?city=${encodeURIComponent(value)}&country=India&format=json&addressdetails=1&limit=7&featuretype=city`,
                                               { signal: controller.signal }
                                             );
                                             if (!response.ok) {
                                                if (response.status === 429) {
                                                  console.warn("Too many requests to Nominatim. Please wait a moment.");
                                                  // Optionally, show a user-friendly message
                                                }
                                                throw new Error(`HTTP error! status: ${response.status}`);
                                              }
                                             
                                             const data = await response.json();
                                             const suggestions = data.map((item: any) => ({
                                               id: item.place_id,
                                               name: item.address.city || item.address.town || item.address.village || item.display_name.split(',')[0],
                                               state: item.address.state || ""
                                             }));

                                             // Cache the results
                                             setSearchCache(prev => ({ ...prev, [value.toLowerCase()]: suggestions }));
                                             setCitySuggestions(suggestions);
                                             setShowCitySuggestions(suggestions.length > 0);
                                           } catch (error: any) {
                                             if (error.name !== "AbortError") {
                                               console.error("City search error:", error);
                                             }
                                           } finally {
                                             setIsSearchingCities(false);
                                           }
                                         }, 300);
                                        setSearchTimeout(timeout);
                                      } else {
                                        setShowCitySuggestions(false);
                                      }
                                    }}
                                    onBlur={() => setTimeout(() => setShowCitySuggestions(false), 200)}
                                  />
                                  <AnimatePresence>
                                    {showCitySuggestions && (
                                      <motion.div 
                                        initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                        className="absolute z-50 w-full mt-2 bg-white/95 backdrop-blur-xl border border-border rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] overflow-hidden"
                                      >
                                        <div className="p-2 border-b border-border/50 bg-muted/30 flex justify-between items-center">
                                          <div className="flex items-center gap-2">
                                            <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground underline decoration-primary/30 underline-offset-4">Select City</p>
                                            {isSearchingCities && (
                                              <div className="flex items-center gap-1.5 px-2 py-0.5 bg-primary/10 rounded-full">
                                                <Loader2 className="w-2.5 h-2.5 animate-spin text-primary" />
                                                <span className="text-[8px] font-bold text-primary uppercase tracking-tighter">Searching...</span>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                        {citySuggestions.map((suggestion) => (
                                          <button
                                            key={suggestion.id}
                                            type="button"
                                            className="w-full text-left px-5 py-3.5 hover:bg-primary/5 transition-colors border-b border-border/30 last:border-0 group"
                                            onClick={() => {
                                              setValue("city", suggestion.name);
                                              setValue("state", suggestion.state);
                                              setIsStateLocked(true);
                                              setShowCitySuggestions(false);
                                            }}
                                          >
                                            <p className="font-black text-[13px] text-foreground group-hover:text-primary transition-colors">{suggestion.name}</p>
                                            <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">{suggestion.state}</p>
                                          </button>
                                        ))}
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                  {errors.city && <p className="text-destructive text-sm mt-1">{errors.city.message}</p>}
                                </div>
                                <div>
                                  <div className="flex justify-between items-center mb-1">
                                    <Label htmlFor="state">State *</Label>
                                    {isStateLocked && (
                                      <button 
                                        type="button" 
                                        onClick={() => setIsStateLocked(false)}
                                        className="text-[10px] font-bold text-primary hover:underline uppercase tracking-wider"
                                      >
                                        Change
                                      </button>
                                    )}
                                  </div>
                                  <Input 
                                    id="state" 
                                    {...register("state")} 
                                    placeholder="State" 
                                    className={cn("mt-1 transition-all", isStateLocked && "bg-muted/50 font-bold opacity-70")} 
                                    readOnly={isStateLocked} 
                                  />
                                  {errors.state && <p className="text-destructive text-sm mt-1">{errors.state.message}</p>}
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <Label htmlFor="pincode">PIN Code *</Label>
                                  <div className="relative mt-1">
                                    <Input 
                                      id="pincode" 
                                      {...register("pincode")} 
                                      placeholder="400001" 
                                      maxLength={6}
                                      onChange={async (e) => {
                                        const val = e.target.value.replace(/\D/g, "");
                                        setValue("pincode", val);
                                        if (val.length === 6) {
                                          toast.loading("Verifying PIN code...", { id: "pincode-loading" });
                                          try {
                                            const res = await fetch(`https://api.postalpincode.in/pincode/${val}`);
                                            const data = await res.json();
                                            if (data[0].Status === "Success") {
                                              const details = data[0].PostOffice[0];
                                              setValue("city", details.District || details.Division);
                                              setValue("state", details.State);
                                              setValue("locality", details.Name);
                                              setIsStateLocked(true);
                                              toast.success("Location verified & autofilled!", { id: "pincode-loading" });
                                            } else {
                                              toast.error("Invalid PIN code. Please check again.", { id: "pincode-loading" });
                                            }
                                          } catch (err) {
                                            toast.error("Could not verify PIN code automatically.", { id: "pincode-loading" });
                                          }
                                        }
                                      }}
                                    />
                                    {watch("pincode")?.length === 6 && (
                                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                                      </div>
                                    )}
                                  </div>
                                  {errors.pincode && <p className="text-destructive text-sm mt-1">{errors.pincode.message}</p>}
                                </div>
                                <div>
                                  <Label htmlFor="locality">Area / Locality *</Label>
                                  <div className="relative mt-1">
                                    <Input 
                                      id="locality" 
                                      {...register("locality")} 
                                      placeholder="e.g. Bandra West, Mumbai" 
                                      onChange={async (e) => {
                                        const val = e.target.value;
                                        setValue("locality", val);
                                        if (val.length >= 3) {
                                          setIsLocalitySearching(true);
                                          try {
                                             const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(val)}&format=json&addressdetails=1&limit=5&countrycodes=in`);
                                             const data = await res.json();
                                             setLocalitySuggestions(data);
                                          } catch (err) {
                                             console.error("Locality search error:", err);
                                          } finally {
                                             setIsLocalitySearching(false);
                                          }
                                        } else {
                                          setLocalitySuggestions([]);
                                        }
                                      }}
                                    />
                                    
                                    {isLocalitySearching && (
                                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                        <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                                      </div>
                                    )}

                                    {/* Suggestions Dropdown */}
                                    {localitySuggestions.length > 0 && (
                                      <div className="absolute left-0 right-0 top-full mt-1 bg-card border border-border shadow-xl rounded-xl overflow-hidden z-[110] max-h-60 overflow-y-auto">
                                        {localitySuggestions.map((suggestion, idx) => (
                                          <button
                                            key={idx}
                                            type="button"
                                            onClick={() => {
                                              const addr = suggestion.address;
                                              const city = addr.city || addr.town || addr.village || addr.suburb || addr.district;
                                              const state = addr.state;
                                              const postcode = addr.postcode;
                                              const name = suggestion.display_name.split(",")[0];

                                              if (city) setValue("city", city);
                                              if (state) setValue("state", state);
                                              if (postcode) setValue("pincode", postcode);
                                              setValue("locality", name);
                                              
                                              setLocalitySuggestions([]);
                                              setIsStateLocked(true);
                                              toast.success("Location details autofilled!");
                                            }}
                                            className="w-full px-4 py-3 text-left text-sm hover:bg-muted transition-colors border-b border-border last:border-0"
                                          >
                                            <p className="font-bold text-foreground truncate">
                                              {suggestion.display_name.split(",")[0]}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground truncate uppercase font-medium">
                                              {suggestion.display_name.split(",").slice(1).join(",").trim()}
                                            </p>
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  {errors.locality && <p className="text-destructive text-sm mt-1">{errors.locality.message}</p>}
                                </div>
                              </div>

                              <div className="pt-4 border-t border-border mt-8">
                                <h3 className="font-medium text-foreground mb-2">Google Maps Link (Optional)</h3>
                                <p className="text-sm text-muted-foreground mb-4">Paste the link from Google Maps here to help buyers pinpoint your exact location.</p>
                                <Input id="googleMapsLink" {...register("googleMapsLink")} placeholder="https://goo.gl/maps/..." className="mt-1" />
                                {errors.googleMapsLink && <p className="text-destructive text-sm mt-1">{errors.googleMapsLink.message}</p>}
                              </div>
                            </div>
                          )}

                          {/* STEP 3 */}
                          {currentStep === 3 && (
                            <div className="space-y-6">
                              <h2 className="text-xl font-semibold text-foreground mb-6">Pricing Information</h2>
                              <div>
                                <Label>Listing Type *</Label>
                                <div className="flex gap-4 mt-2">
                                  {["sale", "rent"].map((type) => (
                                    <label key={type} className={`flex-1 px-4 py-4 rounded-xl border-2 cursor-pointer transition-colors text-center ${watch("priceType") === type ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-primary/50"}`}>
                                      <input type="radio" value={type} {...register("priceType")} className="sr-only" />
                                      <span className="font-bold text-lg capitalize">{type === "sale" ? "For Sale" : "For Rent"}</span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <Label htmlFor="price">{watch("priceType") === "rent" ? "Monthly Rent (₹) *" : "Total Price (₹) *"}</Label>
                                <div className="relative mt-2">
                                  <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                  <Input id="price" type="number" {...register("price")} placeholder={watch("priceType") === "rent" ? "50000" : "10000000"} className="pl-12 py-6 text-lg" />
                                </div>
                                {errors.price && <p className="text-destructive text-sm mt-1">{errors.price.message}</p>}
                              </div>

                              {/* Sponsorship / Promotion Toggle */}
                              <div className="pt-6 border-t border-border mt-6">
                                <label
                                  className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${sponsorshipRequested ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"}`}
                                  onClick={() => setSponsorshipRequested(prev => !prev)}
                                >
                                  <div className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${sponsorshipRequested ? "bg-primary border-primary" : "border-muted-foreground/40"}`}>
                                    {sponsorshipRequested && <CheckCircle2 className="w-3.5 h-3.5 text-primary-foreground" />}
                                  </div>
                                  <div>
                                    <span className="font-semibold text-foreground flex items-center gap-2">
                                      <Megaphone className="w-4 h-4 text-primary" />
                                      Promote this listing
                                    </span>
                                    <p className="text-sm text-muted-foreground mt-1">Get featured placement and reach more buyers with our sponsorship program.</p>
                                  </div>
                                </label>
                                {sponsorshipRequested && (
                                  <div className="mt-3 flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
                                    <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                                    <p className="text-sm text-blue-700 dark:text-blue-300">
                                      We will contact you as soon as possible to discuss sponsorship and promotion options for your listing.
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* STEP 4 */}
                          {currentStep === 4 && (
                            <div className="space-y-6">
                              <h2 className="text-xl font-semibold text-foreground mb-6">Media (Photos & Videos)</h2>
                              <div>
                                <p className="text-sm text-muted-foreground mb-4">Your first image will be used as the thumbnail. You can upload high-quality photos and MP4 videos.</p>
                                
                                <div className="mt-2 border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-primary/50 transition-colors cursor-pointer bg-muted/30" onClick={() => document.getElementById("file-upload")?.click()}>
                                  <Upload className="w-12 h-12 text-primary mx-auto mb-3" />
                                  <p className="text-foreground font-medium text-lg">Click to browse media files</p>
                                  <p className="text-sm text-muted-foreground mt-1">Supports Images & MP4 videos (up to 50MB each)</p>
                                  <input id="file-upload" type="file" multiple accept="image/*,video/*" className="hidden" onChange={handleFileChange} />
                                </div>

                                {files.length > 0 && (
                                  <div className="mt-6">
                                    <h4 className="font-medium mb-3">Selected Media ({files.length}) - Drag to reorder</h4>
                                    <Reorder.Group axis="y" values={files} onReorder={setFiles} className="space-y-4">
                                      {files.map((file, i) => (
                                        <Reorder.Item 
                                          key={file.name + i} 
                                          value={file}
                                          className={cn(
                                            "flex items-center gap-4 p-4 bg-muted/50 rounded-2xl border-2 transition-all relative group",
                                            thumbnailIndex === i ? "border-primary ring-4 ring-primary/10" : "border-transparent"
                                          )}
                                        >
                                          <div className="w-20 h-20 rounded-xl overflow-hidden shadow-md shrink-0 bg-black/5">
                                            {file.type.startsWith("video/") ? (
                                              <video src={URL.createObjectURL(file)} className="w-full h-full object-cover" />
                                            ) : (
                                              <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
                                            )}
                                          </div>
                                          
                                          <div className="flex-1 min-w-0">
                                            <p className="text-sm font-bold text-foreground truncate">{file.name}</p>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mt-1">
                                              {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.type.split('/')[1].toUpperCase()}
                                            </p>
                                            
                                            <div className="flex items-center gap-3 mt-3">
                                              <Button 
                                                type="button" 
                                                variant={thumbnailIndex === i ? "default" : "outline"} 
                                                size="sm" 
                                                className="h-8 rounded-lg text-[10px] font-black uppercase tracking-widest"
                                                onClick={() => setThumbnailIndex(i)}
                                              >
                                                {thumbnailIndex === i ? "Thumbnail" : "Set Thumbnail"}
                                              </Button>
                                              <Button 
                                                type="button" 
                                                variant="destructive" 
                                                size="icon" 
                                                className="w-8 h-8 rounded-lg" 
                                                onClick={() => {
                                                  removeFile(i);
                                                  if (thumbnailIndex === i) setThumbnailIndex(0);
                                                  else if (thumbnailIndex > i) setThumbnailIndex(prev => prev - 1);
                                                }}
                                              >
                                                <X className="w-4 h-4" />
                                              </Button>
                                            </div>
                                          </div>
                                          
                                          <div className="cursor-grab active:cursor-grabbing p-2">
                                            <div className="space-y-1">
                                              <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                                              <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                                              <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                                            </div>
                                          </div>
                                        </Reorder.Item>
                                      ))}
                                    </Reorder.Group>
                                  </div>
                                )}
                              </div>

                              <div className="pt-8 border-t border-border mt-8">
                                <h3 className="font-medium text-foreground mb-4">360° VR Tour (Optional)</h3>
                                <div className="flex gap-4 mb-4">
                                  {[{ id: "none", label: "No VR Tour" }, { id: "panorama", label: "Upload Panorama" }, { id: "youtube", label: "YouTube 360" }].map((type) => (
                                    <label key={type.id} className={`flex-1 px-4 py-3 rounded-lg border-2 cursor-pointer transition-colors text-center text-sm ${vrType === type.id ? "border-primary bg-primary/5 text-primary font-medium" : "border-border hover:border-primary/50 text-muted-foreground"}`}>
                                      <input type="radio" name="vrType" value={type.id} checked={vrType === type.id} onChange={(e) => setVrType(e.target.value as "none" | "panorama" | "youtube")} className="sr-only" />
                                      {type.label}
                                    </label>
                                  ))}
                                </div>
                                {vrType === "panorama" && (
                                  <div className="mt-4">
                                    <Label>Upload 360° Image</Label>
                                    <div className="mt-2 border-2 border-dashed border-primary/30 bg-primary/5 rounded-xl p-6 text-center cursor-pointer hover:bg-primary/10 transition-colors" onClick={() => document.getElementById("vr-upload")?.click()}>
                                      <Video className="w-8 h-8 text-primary mx-auto mb-2" />
                                      <p className="text-foreground font-medium text-sm">Upload Panoramic Image (JPG/PNG)</p>
                                      <input id="vr-upload" type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) setVrFile(e.target.files[0]); }} />
                                    </div>
                                    {vrFile && <p className="mt-2 text-sm text-primary font-medium">VR File: {vrFile.name}</p>}
                                  </div>
                                )}
                                {vrType === "youtube" && (
                                  <div className="mt-4">
                                    <Label htmlFor="youtubeUrl">YouTube VR Link</Label>
                                    <Input id="youtubeUrl" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." className="mt-1" />
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* STEP 5: PREVIEW */}
                          {currentStep === 5 && (
                            <div className="space-y-6">
                              <h2 className="text-2xl font-bold text-foreground mb-2">Final Review</h2>
                              <p className="text-muted-foreground mb-6">Review your property details before submitting to the platform. This is exactly how buyers will see it.</p>
                              
                              <div className="max-w-md mx-auto relative group">
                                <div className="absolute -inset-1 bg-gradient-to-r from-primary to-primary-hover rounded-3xl blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                                <PropertyCard 
                                  className="pointer-events-none"
                                  property={{
                                    id: "preview-id",
                                    title: watch("title") || "Property Title",
                                    price: Number(watch("price")) || 0,
                                    area: Number(watch("area")) || 0,
                                    location: watch("city") ? `${watch("city")}, ${watch("state") || ""}` : "Location",
                                    city: watch("city"),
                                    state: watch("state"),
                                    address: watch("address"),
                                    category: watch("propertyType") || "Residential",
                                    propertyType: watch("propertyType") || "Residential",
                                    priceType: watch("priceType") || "sale",
                                    bedrooms: Number(watch("bedrooms")) || 0,
                                    bathrooms: Number(watch("bathrooms")) || 0,
                                    thumbnail: "", // Overridden by images array naturally
                                    images: files.length > 0 ? files.map(f => URL.createObjectURL(f)) : [],
                                    description: watch("description") || "",
                                    pincode: watch("pincode") || "",
                                    name: user?.displayName || "",
                                    email: user?.email || "",
                                    phone: watch("phone") || "",
                                    searchKeywords: [],
                                    userId: user?.uid || "",
                                    status: "pending",
                                    createdAt: new Date().toISOString(),
                                    furnishing: watch("furnishing"),
                                  }} 
                                />
                              </div>

                              <div className="pt-6 border-t border-border mt-8">
                                <h3 className="font-medium text-foreground mb-4">Contact Verification</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <Label htmlFor="name">Agent/Owner Name *</Label>
                                    <Input id="name" {...register("name")} placeholder="John Doe" className="mt-1" />
                                    {errors.name && <p className="text-destructive text-sm mt-1">{errors.name.message}</p>}
                                  </div>
                                  <div>
                                    <Label htmlFor="phone">Phone Number *</Label>
                                    <Input id="phone" {...register("phone")} placeholder="+91 98765 43210" className="mt-1" />
                                    {errors.phone && <p className="text-destructive text-sm mt-1">{errors.phone.message}</p>}
                                  </div>
                                </div>
                                <div className="mt-4">
                                  <Label htmlFor="email">Email *</Label>
                                  <Input id="email" type="email" {...register("email")} placeholder="you@example.com" className="mt-1" />
                                  {errors.email && <p className="text-destructive text-sm mt-1">{errors.email.message}</p>}
                                </div>
                              </div>
                            </div>
                          )}

                        </motion.div>
                      </AnimatePresence>

                      {/* Navigation buttons */}
                      <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
                        <div className="flex gap-3">
                          <Button type="button" variant="outline" onClick={() => setCurrentStep((p) => Math.max(1, p - 1))} disabled={currentStep === 1 || isLoading}>
                            Previous
                          </Button>
                          <Button 
                            type="button" 
                            variant="ghost" 
                            className="text-destructive hover:text-destructive hover:bg-destructive/5" 
                            onClick={() => {
                              if (confirm("Are you sure you want to cancel? All unsaved progress will be lost.")) {
                                localStorage.removeItem(DRAFT_KEY);
                                navigate("/listings");
                              }
                            }}
                            disabled={isLoading}
                          >
                            Cancel Listing
                          </Button>
                        </div>
                        {currentStep < 5 ? (
                          <Button type="button" onClick={handleNextStep}>Next Step</Button>
                        ) : (
                          <Button type="submit" disabled={isLoading} className="gap-2">
                            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                            {isLoading ? uploadProgress || "Uploading Media & Saving..." : "Confirm & Submit Listing"}
                          </Button>
                        )}
                      </div>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>
      </>
    </>
  );
}