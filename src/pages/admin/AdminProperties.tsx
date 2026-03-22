import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/firebase";
import { collection, getDocs, doc, updateDoc, deleteDoc, query, orderBy, limit } from "firebase/firestore";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, Trash2, Check, X as XIcon, Star } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminProperties() {
  const [filter, setFilter] = useState("all");
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  const queryClient = useQueryClient();
  const { user, isAdmin, loading: authLoading } = useAuth();
  const { data: properties = [], isLoading } = useQuery({
    queryKey: ["admin", "properties"],
    queryFn: async () => {
      // Use server-side ordering and limit for performance
      const q = query(
        collection(db, "properties"),
        orderBy("createdAt", "desc"),
        limit(100)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as any))
        .filter(p => p.status !== "deleted");
    },
    enabled: !authLoading && !!user && isAdmin,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  const filtered = properties.filter(p => filter === "all" || p.status === filter);

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, "properties", id), { status: newStatus });
      toast.success(`Property marked as ${newStatus}`);
      queryClient.invalidateQueries({ queryKey: ["admin", "properties"] });
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const handleToggleSponsor = async (id: string, currentSponsor: boolean) => {
    try {
      await updateDoc(doc(db, "properties", id), { sponsored: !currentSponsor });
      toast.success(currentSponsor ? "Removed from Sponsors" : "Added to Sponsors");
      queryClient.invalidateQueries({ queryKey: ["admin", "properties"] });
    } catch (err) {
      toast.error("Failed to toggle sponsor status");
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Move this property to trash? It will be hidden from all users.")) {
      try {
        await updateDoc(doc(db, "properties", id), { status: "deleted" });
        toast.success("Property moved to trash");
        queryClient.invalidateQueries({ queryKey: ["admin", "properties"] });
      } catch (err) {
        toast.error("Failed to delete property");
      }
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Properties Management</h1>
          <p className="text-muted-foreground mt-2">Review, approve, edit, or remove listings.</p>
        </div>
        <div className="flex gap-2">
          <Button variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>All</Button>
          <Button variant={filter === "pending" ? "default" : "outline"} onClick={() => setFilter("pending")}>Pending</Button>
          <Button variant={filter === "approved" ? "default" : "outline"} onClick={() => setFilter("approved")}>Approved</Button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-center text-muted-foreground">Fetching properties...</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">No properties found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted text-muted-foreground uppercase">
                <tr>
                  <th className="px-6 py-3">Property</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Price</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((property) => (
                  <tr key={property.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4 font-medium flex items-center gap-3">
                      <div className="w-10 h-10 rounded overflow-hidden bg-muted">
                        {property.thumbnail && <img src={property.thumbnail} alt="" className="w-full h-full object-cover" />}
                      </div>
                      <div className="max-w-[200px] truncate" title={property.title}>{property.title}</div>
                    </td>
                    <td className="px-6 py-4 capitalize">{property.propertyType}</td>
                    <td className="px-6 py-4">₹{property.price?.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <Badge variant={property.status === "approved" ? "default" : property.status === "rejected" ? "destructive" : "secondary"}>
                        {property.status || "pending"}
                      </Badge>
                      {property.sponsored && <Badge variant="outline" className="ml-2 border-primary text-primary">Sponsored</Badge>}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" title="Review Details" onClick={() => setSelectedProperty(property)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        {property.status !== "approved" && (
                          <Button variant="ghost" size="icon" className="text-green-600" title="Approve" onClick={() => handleStatusChange(property.id, "approved")}>
                            <Check className="w-4 h-4" />
                          </Button>
                        )}
                        {property.status !== "rejected" && (
                          <Button variant="ghost" size="icon" className="text-orange-600" title="Reject" onClick={() => handleStatusChange(property.id, "rejected")}>
                            <XIcon className="w-4 h-4" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className={property.sponsored ? "text-primary" : "text-muted-foreground"} title="Toggle Sponsor" onClick={() => handleToggleSponsor(property.id, property.sponsored)}>
                          <Star className={`w-4 h-4 ${property.sponsored ? "fill-primary" : ""}`} />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive" title="Delete" onClick={() => handleDelete(property.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Dialog */}
      <Dialog open={!!selectedProperty} onOpenChange={(open) => !open && setSelectedProperty(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Property Review</DialogTitle>
          </DialogHeader>
          {selectedProperty && (
            <div className="space-y-6 mt-4">
              {/* Images */}
              {selectedProperty.images && selectedProperty.images.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {selectedProperty.images.map((img: string, i: number) => (
                    <img key={i} src={img} alt="" className="h-32 w-48 object-cover rounded-lg flex-shrink-0" />
                  ))}
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground font-medium">Title</p>
                  <p>{selectedProperty.title}</p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">Type & Status</p>
                  <p className="capitalize">{selectedProperty.propertyType} • {selectedProperty.status || "pending"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">Price</p>
                  <p>₹{selectedProperty.price} ({selectedProperty.priceType})</p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">Details</p>
                  <p>{selectedProperty.bedrooms} Beds, {selectedProperty.bathrooms} Baths, {selectedProperty.area} sqft</p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground font-medium">Location</p>
                  <p>{selectedProperty.address}, {selectedProperty.city}, {selectedProperty.state} - {selectedProperty.pincode}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground font-medium">Description</p>
                  <p className="whitespace-pre-wrap">{selectedProperty.description}</p>
                </div>
                <div className="col-span-2 border-t pt-2 mt-2">
                  <p className="text-muted-foreground font-medium">Contact Person</p>
                  <p>{selectedProperty.name} ({selectedProperty.phone}) • {selectedProperty.email}</p>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                 <Button variant="outline" onClick={() => setSelectedProperty(null)}>Close</Button>
                 {selectedProperty.status !== "approved" && (
                   <Button onClick={() => { handleStatusChange(selectedProperty.id, "approved"); setSelectedProperty(null); }}>
                     Approve Listing
                   </Button>
                 )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
