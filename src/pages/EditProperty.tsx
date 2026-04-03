import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Helmet } from "react-helmet-async";
import { toast } from "sonner";
import { Upload, Home, Camera, MapPin, IndianRupee, CheckCircle2, Video, Loader2, Eye as EyeIcon, X, Megaphone, Info, Plus } from "lucide-react";
import { storage } from "@/lib/firebase";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { PropertyCard } from "@/components/property/PropertyCard";
import { useForm, Path, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { getPropertyById, updateProperty } from "@/lib/services/propertyService";
import { cn } from "@/lib/utils";

const propertyTypes = ["Residential", "Commercial", "Land", "Plots", "Luxury", "Agricultural", "Hostel", "Rental"];
const steps = [
  { id: 1, title: "Details", icon: Home },
  { id: 2, title: "Location", icon: MapPin },
  { id: 3, title: "Pricing", icon: IndianRupee },
  { id: 4, title: "Media", icon: Camera },
  { id: 5, title: "Preview", icon: EyeIcon },
];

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

export default function EditProperty() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [uploadProgress, setUploadProgress] = useState("");
  const [fileProgress, setFileProgress] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [sponsorshipRequested, setSponsorshipRequested] = useState(false);
  
  const [files, setFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [vrFile, setVrFile] = useState<File | null>(null);
  const [existingVrTour, setExistingVrTour] = useState<any>(null);
  const [vrType, setVrType] = useState<"none" | "panorama" | "youtube">("none");
  const [youtubeUrl, setYoutubeUrl] = useState("");

  const form = useForm<PropertyFormValues>({ 
    resolver: zodResolver(propertySchema),
    defaultValues: {
      title: "", description: "", propertyType: "",
      bedrooms: 0, bathrooms: 0, area: 0,
      address: "", city: "", state: "", pincode: "", googleMapsLink: "",
      price: 0, priceType: "sale",
      furnishing: "unfurnished", facing: "", amenities: [], parking: "none",
      name: "", email: "", phone: "",
    }
  });

  const { register, handleSubmit, watch, formState: { errors }, reset, trigger, setValue } = form;

  useEffect(() => {
    if (!id) return;

    const fetchProperty = async () => {
      try {
        const property = await getPropertyById(id);
        if (!property) {
          toast.error("Property not found");
          navigate("/profile");
          return;
        }

        // Security check: Only owner or admin can edit
        if (property.userId !== user?.uid && !isAdmin) {
          toast.error("Access denied");
          navigate("/profile");
          return;
        }

        reset({
          title: property.title,
          description: property.description,
          propertyType: property.propertyType,
          bedrooms: property.bedrooms || 0,
          bathrooms: property.bathrooms || 0,
          area: property.area,
          address: property.address,
          city: property.city,
          state: property.state,
          pincode: property.pincode,
          googleMapsLink: property.googleMapsLink || "",
          price: property.price,
          priceType: property.priceType as "sale" | "rent",
          furnishing: property.furnishing || "unfurnished",
          facing: property.facing || "",
          amenities: (property.amenities || []).map((a: any) => 
            typeof a === 'string' ? { name: a, quantity: 1 } : a
          ).filter((a: any) => a && typeof a === 'object' && a.name),
          parking: property.parking || "none",
          name: property.name,
          email: property.email,
          phone: property.phone,
        });

        setExistingImages(property.images || []);
        setSponsorshipRequested(property.sponsorshipRequested || false);
        if (property.vrTour) {
          setVrType(property.vrTour.type);
          if (property.vrTour.type === "youtube") setYoutubeUrl(property.vrTour.url);
          setExistingVrTour(property.vrTour);
        }

        setIsFetching(false);
      } catch (error) {
        console.error("Error fetching property:", error);
        toast.error("Failed to load property data");
        navigate("/profile");
      }
    };

    if (user) {
      fetchProperty();
    }
  }, [id, user, reset, navigate, isAdmin]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files as FileList)]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingImage = (index: number) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: PropertyFormValues) => {
    if (!user || !id) return;
    if (files.length === 0 && existingImages.length === 0) {
      toast.error("Please have at least one image or video");
      return;
    }

    setIsLoading(true);
    setFileProgress(new Array(files.length).fill(0));
    setUploadProgress(files.length > 0 ? `Uploading 0 of ${files.length} media files...` : "Updating database...");

    try {
      // 1. Upload NEW media if any
      const uploadSingleFile = (file: File, index: number): Promise<string> => {
        return new Promise((resolve, reject) => {
          const storageRef = ref(storage, `properties/${user.uid}/${Date.now()}_${index}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '')}`);
          const uploadTask = uploadBytesResumable(storageRef, file);

          uploadTask.on('state_changed',
            (snapshot) => {
              const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
              setFileProgress(prev => { const next = [...prev]; next[index] = pct; return next; });
              setUploadProgress(`Uploading ${index + 1} of ${files.length} media files... (${pct}%)`);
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

      const newMediaUrls = await Promise.all(files.map((file, i) => uploadSingleFile(file, i)));
      const finalMediaUrls = [...existingImages, ...newMediaUrls];
      const thumbnailUrl = finalMediaUrls[0] || "";

      // 2. VR Tour Handling
      let vrTour = existingVrTour;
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
      } else if (vrType === "none") {
        vrTour = null;
      }

      setUploadProgress("Saving changes...");

      // 3. Update Firestore
      const combinedText = `${data.title} ${data.city} ${data.state} ${data.propertyType}`;
      const searchKeywords = Array.from(new Set(combinedText.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w.length > 2)));

      await updateProperty(id, {
        ...data,
        images: finalMediaUrls,
        thumbnail: thumbnailUrl,
        searchKeywords,
        vrTour,
        sponsorshipRequested,
        status: "pending", // Re-verify after edit
      });

      setSubmitted(true);
      toast.success("Listing updated successfully! It is now under re-review.");
    } catch (error: any) {
      console.error("Update error:", error);
      toast.error(error.message || "Failed to update property");
    } finally {
      setIsLoading(false);
      setUploadProgress("");
    }
  };

  const handleNextStep = async () => {
    const fieldMap: Record<number, string[]> = {
      1: ["title", "propertyType", "bedrooms", "bathrooms", "area", "description"],
      2: ["address", "city", "state", "pincode", "googleMapsLink"],
      3: ["price", "priceType"],
      4: [], 
    };
    
    if (currentStep === 4 && files.length === 0 && existingImages.length === 0) {
      toast.error("Please have at least one photo or video.");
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

  if (isFetching) {
    return (
      <div className="pt-32 text-center min-h-screen">
        <Loader2 className="w-10 h-10 animate-spin mx-auto mb-4 text-primary" />
        <p className="text-muted-foreground font-bold">Loading listing data...</p>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Edit Property | KC Associates</title>
      </Helmet>

      <>
        {/* Banner */}
        <section className="relative bg-gradient-to-br from-primary via-primary to-primary-hover pt-32 pb-16">
          <div className="container relative z-10">
            <div className="max-w-2xl mx-auto text-center">
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-primary-foreground mb-4">Edit Your Listing</h1>
              <p className="text-lg text-primary-foreground/80 font-medium">Keep your property details accurate and up to date.</p>
            </div>
          </div>
        </section>

        {/* Form Section */}
        <section className="py-16 md:py-24 bg-muted/30">
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.div key="success" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} className="text-center py-20 bg-card rounded-[2.5rem] border border-border shadow-xl">
                    <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-8">
                      <CheckCircle2 className="w-12 h-12 text-primary" />
                    </div>
                    <h2 className="text-3xl font-black text-foreground mb-4">Update Successful!</h2>
                    <p className="text-lg text-muted-foreground mb-8">Your changes are submitted and awaiting re-verification.</p>
                    <div className="flex gap-4 justify-center">
                      <Button onClick={() => navigate("/profile")} className="rounded-2xl px-10 h-12 font-black">Go to My Profile</Button>
                      <Button variant="outline" onClick={() => navigate(`/listing/${id}`)} className="rounded-2xl px-10 h-12 font-black">View Listing</Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    {/* Step Indicators */}
                    <div className="flex items-center justify-between mb-12 overflow-x-auto pb-4 hide-scrollbar">
                      {steps.map((step, index) => (
                        <div key={step.id} className="flex items-center flex-shrink-0 mx-2 sm:flex-1 sm:mx-0">
                          <div className={`flex flex-col items-center gap-2 ${currentStep >= step.id ? "text-primary" : "text-muted-foreground"}`}>
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 ${currentStep >= step.id ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-110" : "bg-card text-muted-foreground border border-border"}`}>
                              <step.icon className="w-5 h-5" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest">{step.title}</span>
                          </div>
                          {index < steps.length - 1 && (
                            <div className={`hidden sm:block flex-1 h-0.5 mx-4 ${currentStep > step.id ? "bg-primary" : "bg-border"}`} />
                          )}
                        </div>
                      ))}
                    </div>

                    <form onSubmit={(e) => { e.preventDefault(); if (currentStep === 5) handleSubmit(onSubmit)(e); }} className="bg-card rounded-[2.5rem] border border-border shadow-2xl p-6 sm:p-10">
                      <AnimatePresence mode="wait">
                        <motion.div key={currentStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>

                          {/* STEP 1 */}
                          {currentStep === 1 && (
                            <div className="space-y-6">
                              <h2 className="text-2xl font-black text-foreground mb-6">Property Details</h2>
                              <div>
                                <Label htmlFor="title" className="font-black text-xs uppercase tracking-widest text-muted-foreground">Property Title *</Label>
                                <Input id="title" {...register("title")} className="mt-2 h-12 rounded-xl focus:ring-primary/20" />
                                {errors.title && <p className="text-destructive text-xs font-bold mt-1">{errors.title.message}</p>}
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                  <Label htmlFor="propertyType" className="font-black text-xs uppercase tracking-widest text-muted-foreground">Type *</Label>
                                  <select id="propertyType" {...register("propertyType")} className="w-full mt-2 h-12 px-4 bg-background border border-input rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 font-medium">
                                    <option value="">Select type</option>
                                    {propertyTypes.map((t) => (<option key={t} value={t.toLowerCase()}>{t}</option>))}
                                  </select>
                                </div>
                                <div className="grid grid-cols-3 gap-3">
                                  <div>
                                    <Label className="font-black text-[10px] uppercase tracking-tighter text-muted-foreground">Beds</Label>
                                    <Input type="number" {...register("bedrooms")} className="mt-2 h-12 rounded-xl" />
                                  </div>
                                  <div>
                                    <Label className="font-black text-[10px] uppercase tracking-tighter text-muted-foreground">Baths</Label>
                                    <Input type="number" {...register("bathrooms")} className="mt-2 h-12 rounded-xl" />
                                  </div>
                                  <div>
                                    <Label className="font-black text-[10px] uppercase tracking-tighter text-muted-foreground">Area(Sqft)</Label>
                                    <Input type="number" {...register("area")} className="mt-2 h-12 rounded-xl" />
                                  </div>
                                </div>
                              </div>
                              <div>
                                <Label htmlFor="description" className="font-black text-xs uppercase tracking-widest text-muted-foreground">Description *</Label>
                                <Textarea id="description" {...register("description")} rows={5} className="mt-2 rounded-2xl resize-none" />
                                {errors.description && <p className="text-destructive text-xs font-bold mt-1">{errors.description.message}</p>}
                              </div>

                              <div className="pt-4">
                                <Label className="text-lg font-bold flex items-center gap-2 mb-4">
                                  <CheckCircle2 className="w-5 h-5 text-primary" />
                                  Amenities
                                </Label>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                                  {( () => {
                                    const defaultList = ["Gym", "Pool", "Lift", "Security", "Parking", "Power Backup", "Club House", "Garden"];
                                    const currentAmenities = watch("amenities") || [];
                                    const customAmenitiesInState = currentAmenities.filter(a => a && a.name && !defaultList.includes(a.name));
                                    const combinedList = [...defaultList, ...customAmenitiesInState.map(a => a.name)];

                                    return combinedList.map((amenityName) => {
                                      const index = currentAmenities.findIndex(a => a && a.name === amenityName);
                                      const isChecked = index !== -1;

                                      return (
                                        <div key={amenityName} className={cn(
                                          "flex flex-col gap-3 p-4 rounded-xl border-2 transition-all",
                                          isChecked ? "border-primary bg-primary/5" : "border-border hover:border-black/5"
                                        )}>
                                          <label className="flex items-center gap-3 cursor-pointer">
                                            <input 
                                              type="checkbox" 
                                              checked={isChecked}
                                              onChange={(e) => {
                                                const newAmenities = [...currentAmenities];
                                                if (e.target.checked) {
                                                  newAmenities.push({ name: amenityName, quantity: 1 });
                                                } else {
                                                  const idxToRemove = newAmenities.findIndex(a => a && a.name === amenityName);
                                                  if (idxToRemove !== -1) newAmenities.splice(idxToRemove, 1);
                                                }
                                                setValue("amenities", newAmenities);
                                              }}
                                              className="w-5 h-5 rounded border-input text-primary focus:ring-primary" 
                                            />
                                            <span className="font-bold text-foreground">{amenityName}</span>
                                          </label>
                                          
                                          {isChecked && (
                                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex items-center gap-3 pl-8">
                                              <Label className="text-[10px] font-black uppercase tracking-tighter text-primary">Quantity:</Label>
                                              <Input 
                                                type="number" 
                                                value={currentAmenities[index]?.quantity || 1}
                                                onChange={(e) => {
                                                  const newAmenities = [...currentAmenities];
                                                  const idxToUpdate = newAmenities.findIndex(a => a && a.name === amenityName);
                                                  if (idxToUpdate !== -1) {
                                                    newAmenities[idxToUpdate].quantity = parseInt(e.target.value) || 0;
                                                    setValue("amenities", newAmenities);
                                                  }
                                                }}
                                                className="h-8 w-16 bg-white dark:bg-black/20 font-bold border-primary/20 rounded-lg text-center"
                                                min={1}
                                              />
                                            </motion.div>
                                          )}
                                        </div>
                                      );
                                    });
                                  })()}
                                </div>

                                <div className="mt-8">
                                  <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                                    <Plus className="w-3 h-3" /> Add any other amenity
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
                                            if (!current.some(a => a && a.name.toLowerCase() === input.value.toLowerCase())) {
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
                                          if (!current.some(a => a && a.name.toLowerCase() === input.value.toLowerCase())) {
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

                          {/* STEP 2: LOCATION */}
                          {currentStep === 2 && (
                            <div className="space-y-6">
                              <h2 className="text-2xl font-black text-foreground mb-6">Location</h2>
                              <div>
                                <Label htmlFor="address" className="font-black text-xs uppercase tracking-widest text-muted-foreground">Address *</Label>
                                <Textarea id="address" {...register("address")} rows={2} className="mt-2 rounded-xl" />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <Input {...register("city")} placeholder="City" className="h-12 rounded-xl" />
                                <Input {...register("state")} placeholder="State" className="h-12 rounded-xl" />
                              </div>
                              <Input {...register("pincode")} placeholder="PIN Code" className="h-12 rounded-xl max-w-xs" />
                            </div>
                          )}

                          {/* STEP 3: PRICING */}
                          {currentStep === 3 && (
                            <div className="space-y-6">
                               <h2 className="text-2xl font-black text-foreground mb-6">Pricing</h2>
                               <div className="flex gap-4">
                                 {["sale", "rent"].map((type) => (
                                   <label key={type} className={`flex-1 p-6 rounded-3xl border-2 cursor-pointer transition-all text-center ${watch("priceType") === type ? "border-primary bg-primary/5 shadow-inner" : "border-border hover:border-primary/30"}`}>
                                     <input type="radio" value={type} {...register("priceType")} className="sr-only" />
                                     <span className="font-black text-lg uppercase tracking-wider">{type}</span>
                                   </label>
                                 ))}
                               </div>
                               <div className="relative">
                                 <IndianRupee className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-primary" />
                                 <Input type="number" {...register("price")} className="pl-14 h-20 text-3xl font-black rounded-3xl border-2" />
                               </div>
                            </div>
                          )}

                          {/* STEP 4: MEDIA */}
                          {currentStep === 4 && (
                            <div className="space-y-8">
                               <h2 className="text-2xl font-black text-foreground">Media Assets</h2>
                               
                               {/* Existing Media */}
                               {existingImages.length > 0 && (
                                 <div className="space-y-4">
                                   <h4 className="font-black text-xs uppercase tracking-widest text-muted-foreground">Existing Photos</h4>
                                   <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                     {existingImages.map((img, i) => (
                                       <div key={i} className="relative aspect-square rounded-2xl overflow-hidden group shadow-md border border-border">
                                         <img src={img} className="w-full h-full object-cover" />
                                         <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                           <Button type="button" variant="destructive" size="icon" className="rounded-full w-10 h-10" onClick={() => removeExistingImage(i)}>
                                             <X className="w-5 h-5" />
                                           </Button>
                                         </div>
                                         {i === 0 && <span className="absolute top-2 left-2 bg-primary text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase">Main</span>}
                                       </div>
                                     ))}
                                   </div>
                                 </div>
                               )}

                               {/* New Media Upload */}
                               <div className="space-y-4">
                                  <h4 className="font-black text-xs uppercase tracking-widest text-muted-foreground">Add New Media</h4>
                                  <div className="border-2 border-dashed border-border rounded-3xl p-10 text-center hover:border-primary/50 transition-all cursor-pointer bg-muted/20" onClick={() => document.getElementById("file-upload")?.click()}>
                                    <Upload className="w-12 h-12 text-primary mx-auto mb-4" />
                                    <p className="font-black text-lg">Upload Photos or Videos</p>
                                    <p className="text-sm text-muted-foreground font-medium">MP4 and high-res images supported</p>
                                    <input id="file-upload" type="file" multiple accept="image/*,video/*" className="hidden" onChange={handleFileChange} />
                                  </div>
                               </div>

                               {files.length > 0 && (
                                 <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
                                   {files.map((file, i) => (
                                     <div key={i} className="relative aspect-square rounded-2xl overflow-hidden border-2 border-primary/20 shadow-lg">
                                       <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" />
                                       <div className="absolute top-2 right-2">
                                         <Button type="button" variant="destructive" size="icon" className="w-8 h-8 rounded-full" onClick={() => removeFile(i)}>
                                           <X className="w-4 h-4" />
                                         </Button>
                                       </div>
                                     </div>
                                   ))}
                                 </div>
                               )}
                            </div>
                          )}

                          {/* STEP 5: PREVIEW */}
                          {currentStep === 5 && (
                            <div className="space-y-8">
                               <h2 className="text-2xl font-black text-foreground">Final Review</h2>
                               <div className="max-w-md mx-auto">
                                 <PropertyCard 
                                    className="pointer-events-none"
                                    property={{
                                      id: "preview",
                                      title: watch("title"),
                                      price: Number(watch("price")),
                                      area: Number(watch("area")),
                                      location: `${watch("city")}, ${watch("state")}`,
                                      city: watch("city"),
                                      state: watch("state"),
                                      address: watch("address"),
                                      propertyType: watch("propertyType"),
                                      priceType: watch("priceType"),
                                      bedrooms: Number(watch("bedrooms")),
                                      bathrooms: Number(watch("bathrooms")),
                                      thumbnail: existingImages[0] || (files[0] ? URL.createObjectURL(files[0]) : ""),
                                      images: [...existingImages, ...files.map(f => URL.createObjectURL(f))],
                                      description: watch("description"),
                                      userId: user?.uid || "",
                                      status: "pending",
                                      createdAt: new Date().toISOString(),
                                      name: watch("name"),
                                      email: watch("email"),
                                      phone: watch("phone"),
                                      searchKeywords: [],
                                      pincode: watch("pincode")
                                    }}
                                 />
                               </div>
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-8 border-t border-border">
                                  <Input {...register("name")} placeholder="Contact Name" className="h-12 rounded-xl" />
                                  <Input {...register("phone")} placeholder="Phone Number" className="h-12 rounded-xl" />
                               </div>
                            </div>
                          )}

                        </motion.div>
                      </AnimatePresence>

                      {/* Navigation */}
                      <div className="flex items-center justify-between mt-12 pt-8 border-t border-border">
                        <Button type="button" variant="ghost" className="font-black uppercase tracking-widest text-xs h-12 px-6" onClick={() => setCurrentStep(p => Math.max(1, p - 1))} disabled={currentStep === 1 || isLoading}>
                          Back
                        </Button>
                        
                        <div className="flex gap-3">
                           <Button type="button" variant="outline" className="h-12 rounded-xl font-black text-xs uppercase" onClick={() => navigate("/profile")}>Cancel</Button>
                           {currentStep < 5 ? (
                             <Button type="button" className="h-12 rounded-xl px-10 font-black" onClick={handleNextStep}>Next</Button>
                           ) : (
                             <Button type="submit" className="h-12 rounded-xl px-10 font-black" disabled={isLoading}>
                               {isLoading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                               Save Changes
                             </Button>
                           )}
                        </div>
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
