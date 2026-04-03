import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { db } from "@/lib/firebase";
import { collection, getDocs, doc, query, where, orderBy } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { MessageSquare, Plus, Edit, Trash2, Send, Settings2, Info, Loader2 } from "lucide-react";
import { 
  createNotification, 
  saveTemplate, 
  deleteTemplate 
} from "@/lib/services/notificationService";

export default function AdminNotifications() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("templates");
  const [isSaving, setIsSaving] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);

  // Send Message State
  const [targetUserId, setTargetUserId] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [customBody, setCustomBody] = useState("");

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, "users"));
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
    },
    enabled: activeTab === "send"
  });

  const { data: templates = [], isLoading: loadingTemplates } = useQuery({
    queryKey: ["admin", "notification_templates_all"],
    queryFn: async () => {
      const snapshot = await getDocs(query(collection(db, "notification_templates"), orderBy("createdAt", "desc")));
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
    }
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate.name || !editingTemplate.subject || !editingTemplate.body) {
      toast.error("Please fill all fields");
      return;
    }

    try {
      setIsSaving(true);
      await saveTemplate(editingTemplate.id, editingTemplate);
      toast.success(editingTemplate.id ? "Template updated" : "Template created");
      setEditingTemplate(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "notification_templates_all"] });
    } catch (err) {
      toast.error("Failed to save template");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this template?")) return;
    try {
      await deleteTemplate(id);
      toast.success("Template deleted");
      queryClient.invalidateQueries({ queryKey: ["admin", "notification_templates_all"] });
    } catch (err) {
      toast.error("Failed to delete template");
    }
  };

  const handleSendCustom = async () => {
    if (!targetUserId || !customSubject.trim() || !customBody.trim()) {
      toast.error("Please fill all fields");
      return;
    }

    try {
      setIsSending(true);
      await createNotification(targetUserId, customSubject, customBody, "custom");
      toast.success("Message sent successfully");
      setCustomSubject("");
      setCustomBody("");
      setTargetUserId("");
    } catch (err) {
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const groupedTemplates = templates.reduce((acc: any, t: any) => {
    if (!acc[t.type]) acc[t.type] = [];
    acc[t.type].push(t);
    return acc;
  }, { approved: [], rejected: [], visit: [] });

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notification Hub</h1>
          <p className="text-muted-foreground mt-2">Manage message templates and communicate with users.</p>
        </div>
        <Button onClick={() => setEditingTemplate({ type: "approved", name: "", subject: "", body: "" })} className="gap-2 font-bold rounded-xl h-11 px-6 shadow-lg shadow-primary/20">
          <Plus className="w-5 h-5" />
          Create Template
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="templates" className="gap-2">
            <Settings2 className="w-4 h-4" />
            Manage Templates
          </TabsTrigger>
          <TabsTrigger value="send" className="gap-2">
            <Send className="w-4 h-4" />
            Direct Message
          </TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-8">
          {["approved", "rejected", "visit"].map((type) => (
            <div key={type} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center",
                  type === "approved" ? "bg-green-100 text-green-700" : 
                  type === "rejected" ? "bg-rose-100 text-rose-700" : 
                  "bg-amber-100 text-amber-700"
                )}>
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-black capitalize">{type} Notifications</h2>
                  <p className="text-xs text-muted-foreground">Admins can choose from these when {type === "visit" ? "enquiry arrives" : type + "ing a listing"}.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {groupedTemplates[type].length === 0 ? (
                  <div className="col-span-full p-8 border-2 border-dashed border-border rounded-2xl flex flex-col items-center justify-center text-center opacity-50">
                    <p className="text-sm font-medium">No {type} templates yet.</p>
                    <Button variant="link" onClick={() => setEditingTemplate({ type, name: "", subject: "", body: "" })}>Create your first one</Button>
                  </div>
                ) : (
                  groupedTemplates[type].map((t: any) => (
                    <Card key={t.id} className="group hover:border-primary/30 transition-all shadow-sm">
                      <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-sm font-black truncate">{t.name}</CardTitle>
                        <CardDescription className="text-[10px] truncate">{t.subject}</CardDescription>
                      </CardHeader>
                      <CardFooter className="p-4 pt-2 flex justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => setEditingTemplate(t)}>
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10" onClick={() => handleDelete(t.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </CardFooter>
                    </Card>
                  ))
                )}
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="send">
          {/* Custom send UI unchanged except for minor polish */}
          <Card className="shadow-sm border-border max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                Compose Direct Notification
              </CardTitle>
              <CardDescription>Send a message directly to a user's notification inbox.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-2">
                <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Select User</Label>
                <select 
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                >
                  <option value="">Choose a recipient...</option>
                  {users.map((u: any) => (
                    <option key={u.id} value={u.id}>{u.name || u.email} ({u.email})</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-2">
                <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Subject</Label>
                <Input 
                  value={customSubject} 
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="Subject of the notification"
                  className="h-11"
                />
              </div>

              <div className="grid gap-2">
                <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Message Body</Label>
                <Textarea 
                  value={customBody} 
                  onChange={(e) => setCustomBody(e.target.value)}
                  rows={6}
                  placeholder="Type your message here..."
                  className="resize-none"
                />
              </div>

              <Button onClick={handleSendCustom} disabled={isSending || !targetUserId} className="w-full gap-2 font-black rounded-xl h-12 shadow-lg shadow-primary/20">
                {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Send Notification
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!editingTemplate} onOpenChange={(open) => !open && setEditingTemplate(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingTemplate?.id ? "Edit Template" : "New Template"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider">Template Name</Label>
                <Input 
                  value={editingTemplate?.name || ""} 
                  onChange={(e) => setEditingTemplate({...editingTemplate, name: e.target.value})}
                  placeholder="e.g., Incomplete Profile rejection"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider">Type</Label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  value={editingTemplate?.type || "approved"}
                  onChange={(e) => setEditingTemplate({...editingTemplate, type: e.target.value})}
                >
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="visit">Visit Request</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider">Subject Line</Label>
              <Input 
                value={editingTemplate?.subject || ""} 
                onChange={(e) => setEditingTemplate({...editingTemplate, subject: e.target.value})}
                placeholder="Subject..."
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider">Body Content</Label>
              <Textarea 
                value={editingTemplate?.body || ""} 
                onChange={(e) => setEditingTemplate({...editingTemplate, body: e.target.value})}
                rows={6}
                placeholder="Message body..."
              />
              <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Info className="w-3 h-3" />
                Placeholders: {editingTemplate?.type === "rejected" ? "{title}, {reason}" : editingTemplate?.type === "visit" ? "{title}, {name}, {email}" : "{title}"}
              </p>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setEditingTemplate(null)}>Cancel</Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                Save Template
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Re-using common components if needed, or keeping local
import { CardFooter } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Save } from "lucide-react";
