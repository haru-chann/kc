import { Button } from "@/components/ui/button";
import { Download, Mail } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy, limit } from "firebase/firestore";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminContacts() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ["admin", "contacts"],
    queryFn: async () => {
      const q = query(
        collection(db, "messages"),
        orderBy("createdAt", "desc"),
        limit(200)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
    },
    enabled: !authLoading && !!user && isAdmin,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  const exportToCSV = () => {
    if (contacts.length === 0) {
      toast.error("No contacts to export");
      return;
    }
    
    // Headers
    const headers = ["Name", "Email", "Phone", "Subject", "Message", "Date"];
    const csvContent = [
      headers.join(","),
      ...contacts.map(c => 
        [
          `"${c.name || ''}"`, 
          `"${c.email || ''}"`, 
          `"${c.phone || ''}"`, 
          `"${c.subject || ''}"`, 
          `"${(c.message || '').replace(/"/g, '""')}"`, 
          `"${new Date(c.createdAt).toLocaleString()}"`
        ].join(",")
      )
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `kc-leads-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV Downloaded");
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Leads & Contacts</h1>
          <p className="text-muted-foreground mt-2">Manage customer inquiries and requests.</p>
        </div>
        <Button className="flex items-center gap-2" onClick={exportToCSV}>
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-center text-muted-foreground">Fetching contacts...</div>
        ) : contacts.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">No contacts found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted text-muted-foreground uppercase">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">User info</th>
                  <th className="px-6 py-3">Subject</th>
                  <th className="px-6 py-3">Message</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => (
                  <tr key={contact.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      {new Date(contact.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-foreground">{contact.name}</div>
                      <div className="text-muted-foreground text-xs flex items-center gap-1 mt-1">
                        <Mail className="w-3 h-3" /> {contact.email}
                      </div>
                      <div className="text-muted-foreground text-xs mt-0.5">
                        {contact.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4 capitalize font-medium">{contact.subject}</td>
                    <td className="px-6 py-4 max-w-sm">
                      <p className="line-clamp-2 text-muted-foreground" title={contact.message}>
                        {contact.message}
                      </p>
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
