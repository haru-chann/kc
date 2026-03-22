import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Helmet } from "react-helmet-async";
import { toast } from "sonner";
import { Upload, Home, Camera, MapPin, IndianRupee, CheckCircle2, Building2, Video, Loader2 } from "lucide-react";
import { db, storage } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import imageCompression from "browser-image-compression";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PropertyMap } from "@/components/ui/PropertyMap";

const propertyTypes = ["Residential", "Commercial", "Land", "Plots", "Luxury", "Agricultural", "Hostel", "Rental"];
const steps = [
  { id: 1, title: "Property Details", icon: Home },
  { id: 2, title: "Location", icon: MapPin },
  { id: 3, title: "Pricing", icon: IndianRupee },
  { id: 4, title: "Photos & VR", icon: Camera },
];
const DRAFT_KEY = "list_property_draft";

const propertySchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  propertyType: z.string().min(1, "Please select a property type"),
  bedrooms: z.coerce.number().min(0).optional(),
  bathrooms: z.coerce.number().min(0).optional(),
  area: z.coerce.number().min(1, "Area must be at least 1 sq.ft"),
  description: z.string().min(20, "Description must be at least 20 characters"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  pincode: z.string().min(6, "Valid PIN code is required"),
  price: z.coerce.number().min(1, "Price is required"),
  priceType: z.enum(["sale", "rent"]),
  furnishing: z.string().optional(),
  facing: z.string().optional(),
  amenities: z.array(z.string()).optional(),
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
  const [submitted, setSubmitted] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [vrFile, setVrFile] = useState<File | null>(null);
  const [vrType, setVrType] = useState<"none" | "panorama" | "youtube">("none");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [mapLocation, setMapLocation] = useState<{ lat: number; lng: number } | null>(null);

  const loadDraft = () => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      title: "", description: "", propertyType: "",
      bedrooms: 0, bathrooms: 0, area: 0,
      address: "", city: "", state: "", pincode: "",
      price: 0, priceType: "sale" as const,
      furnishing: "unfurnished", facing: "", amenities: [], parking: "none",
      name: user?.displayName || "", email: user?.email || "", phone: "",
    };
  };

  const form = useForm<PropertyFormValues>({ resolver: zodResolver(propertySchema), defaultValues: loadDraft() });
  const { register, handleSubmit, watch, formState: { errors }, reset, trigger } = form;

  useEffect(() => {
    const subscription = watch((value) => { localStorage.setItem(DRAFT_KEY, JSON.stringify(value)); });
    return () => subscription.unsubscribe();
  }, [watch]);

  const onSubmit = async (data: PropertyFormValues) => {
    if (!user) { toast.error("Please login to list a property"); navigate("/auth/login"); return; }
    if (files.length === 0) { toast.error("Please upload at least one image"); return; }

    setIsLoading(true);
    try {
      const uploadPromises = files.map(async (file) => {
        const compressed = await imageCompression(file, { maxSizeMB: 0.8, maxWidthOrHeight: 1920, useWebWorker: true });
        const snap = await uploadBytes(ref(storage, `properties/${Date.now()}_${compressed.name}`), compressed);
        return getDownloadURL(snap.ref);
      });
      const imageUrls = await Promise.all(uploadPromises);

      let thumbnailUrl = imageUrls[0] || "";
      try {
        const tc = await imageCompression(files[0], { maxSizeMB: 0.05, maxWidthOrHeight: 600, useWebWorker: true });
        const ts = await uploadBytes(ref(storage, `properties/thumb_${Date.now()}_${tc.name}`), tc);
        thumbnailUrl = await getDownloadURL(ts.ref);
      } catch {}

      const combinedText = `${data.title} ${data.city} ${data.state} ${data.propertyType}`;
      const searchKeywords = Array.from(new Set(combinedText.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w.length > 2)));

      let vrTour = null;
      if (vrType === "youtube" && youtubeUrl) {
        vrTour = { type: "youtube", url: youtubeUrl };
      } else if (vrType === "panorama" && vrFile) {
        const vrs = await uploadBytes(ref(storage, `vr_tours/${Date.now()}_${vrFile.name}`), vrFile);
        vrTour = { type: "panorama", url: await getDownloadURL(vrs.ref) };
      }

      await addDoc(collection(db, "properties"), {
        ...data, images: imageUrls, thumbnail: thumbnailUrl,
        searchKeywords, location: mapLocation, vrTour,
        userId: user.uid, status: "pending", createdAt: new Date().toISOString(),
      });

      localStorage.removeItem(DRAFT_KEY);
      reset(); setFiles([]); setVrFile(null); setYoutubeUrl(""); setVrType("none"); setSubmitted(true);
    } catch (error: any) {
      toast.error(error.message || "Failed to submit property");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNextStep = async () => {
    const fieldMap: Record<number, string[]> = {
      1: ["title", "propertyType", "bedrooms", "bathrooms", "area", "description"],
      2: ["address", "city", "state", "pincode"],
      3: ["price", "priceType"],
    };
    const isValid = await trigger(fieldMap[currentStep] as any);
    if (isValid) setCurrentStep((prev) => Math.min(4, prev + 1));
  };

  return (
    <>
      <Helmet>
        <title>List Your Property | KC Associates</title>
        <meta name="description" content="List your property with KC Associates and reach thousands of potential buyers." />
      </Helmet>

      <Layout>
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
        <section className="py-12 bg-muted">
          <div className="container">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[
                { icon: Building2, title: "Premium Visibility", desc: "Featured on homepage & search" },
                { icon: Video, title: "VR Tour Support", desc: "360° virtual tours available" },
                { icon: CheckCircle2, title: "Verified Listing", desc: "Trusted by buyers" },
                { icon: Upload, title: "Easy Upload", desc: "Quick 5-minute process" },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-4 p-4 bg-card rounded-xl">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <item.icon className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{item.title}</h3>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Form Section */}
        <section className="py-16 md:py-24">
          <div className="container">
            <div className="max-w-3xl mx-auto">
              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.div key="success" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} className="text-center py-20">
                    <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-8">
                      <CheckCircle2 className="w-12 h-12 text-primary" />
                    </div>
                    <h2 className="text-3xl font-bold text-foreground mb-4">Listing Submitted Successfully!</h2>
                    <p className="text-lg text-muted-foreground mb-2">Our team will reach you out soon</p>
                    <div className="mt-8">
                      <Button onClick={() => { setSubmitted(false); setCurrentStep(1); }}>List Another Property</Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    {/* Step Indicators */}
                    <div className="flex items-center justify-between mb-12">
                      {steps.map((step, index) => (
                        <div key={step.id} className="flex items-center flex-1">
                          <div className={`flex flex-col items-center gap-2 ${currentStep >= step.id ? "text-primary" : "text-muted-foreground"}`}>
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${currentStep >= step.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                              <step.icon className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-medium hidden sm:block whitespace-nowrap">{step.title}</span>
                          </div>
                          {index < steps.length - 1 && (
                            <div className={`flex-1 h-0.5 mx-4 ${currentStep > step.id ? "bg-primary" : "bg-border"}`} />
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Form — each step is independently animated */}
                    <form onSubmit={handleSubmit(onSubmit)} className="glass-card p-8">
                      <AnimatePresence mode="wait">
                        <motion.div key={currentStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>

                          {/* STEP 1 */}
                          {currentStep === 1 && (
                            <div className="space-y-6">
                              <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-semibold text-foreground">Property Details</h2>
                                <span className="text-sm text-green-600 bg-green-50 px-2 py-1 rounded-md">Draft saved</span>
                              </div>
                              <div>
                                <Label htmlFor="title">Property Title *</Label>
                                <Input id="title" {...register("title")} placeholder="e.g., Luxurious 3 BHK Apartment in Bandra" className="mt-1" />
                                {errors.title && <p className="text-destructive text-sm mt-1">{errors.title.message}</p>}
                              </div>
                              <div>
                                <Label htmlFor="propertyType">Property Type *</Label>
                                <select id="propertyType" {...register("propertyType")} className="w-full mt-1 px-4 py-2 bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20">
                                  <option value="">Select type</option>
                                  {propertyTypes.map((t) => (<option key={t} value={t.toLowerCase()}>{t}</option>))}
                                </select>
                                {errors.propertyType && <p className="text-destructive text-sm mt-1">{errors.propertyType.message}</p>}
                              </div>
                              <div className="grid grid-cols-3 gap-4">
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
                              <div className="grid grid-cols-2 gap-4">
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
                                <Label htmlFor="description">Description *</Label>
                                <Textarea id="description" {...register("description")} placeholder="Describe your property in detail..." rows={4} className="mt-1" />
                                {errors.description && <p className="text-destructive text-sm mt-1">{errors.description.message}</p>}
                              </div>
                              <div>
                                <Label>Amenities</Label>
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                  {["Gym", "Pool", "Lift", "Security", "Parking", "Power Backup"].map((amenity) => (
                                    <label key={amenity} className="flex items-center gap-2 cursor-pointer">
                                      <input type="checkbox" value={amenity} {...register("amenities")} className="rounded border-input text-primary focus:ring-primary" />
                                      <span className="text-sm text-foreground">{amenity}</span>
                                    </label>
                                  ))}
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
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label htmlFor="city">City *</Label>
                                  <Input id="city" {...register("city")} placeholder="Mumbai" className="mt-1" />
                                  {errors.city && <p className="text-destructive text-sm mt-1">{errors.city.message}</p>}
                                </div>
                                <div>
                                  <Label htmlFor="state">State *</Label>
                                  <Input id="state" {...register("state")} placeholder="Maharashtra" className="mt-1" />
                                  {errors.state && <p className="text-destructive text-sm mt-1">{errors.state.message}</p>}
                                </div>
                              </div>
                              <div>
                                <Label htmlFor="pincode">PIN Code *</Label>
                                <Input id="pincode" {...register("pincode")} placeholder="400001" className="mt-1 max-w-xs" />
                                {errors.pincode && <p className="text-destructive text-sm mt-1">{errors.pincode.message}</p>}
                              </div>
                              <div className="pt-4 border-t border-border mt-8">
                                <h3 className="font-medium text-foreground mb-4">Pinpoint on Map (Optional)</h3>
                                <div className="h-64 sm:h-[350px] w-full bg-muted rounded-xl overflow-hidden border border-border">
                                  <PropertyMap isInteractive={true} address={watch("city") ? `${watch("address") || ""}, ${watch("city")}, ${watch("state") || ""}` : undefined} onLocationSelect={(lat, lng) => setMapLocation({ lat, lng })} />
                                </div>
                                <p className="text-xs text-muted-foreground mt-2">Click on the map to place a pin accurately.</p>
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
                                    <label key={type} className={`flex-1 px-4 py-3 rounded-lg border-2 cursor-pointer transition-colors text-center ${watch("priceType") === type ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-primary/50"}`}>
                                      <input type="radio" value={type} {...register("priceType")} className="sr-only" />
                                      <span className="font-medium capitalize">{type === "sale" ? "For Sale" : "For Rent"}</span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <Label htmlFor="price">{watch("priceType") === "rent" ? "Monthly Rent (₹) *" : "Price (₹) *"}</Label>
                                <div className="relative mt-1">
                                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                  <Input id="price" type="number" {...register("price")} placeholder={watch("priceType") === "rent" ? "50000" : "10000000"} className="pl-9" />
                                </div>
                                {errors.price && <p className="text-destructive text-sm mt-1">{errors.price.message}</p>}
                              </div>
                            </div>
                          )}

                          {/* STEP 4 */}
                          {currentStep === 4 && (
                            <div className="space-y-6">
                              <h2 className="text-xl font-semibold text-foreground mb-6">Photos & Details</h2>
                              <div>
                                <Label>Property Photos *</Label>
                                <div className="mt-2 border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-primary/50 transition-colors cursor-pointer" onClick={() => document.getElementById("file-upload")?.click()}>
                                  <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                                  <p className="text-foreground font-medium">Click to upload or drag and drop</p>
                                  <p className="text-sm text-muted-foreground mt-1">PNG, JPG up to 50MB each</p>
                                  <input id="file-upload" type="file" multiple accept="image/*" className="hidden" onChange={(e) => { if (e.target.files) setFiles(Array.from(e.target.files)); }} />
                                </div>
                                {files.length > 0 && <p className="mt-2 text-sm text-primary">{files.length} files selected</p>}
                              </div>

                              <div className="pt-4 border-t border-border mt-8">
                                <h3 className="font-medium text-foreground mb-4">360° VR Tour (Optional)</h3>
                                <div className="flex gap-4 mb-4">
                                  {[{ id: "none", label: "No VR Tour" }, { id: "panorama", label: "Upload Panorama" }, { id: "youtube", label: "YouTube 360" }].map((type) => (
                                    <label key={type.id} className={`flex-1 px-4 py-3 rounded-lg border-2 cursor-pointer transition-colors text-center text-sm ${vrType === type.id ? "border-primary bg-primary/5 text-primary font-medium" : "border-border hover:border-primary/50 text-muted-foreground"}`}>
                                      <input type="radio" name="vrType" value={type.id} checked={vrType === type.id} onChange={(e) => setVrType(e.target.value as any)} className="sr-only" />
                                      {type.label}
                                    </label>
                                  ))}
                                </div>
                                {vrType === "panorama" && (
                                  <div className="mt-4">
                                    <Label>Upload 360° Image</Label>
                                    <div className="mt-2 border-2 border-dashed border-primary/30 bg-primary/5 rounded-xl p-6 text-center cursor-pointer" onClick={() => document.getElementById("vr-upload")?.click()}>
                                      <Video className="w-8 h-8 text-primary mx-auto mb-2" />
                                      <p className="text-foreground font-medium text-sm">Upload Panoramic Image (JPG/PNG)</p>
                                      <input id="vr-upload" type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) setVrFile(e.target.files[0]); }} />
                                    </div>
                                    {vrFile && <p className="mt-2 text-sm text-primary">VR File: {vrFile.name}</p>}
                                  </div>
                                )}
                                {vrType === "youtube" && (
                                  <div className="mt-4">
                                    <Label htmlFor="youtubeUrl">YouTube VR Link</Label>
                                    <Input id="youtubeUrl" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." className="mt-1" />
                                  </div>
                                )}
                              </div>

                              <div className="pt-4 border-t border-border mt-8">
                                <h3 className="font-medium text-foreground mb-4">Contact Information</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <Label htmlFor="name">Your Name *</Label>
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

                      {/* Navigation buttons (outside AnimatePresence so they don't animate away) */}
                      <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
                        <Button type="button" variant="outline" onClick={() => setCurrentStep((p) => Math.max(1, p - 1))} disabled={currentStep === 1}>
                          Previous
                        </Button>
                        {currentStep < 4 ? (
                          <Button type="button" onClick={handleNextStep}>Next Step</Button>
                        ) : (
                          <Button type="submit" disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {isLoading ? "Submitting..." : "Submit Listing"}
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
      </Layout>
    </>
  );
}