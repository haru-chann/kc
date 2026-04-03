import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { Loader2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export default function AdminSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: initialSettings, isLoading } = useQuery({
    queryKey: ["site_settings", "global"],
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
    queryFn: async () => {
      const docRef = doc(db, "site_settings", "global");
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return docSnap.data() as { email: string; phone: string; address: string; emailBoilerplate?: string };
      }
      return { email: "", phone: "", address: "", emailBoilerplate: "" };
    }
  });

  const [settings, setSettings] = useState({
    email: "",
    phone: "",
    address: "",
    emailBoilerplate: ""
  });

  useEffect(() => {
    if (initialSettings) {
      setSettings(initialSettings);
    }
  }, [initialSettings]);

  const saveMutation = useMutation({
    mutationFn: async (newSettings: typeof settings) => {
      await setDoc(doc(db, "site_settings", "global"), newSettings, { merge: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["site_settings", "global"] });
      toast({ title: "Settings saved successfully" });
    },
    onError: () => {
      toast({ title: "Failed to save settings", variant: "destructive" });
    }
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(settings);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSettings(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  if (isLoading) {
    return <div className="p-8 text-muted-foreground flex items-center justify-center min-h-[50vh]"><Loader2 className="w-6 h-6 animate-spin" /></div>;
  }

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Site Settings</h1>
        <p className="text-muted-foreground mt-2">Manage global website configuration.</p>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm p-6">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="email">Contact Email</Label>
            <Input 
              id="email" 
              name="email"
              type="email" 
              value={settings.email}
              onChange={handleChange}
              placeholder="info@kcassociates.in" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="phone">Contact Phone</Label>
            <Input 
              id="phone" 
              name="phone"
              type="tel" 
              value={settings.phone}
              onChange={handleChange}
              placeholder="+91 98765 43210" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="address">Physical Address</Label>
            <Input 
              id="address" 
              name="address"
              type="text" 
              value={settings.address}
              onChange={handleChange}
              placeholder="123 Real Estate Avenue, Mumbai, MH 400001" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="emailBoilerplate">Email Boilerplate / Signature</Label>
            <Textarea 
              id="emailBoilerplate" 
              name="emailBoilerplate"
              value={settings.emailBoilerplate}
              onChange={handleChange}
              rows={5}
              placeholder="This information will be added to the end of every email sent from the contact page." />
          </div>

          <Button type="submit" disabled={saveMutation.isPending} className="w-full sm:w-auto font-bold shadow-lg shadow-primary/20 bg-primary text-white">
            {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {saveMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </div>
    </div>
  );
}
