import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { Loader2 } from "lucide-react";

export default function AdminSettings() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    email: "",
    phone: "",
    address: ""
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, "site_settings", "global");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setSettings(docSnap.data() as any);
        }
      } catch (error) {
        toast({ title: "Failed to load settings", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, [toast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, "site_settings", "global"), settings, { merge: true });
      toast({ title: "Settings saved successfully" });
    } catch (error) {
      toast({ title: "Failed to save settings", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSettings(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  if (loading) {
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

          <Button type="submit" disabled={saving} className="w-full sm:w-auto">
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </div>
    </div>
  );
}
