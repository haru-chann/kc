import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { db, storage } from "@/lib/firebase";
import { collection, getDocs, doc, updateDoc, deleteDoc, query, orderBy, limit } from "firebase/firestore";
import { ref, deleteObject } from "firebase/storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, Trash2, Check, X as XIcon, Star, AlertCircle, ChevronDown, ChevronUp, User, Mail, Phone, Filter, Layers } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { ActionNotificationDialog } from "@/components/admin/ActionNotificationDialog";
import { logActivity } from "@/lib/services/activityService";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { useSearchParams } from "react-router-dom";

// Helper Component for Property Table Rows
const PropertyRow = ({ 
  property, 
  expandedRows, 
  toggleRow, 
  handleToggleSponsor, 
  setActionDialog, 
  setDeleteDialog, 
  setSelectedProperty,
  user
}: any) => {
  const isExpanded = expandedRows.has(property.id);
  
  return (
    <>
      <tr 
        className={cn(
          "border-b border-border hover:bg-muted/30 transition-all group cursor-pointer relative",
          property.sponsored ? "bg-gradient-to-r from-amber-50/80 via-amber-100/40 to-transparent border-amber-200/60" : "hover:bg-muted/50",
          isExpanded ? "bg-muted/20" : ""
        )}
        onClick={() => toggleRow(property.id)}
      >
        {property.sponsored && (
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-400" />
        )}
        <td className="px-6 py-5 font-medium flex items-center gap-4">
          <div className={cn(
            "w-14 h-14 rounded-2xl overflow-hidden bg-muted border border-border shadow-sm group-hover:shadow-md transition-all shrink-0",
            property.sponsored ? "ring-2 ring-amber-400/50 ring-offset-2" : ""
          )}>
            {property.thumbnail && <img src={property.thumbnail} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />}
          </div>
          <div>
            <div className="font-black text-foreground max-w-[200px] truncate">{property.title}</div>
            <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold mt-1 flex items-center gap-2">
              {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              Details
            </div>
          </div>
        </td>
        <td className="px-6 py-5 capitalize font-bold text-muted-foreground">{property.propertyType}</td>
        <td className="px-6 py-5 font-black text-primary whitespace-nowrap">₹{property.price?.toLocaleString()}</td>
        <td className="px-6 py-5">
          <div className="flex flex-col gap-1.5 items-start">
            <Badge variant={property.status === "approved" ? "default" : property.status === "rejected" ? "destructive" : "secondary"} className={cn(
              "shadow-none capitalize rounded-lg px-2 text-[10px] font-black",
              property.sponsored ? "bg-amber-500 text-white border-none" : ""
            )}>
              {property.sponsored ? "Promoted" : (property.status || "pending")}
            </Badge>
            {!property.sponsored && property.sponsorshipRequested && (
              <Badge variant="outline" className="border-amber-200 text-amber-600 bg-amber-50/50 font-black text-[9px] uppercase tracking-tighter">
                Promo Requested
              </Badge>
            )}
          </div>
        </td>
        <td className="px-6 py-5 text-right" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-end gap-1.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="w-9 h-9 rounded-xl hover:bg-primary/10 hover:text-primary" onClick={() => setSelectedProperty(property)}>
                  <Eye className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent><p className="font-bold text-[10px]">Full Review</p></TooltipContent>
            </Tooltip>

            {property.status !== "approved" && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="w-9 h-9 rounded-xl text-green-600 hover:text-green-700 hover:bg-green-50" onClick={() => setActionDialog({ open: true, type: "approved", property })}>
                    <Check className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent><p className="font-bold text-[10px]">Approve listing</p></TooltipContent>
              </Tooltip>
            )}

            {property.status !== "rejected" && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="w-9 h-9 rounded-xl text-rose-600 hover:text-rose-700 hover:bg-rose-50" onClick={() => setActionDialog({ open: true, type: "rejected", property })}>
                    <XIcon className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent><p className="font-bold text-[10px]">Reject listing</p></TooltipContent>
              </Tooltip>
            )}

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className={cn(
                  "w-9 h-9 rounded-xl transition-all",
                  property.sponsored ? "text-amber-500 bg-amber-50 hover:bg-amber-100" : "text-muted-foreground hover:bg-muted"
                )} onClick={() => handleToggleSponsor(property.id, !!property.sponsored)}>
                  <Star className={cn("w-4 h-4", property.sponsored ? "fill-amber-500" : "")} />
                </Button>
              </TooltipTrigger>
              <TooltipContent><p className="font-bold text-[10px]">{property.sponsored ? "Remove Status" : "Make Featured"}</p></TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="w-9 h-9 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/5" onClick={() => setDeleteDialog({ open: true, property })}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent><p className="font-bold text-[10px]">Permanent Delete</p></TooltipContent>
            </Tooltip>
          </div>
        </td>
      </tr>
      {isExpanded && (
        <tr className="bg-muted/10">
          <td colSpan={5} className="px-6 py-6 border-b border-border/50">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="space-y-4">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Property Stats</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold"><span className="opacity-50 text-foreground">Area</span><span>{property.area} sqft</span></div>
                  <div className="flex justify-between text-xs font-bold"><span className="opacity-50 text-foreground">Furnished</span><span>{property.furnishingStatus || 'Unfurnished'}</span></div>
                  <div className="flex justify-between text-xs font-bold"><span className="opacity-50 text-foreground">Created</span><span>{formatDistanceToNow(new Date(property.createdAt), { addSuffix: true })}</span></div>
                </div>
              </div>
              <div className="space-y-4 col-span-2 bg-white/50 p-6 rounded-3xl border border-border shadow-sm">
                <div className="flex items-center gap-4 mb-2">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <User className="w-5 h-5" />
                  </div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Lister Information</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-tighter"><User className="w-3 h-3" /> Name</p>
                    <p className="font-black text-sm">{property.name || "N/A"}</p>
                  </div>
                  <div className="space-y-1 overflow-hidden">
                    <p className="text-[10px] font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-tighter"><Mail className="w-3 h-3" /> Email</p>
                    <p className="font-black text-sm truncate">{property.email || "N/A"}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-tighter"><Phone className="w-3 h-3" /> Phone</p>
                    <p className="font-black text-sm">{property.phone || "N/A"}</p>
                  </div>
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default function AdminProperties() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = searchParams.get("filter") || "all";
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  const [actionDialog, setActionDialog] = useState<{ open: boolean; type: "approved" | "rejected"; property: any }>({
    open: false,
    type: "approved",
    property: null
  });
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; property: any }>({ open: false, property: null });
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const queryClient = useQueryClient();
  const { user, isAdmin, loading: authLoading, firebaseReady } = useAuth();
  
  const { data: properties = [], isLoading, error } = useQuery({
    queryKey: ["admin", "properties"],
    queryFn: async () => {
      try {
        const q = query(
          collection(db, "properties"),
          orderBy("createdAt", "desc"),
          limit(100)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() } as any))
          .filter(p => p.status !== "deleted");
      } catch (err: any) {
        console.error("Firestore Query Error:", err);
        throw err;
      }
    },
    enabled: firebaseReady && !authLoading && !!user && isAdmin,
    retry: 2,
    staleTime: 5 * 60 * 1000,
  });

  const filtered = properties.filter(p => {
    switch (filter) {
      case "pending": return p.status === "pending";
      case "approved": return p.status === "approved";
      case "rejected": return p.status === "rejected";
      case "sponsorship": return p.sponsorshipRequested === true;
      case "pending-sponsorship": return p.status === "pending" && p.sponsorshipRequested === true;
      case "approved-sponsorship": return p.sponsored === true;
      case "rejected-sponsorship": return p.status === "rejected" && p.sponsorshipRequested === true;
      default: return true;
    }
  });

  const toggleRow = (id: string) => {
    const newSet = new Set(expandedRows);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setExpandedRows(newSet);
  };

  const handleConfirmAction = async (newStatus: string, messageBody?: string) => {
    const property = actionDialog.property;
    if (!property) return;

    try {
      if (newStatus === "rejected") {
        toast.loading("Rejecting and cleaning up media...");
        if (property.images && property.images.length > 1) {
          const imagesToDelete = property.images.slice(1);
          await Promise.all(imagesToDelete.map((url: string) => {
            if (url.includes("firebasestorage.googleapis.com")) {
              return deleteObject(ref(storage, url)).catch(() => {});
            }
            return Promise.resolve();
          }));
        }
        if (property.vrTour?.type === "panorama" && property.vrTour.url) {
          if (property.vrTour.url.includes("firebasestorage.googleapis.com")) {
            await deleteObject(ref(storage, property.vrTour.url)).catch(() => {});
          }
        }
      }

      await updateDoc(doc(db, "properties", property.id), { 
        status: newStatus,
        rejectionReason: newStatus === "rejected" ? (messageBody || "Does not meet guidelines") : null,
        updatedAt: new Date().toISOString()
      });

      toast.dismiss();
      await logActivity(
        `${newStatus === "approved" ? "Approve" : "Reject"} Property`, 
        `${newStatus === "approved" ? "Approved" : "Rejected"} "${property.title}" listing.`,
        { uid: user!.uid, name: user?.displayName || "", email: user?.email || "" }
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "properties"] });
    } catch (err) {
      toast.dismiss();
      toast.error(`Failed to ${newStatus} property`);
      throw err;
    }
  };

  const handleToggleSponsor = async (id: string, currentSponsor: boolean) => {
    try {
      await updateDoc(doc(db, "properties", id), { sponsored: !currentSponsor });
      toast.success(currentSponsor ? "Removed from Sponsors" : "Added to Sponsors");
      await logActivity(
        currentSponsor ? "Remove Promotion" : "Award Promotion",
        `${currentSponsor ? "Removed" : "Added"} golden/sponsored tag for "${id}".`,
        { uid: user!.uid, name: user?.displayName || "", email: user?.email || "" }
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "properties"] });
    } catch (err) {
      toast.error("Failed to toggle sponsor status");
    }
  };

  const confirmDelete = async () => {
    const property = deleteDialog.property;
    if (!property) return;
    
    try {
      toast.loading("Deleting property and media...");
      if (property.images) {
        await Promise.all(property.images.map((url: string) => {
          if (url.includes("firebasestorage.googleapis.com")) {
            return deleteObject(ref(storage, url)).catch(() => {});
          }
          return Promise.resolve();
        }));
      }
      if (property.vrTour?.type === "panorama" && property.vrTour.url) {
        await deleteObject(ref(storage, property.vrTour.url)).catch(() => {});
      }
      await deleteDoc(doc(db, "properties", property.id));
      
      await logActivity(
        "Delete Property",
        `Permanently deleted "${property.title}" and all associated media.`,
        { uid: user!.uid, name: user?.displayName || "", email: user?.email || "" }
      );

      toast.dismiss();
      toast.success("Deleted permanently");
      setDeleteDialog({ open: false, property: null });
      queryClient.invalidateQueries({ queryKey: ["admin", "properties"] });
    } catch (err) {
      toast.dismiss();
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-foreground">Platform Properties</h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium italic">Manage marketplace listings status.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group flex-1 md:flex-none">
            <Select value={filter} onValueChange={(val) => {
              const newParams = new URLSearchParams(searchParams);
              if (val === "all") newParams.delete("filter");
              else newParams.set("filter", val);
              setSearchParams(newParams);
            }}>
              <SelectTrigger className="w-full md:w-[240px] h-11 rounded-2xl border-border bg-white shadow-sm font-black text-[10px] uppercase tracking-widest px-4 focus:ring-primary/20">
                <div className="flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-primary" />
                  <SelectValue placeholder="Filter Properties" />
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-border shadow-2xl p-1 bg-white/95 backdrop-blur-xl">
                <div className="p-2 mb-1 border-b border-border/50"><p className="text-[9px] font-black uppercase tracking-tighter text-muted-foreground">Status Filters</p></div>
                <SelectItem value="all" className="rounded-xl font-bold text-xs py-2.5">All Properties</SelectItem>
                <SelectItem value="pending" className="rounded-xl font-bold text-xs py-2.5">Pending Review</SelectItem>
                <SelectItem value="approved" className="rounded-xl font-bold text-xs py-2.5">Approved Only</SelectItem>
                <SelectItem value="rejected" className="rounded-xl font-bold text-xs py-2.5">Rejected Only</SelectItem>
                
                <div className="p-2 mt-2 mb-1 border-b border-border/50"><p className="text-[9px] font-black uppercase tracking-tighter text-amber-600">Promotion Filters</p></div>
                <SelectItem value="sponsorship" className="rounded-xl font-bold text-xs py-2.5 text-amber-700">Promotion Requests</SelectItem>
                <SelectItem value="approved-sponsorship" className="rounded-xl font-bold text-xs py-2.5 text-amber-700">Active Sponsored</SelectItem>
                <SelectItem value="pending-sponsorship" className="rounded-xl font-bold text-xs py-2.5 text-amber-700">Pending Promo</SelectItem>
                <SelectItem value="rejected-sponsorship" className="rounded-xl font-bold text-xs py-2.5 text-amber-700">Rejected Promo</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Badge variant="outline" className="h-11 px-4 rounded-2xl border-border bg-muted/30 text-[10px] uppercase font-black tracking-widest gap-2">
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">{filtered.length} Total</span>
            <span className="xs:hidden font-black">{filtered.length}</span>
          </Badge>
        </div>
      </div>

      <div className="bg-card rounded-[2rem] border border-border/50 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-0 divide-y divide-border/50">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-6 flex items-center gap-4 animate-pulse">
                <div className="w-14 h-14 rounded-2xl bg-muted shrink-0" />
                <div className="space-y-2 flex-grow">
                  <div className="h-4 bg-muted rounded w-1/3" />
                  <div className="h-3 bg-muted rounded w-1/4" />
                </div>
                <div className="hidden sm:block w-24 h-8 rounded-xl bg-muted" />
                <div className="flex gap-1 ml-auto">
                    {[1, 2, 3].map(j => <div key={j} className="w-9 h-9 rounded-xl bg-muted" />)}
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-16 text-center flex flex-col items-center gap-4">
             <AlertCircle className="w-12 h-12 text-destructive opacity-20" />
             <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Platform Sync Interrupted</p>
             <Button variant="outline" size="sm" className="rounded-xl h-11 px-6 font-black text-[10px] uppercase tracking-widest" onClick={() => queryClient.invalidateQueries({ queryKey: ["admin", "properties"] })}>Retry Fetch</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-20 text-center space-y-4">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto opacity-20"><Info className="w-8 h-8" /></div>
            <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest font-black">No matching inventory records.</p>
          </div>
        ) : (
          <div className="w-full">
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/30 text-muted-foreground uppercase">
                  <tr>
                    <th className="px-6 py-5 text-[10px] font-black tracking-widest">Inventory Item</th>
                    <th className="px-6 py-5 text-[10px] font-black tracking-widest">Type</th>
                    <th className="px-6 py-5 text-[10px] font-black tracking-widest">valuation</th>
                    <th className="px-6 py-5 text-[10px] font-black tracking-widest">Status</th>
                    <th className="px-6 py-5 text-[10px] font-black tracking-widest text-right">Gateway</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  <TooltipProvider>
                    {filtered.map((property) => (
                      <PropertyRow 
                        key={property.id} 
                        property={property} 
                        expandedRows={expandedRows}
                        toggleRow={toggleRow}
                        handleToggleSponsor={handleToggleSponsor}
                        setActionDialog={setActionDialog}
                        setDeleteDialog={setDeleteDialog}
                        setSelectedProperty={setSelectedProperty}
                        user={user}
                      />
                    ))}
                  </TooltipProvider>
                </tbody>
              </table>
            </div>

            {/* Mobile/Tablet Card View */}
            <div className="lg:hidden divide-y divide-border/50">
              {filtered.map((property) => (
                <div key={property.id} className="p-5 sm:p-6 hover:bg-muted/10 transition-colors">
                  <div className="flex gap-5 mb-5">
                    <div className="relative w-24 h-24 rounded-3xl overflow-hidden bg-muted border border-border shrink-0 shadow-sm">
                      {property.thumbnail && <img src={property.thumbnail} alt="" className="w-full h-full object-cover" />}
                      {property.sponsored && <div className="absolute top-1 left-1 w-2 h-2 rounded-full bg-amber-400 shadow-lg shadow-amber-400/50" />}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <Badge variant={property.status === "approved" ? "default" : property.status === "rejected" ? "destructive" : "secondary"} className="capitalize text-[8px] font-black tracking-tighter px-2">
                          {property.status || "pending"}
                        </Badge>
                        <span className="text-sm font-black text-primary">₹{property.price?.toLocaleString()}</span>
                      </div>
                      <h3 className="font-black text-base text-foreground truncate mb-0.5">{property.title}</h3>
                      <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest leading-none">{property.propertyType}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between gap-3 border-t border-border/30 pt-5">
                    <Button variant="outline" size="sm" className="h-10 px-5 rounded-2xl border-primary/20 text-primary font-black text-[9px] uppercase tracking-widest bg-primary/5 hover:bg-primary/10" onClick={() => setSelectedProperty(property)}>
                      Review Record
                    </Button>
                    <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className={cn("w-10 h-10 rounded-2xl", property.sponsored ? "bg-amber-50 text-amber-500" : "text-muted-foreground")} onClick={() => handleToggleSponsor(property.id, !!property.sponsored)}>
                          <Star className={cn("w-4 h-4", property.sponsored && "fill-current")} />
                        </Button>
                        <Button variant="ghost" size="icon" className="w-10 h-10 rounded-2xl text-green-600 hover:bg-green-50" onClick={() => setActionDialog({ open: true, type: "approved", property })}>
                          <Check className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="w-10 h-10 rounded-2xl text-rose-600 hover:bg-rose-50" onClick={() => setActionDialog({ open: true, type: "rejected", property })}>
                          <XIcon className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="w-10 h-10 rounded-2xl text-muted-foreground hover:bg-destructive/5 hover:text-destructive" onClick={() => setDeleteDialog({ open: true, property })}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Review Dialog */}
      <Dialog open={!!selectedProperty} onOpenChange={(open) => !open && setSelectedProperty(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[2.5rem] border-white/20 bg-white/95 backdrop-blur-xl shadow-2xl p-0 overflow-hidden border">
          <DialogHeader className="p-8 border-b border-border bg-muted/30">
            <DialogTitle className="text-2xl font-black tracking-tight text-foreground">Inventory Audit</DialogTitle>
            <DialogDescription className="text-xs font-medium italic text-muted-foreground">Standardized listing verification protocol.</DialogDescription>
          </DialogHeader>
          {selectedProperty && (
            <div className="p-8 space-y-8">
              {selectedProperty.images && selectedProperty.images.length > 0 && (
                <div className="space-y-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Visual Assets ({selectedProperty.images.length})</p>
                  <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar -mx-8 px-8">
                    {selectedProperty.images.map((img: string, i: number) => (
                      <div key={i} className="relative h-40 w-60 rounded-[1.5rem] overflow-hidden border border-border shadow-sm shrink-0 group">
                        <img src={img} alt="" className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-700" />
                        <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md text-white text-[9px] px-3 py-1 rounded-full font-black">IMAGE {i+1}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8 text-sm">
                <div className="space-y-1.5"><p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Heading</p><p className="font-black text-foreground text-base tracking-tight">{selectedProperty.title}</p></div>
                <div className="space-y-1.5"><p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Classification</p><Badge variant="outline" className="rounded-xl capitalize font-black text-[10px] px-3 h-7 bg-muted/30">{selectedProperty.status || "pending"}</Badge></div>
                <div className="space-y-1.5"><p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Valuation</p><p className="font-black text-primary text-lg">₹{selectedProperty.price?.toLocaleString()} <span className="text-[10px] text-muted-foreground uppercase">{selectedProperty.priceType}</span></p></div>
                <div className="space-y-1.5"><p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Configuration</p><p className="font-bold text-foreground">{selectedProperty.bedrooms} BHK • {selectedProperty.bathrooms} Baths • {selectedProperty.area} SQFT</p></div>
                <div className="col-span-1 sm:col-span-2 space-y-1.5 border-t border-border pt-6"><p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Coordinates</p><p className="font-bold text-foreground/80 leading-relaxed">{selectedProperty.address}, {selectedProperty.city}, {selectedProperty.state}</p></div>
                <div className="col-span-1 sm:col-span-2 space-y-3 bg-muted/40 p-6 rounded-3xl border border-border/50">
                   <p className="text-[10px] font-black uppercase tracking-widest text-primary/80">Entity Verification</p>
                   <div className="flex flex-col sm:flex-row sm:items-center gap-x-8 gap-y-3 text-xs font-black">
                     <span className="flex items-center gap-2.5 bg-white px-4 py-2 rounded-xl shadow-sm border border-border/50"><User className="w-3.5 h-3.5 text-primary" /> {selectedProperty.name}</span>
                     <span className="flex items-center gap-2.5 bg-white px-4 py-2 rounded-xl shadow-sm border border-border/50"><Phone className="w-3.5 h-3.5 text-primary" /> {selectedProperty.phone}</span>
                     <span className="flex items-center gap-2.5 bg-white px-4 py-2 rounded-xl shadow-sm border border-border/50 truncate"><Mail className="w-3.5 h-3.5 text-primary" /> {selectedProperty.email}</span>
                   </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 border-t border-border pt-8 pb-4">
                  <Button variant="ghost" onClick={() => setSelectedProperty(null)} className="rounded-2xl h-12 px-6 font-bold text-xs">Exit Review</Button>
                  {selectedProperty.status !== "approved" && (
                    <Button className="rounded-2xl h-12 px-8 font-black text-xs bg-green-600 hover:bg-green-700 shadow-xl shadow-green-600/20 uppercase tracking-widest" onClick={() => { setActionDialog({ open: true, type: "approved", property: selectedProperty }); setSelectedProperty(null); }}>Approve</Button>
                  )}
                  {selectedProperty.status !== "rejected" && (
                    <Button variant="destructive" className="rounded-2xl h-12 px-8 font-black text-xs shadow-xl shadow-destructive/20 uppercase tracking-widest" onClick={() => { setActionDialog({ open: true, type: "rejected", property: selectedProperty }); setSelectedProperty(null); }}>Reject</Button>
                  )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ActionNotificationDialog 
        isOpen={actionDialog.open}
        onOpenChange={(open) => setActionDialog({ ...actionDialog, open })}
        type={actionDialog.type}
        property={actionDialog.property}
        onConfirm={handleConfirmAction}
      />

      <Dialog open={deleteDialog.open} onOpenChange={(open) => !open && setDeleteDialog({ open: false, property: null })}>
        <DialogContent className="max-w-md rounded-[2.5rem] p-0 overflow-hidden border-white/40 bg-white/20 backdrop-blur-3xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)]">
          <div className="p-10 text-center relative">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
            <div className="w-20 h-20 bg-rose-500/10 backdrop-blur-md rounded-[2.5rem] border border-rose-500/20 flex items-center justify-center mb-8 mx-auto shadow-inner group transition-transform hover:scale-110 duration-500">
              <Trash2 className="w-8 h-8 text-rose-500" />
            </div>
            <h3 className="text-2xl font-black text-foreground mb-3 tracking-tight">Crystal Clear?</h3>
            <p className="text-muted-foreground text-sm font-medium leading-relaxed px-4">
              You are about to permanently delete <strong className="text-foreground">{deleteDialog.property?.title}</strong>. This action is terminal and cannot be undone.
            </p>
          </div>
          <DialogFooter className="p-8 pt-0 flex gap-3 sm:flex-row flex-col">
            <Button 
                variant="ghost" 
                onClick={() => setDeleteDialog({ open: false, property: null })} 
                className="flex-1 rounded-2xl h-14 font-black text-[10px] uppercase tracking-widest border border-white/20 bg-white/5 hover:bg-white/10"
            >
              Keep Asset
            </Button>
            <Button 
                variant="destructive" 
                onClick={confirmDelete} 
                className="flex-[1.5] rounded-2xl h-14 font-black shadow-2xl shadow-rose-500/40 bg-rose-600 hover:bg-rose-700 text-[10px] uppercase tracking-widest"
            >
              Delete Forever
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
