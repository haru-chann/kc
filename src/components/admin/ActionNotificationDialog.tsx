import { useState, useEffect } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  fetchTemplatesByType, 
  createNotification 
} from "@/lib/services/notificationService";
import { 
  CheckCircle2, 
  XCircle, 
  MessageSquare, 
  Loader2, 
  ChevronRight, 
  Type 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ActionNotificationDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  type: "approved" | "rejected";
  property: any;
  onConfirm: (finalStatus: string, reason?: string) => Promise<void>;
}

export function ActionNotificationDialog({ 
  isOpen, 
  onOpenChange, 
  type, 
  property, 
  onConfirm 
}: ActionNotificationDialogProps) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetchTemplatesByType(type).then(data => {
        setTemplates(data);
        setLoading(false);
        // If there's a default or standard one, we could auto-select it
      });
    } else {
      setSubject("");
      setBody("");
      setSelectedTemplateId(null);
    }
  }, [isOpen, type]);

  const handleSelectTemplate = (template: any) => {
    setSelectedTemplateId(template.id);
    
    // Replace placeholders
    const placeholders: any = {
      "{title}": property.title,
      "{reason}": type === "rejected" ? "" : undefined, // Reason might be filled later or handled manually
    };

    let processedSubject = template.subject;
    let processedBody = template.body;

    Object.entries(placeholders).forEach(([key, val]) => {
      if (val !== undefined) {
        processedSubject = processedSubject.replace(new RegExp(key, "g"), val);
        processedBody = processedBody.replace(new RegExp(key, "g"), val);
      }
    });

    setSubject(processedSubject);
    setBody(processedBody);
  };

  const handleConfirm = async () => {
    if (!subject.trim() || !body.trim()) {
      toast.error("Please provide a message");
      return;
    }

    try {
      setIsProcessing(true);
      
      // 1. Update property status (this calls the parent's function which handles Firestore/Storage)
      // For rejection, we use the message body or a specific "reason" if extracted
      await onConfirm(type, body); 

      // 2. Already handled by onConfirm in my current AdminProperties logic? 
      // Wait, I should make onConfirm ONLY handle property status and cleanup, 
      // and let THIS dialog handle the notification creation for maximum control.
      
      await createNotification(property.userId, subject, body, type);
      
      toast.success(`Property ${type} successfully`);
      onOpenChange(false);
    } catch (err) {
      toast.error(`Failed to ${type} property`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isProcessing && onOpenChange(open)}>
      <DialogContent className="max-w-2xl overflow-hidden p-0 rounded-3xl border-border shadow-2xl">
        <div className="flex h-[550px]">
          {/* Templates Sidebar */}
          <div className="w-1/3 border-r border-border bg-muted/30 flex flex-col">
            <div className="p-4 border-b border-border">
              <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-2">
                {type === "approved" ? <CheckCircle2 className="w-3 h-3 text-green-600" /> : <XCircle className="w-3 h-3 text-rose-600" />}
                {type} Templates
              </h3>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-1">
                {loading ? (
                  <div className="p-4 flex justify-center"><Loader2 className="w-5 h-5 animate-spin opacity-20" /></div>
                ) : templates.length === 0 ? (
                  <div className="p-4 text-center text-[10px] text-muted-foreground italic">No templates found. Typing manual...</div>
                ) : (
                  templates.map(t => (
                    <button
                      key={t.id}
                      onClick={() => handleSelectTemplate(t)}
                      className={cn(
                        "w-full text-left p-3 rounded-xl transition-all group relative overflow-hidden",
                        selectedTemplateId === t.id ? "bg-primary text-primary-foreground shadow-md" : "hover:bg-muted"
                      )}
                    >
                      <p className="text-xs font-black truncate">{t.name}</p>
                      <ChevronRight className={cn(
                        "absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 transition-transform",
                        selectedTemplateId === t.id ? "translate-x-0 opacity-100" : "translate-x-2 opacity-0"
                      )} />
                    </button>
                  ))
                )}
                <button
                  onClick={() => { setSelectedTemplateId("custom"); setSubject(""); setBody(""); }}
                  className={cn(
                    "w-full text-left p-3 rounded-xl transition-all group mt-4 border border-dashed",
                    selectedTemplateId === "custom" ? "border-primary bg-primary/5 text-primary" : "border-border hover:bg-muted"
                  )}
                >
                  <p className="text-xs font-black flex items-center gap-2">
                    <Type className="w-3.5 h-3.5" />
                    Custom Message
                  </p>
                </button>
              </div>
            </ScrollArea>
          </div>

          {/* Editor Area */}
          <div className="flex-1 flex flex-col bg-card">
            <DialogHeader className="p-6 pb-2">
              <DialogTitle className="text-xl font-bold">
                {type === "approved" ? "Approve Listing" : "Reject Listing"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {type === "approved" 
                  ? "Confirming will make the property live for all users." 
                  : "Rejecting will clean up media storage and notify the owner."}
              </DialogDescription>
            </DialogHeader>

            <div className="p-6 flex-1 space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Subject Line</Label>
                <Input 
                  value={subject} 
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject of notification..."
                  className="rounded-xl h-11 border-border bg-muted/20"
                />
              </div>
              <div className="space-y-2 flex-1 flex flex-col">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Message Body</Label>
                <Textarea 
                  value={body} 
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Type the message to the user..."
                  className="flex-1 resize-none rounded-xl border-border bg-muted/20 p-4 text-sm"
                />
              </div>
            </div>

            <DialogFooter className="p-6 pt-0 border-t border-border mt-auto flex gap-3">
              <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isProcessing} className="flex-1 rounded-xl h-12">Cancel</Button>
              <Button 
                onClick={handleConfirm} 
                disabled={isProcessing} 
                className={cn(
                  "flex-[2] rounded-xl h-12 font-black gap-2 transition-all shadow-lg",
                  type === "approved" ? "bg-green-600 hover:bg-green-700 shadow-green-600/20" : "bg-rose-600 hover:bg-rose-700 shadow-rose-600/20"
                )}
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : type === "approved" ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                Confirm {type}
              </Button>
            </DialogFooter>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
