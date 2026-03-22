import { Button } from "@/components/ui/button";
import { Download, Calendar, Mail, User, Clock } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, getDocs, doc, updateDoc, deleteDoc, query, orderBy, limit } from "firebase/firestore";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminInquiries() {
  const queryClient = useQueryClient();
  const { user, isAdmin, loading: authLoading } = useAuth();
  const { data: inquiries = [], isLoading } = useQuery({
    queryKey: ["admin", "inquiries"],
    queryFn: async () => {
      const q = query(
        collection(db, "inquiries"),
        orderBy("createdAt", "desc"),
        limit(100)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
    },
    enabled: !authLoading && !!user && isAdmin,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, "inquiries", id), { status: newStatus });
      toast.success(`Inquiry marked as ${newStatus}`);
      queryClient.invalidateQueries({ queryKey: ["admin", "inquiries"] });
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Delete this inquiry record?")) {
      try {
        await deleteDoc(doc(db, "inquiries", id));
        toast.success("Deleted");
        queryClient.invalidateQueries({ queryKey: ["admin", "inquiries"] });
      } catch (err) {
        toast.error("Failed to delete");
      }
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Visit Inquiries</h1>
          <p className="text-muted-foreground mt-2">Manage property visit requests from potential buyers.</p>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Fetching inquiries...</p>
          </div>
        ) : inquiries.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">No visit inquiries yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground uppercase text-xs">
                <tr>
                  <th className="px-6 py-4 font-semibold text-foreground/70">Property</th>
                  <th className="px-6 py-4 font-semibold text-foreground/70">User Details</th>
                  <th className="px-6 py-4 font-semibold text-foreground/70">Date</th>
                  <th className="px-6 py-4 font-semibold text-foreground/70">Status</th>
                  <th className="px-6 py-4 font-semibold text-foreground/70 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {inquiries.map((inquiry) => (
                  <tr key={inquiry.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-foreground">{inquiry.propertyTitle}</div>
                      <div className="text-xs text-muted-foreground mt-1">ID: {inquiry.propertyId}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 font-medium text-foreground">
                        <User className="w-3.5 h-3.5 text-primary" /> {inquiry.userName}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        <Mail className="w-3.5 h-3.5" /> {inquiry.userEmail}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="w-3.5 h-3.5 font-bold" />
                        {new Date(inquiry.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={inquiry.status === "contacted" ? "default" : "secondary"} className="capitalize">
                        {inquiry.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {inquiry.status !== "contacted" && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                            onClick={() => handleStatusUpdate(inquiry.id, "contacted")}
                          >
                            Mark Contacted
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(inquiry.id)}
                        >
                          Delete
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
    </div>
  );
}
