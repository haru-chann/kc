import { useState, useEffect } from "react";
import { Inbox, X, Trash2, Info, Clock, CheckCircle2, AlertCircle, Calendar, MessageSquare, Check } from "lucide-react";
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  fetchNotifications, 
  markAsRead, 
  markAllAsRead,
  deleteNotification, 
  cleanupExpiredNotifications 
} from "@/lib/services/notificationService";
import { Notification } from "@/types";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

interface NotificationInboxProps {
  showSolid?: boolean;
}

export function NotificationInbox({ showSolid }: NotificationInboxProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["notifications", user?.uid],
    queryFn: () => fetchNotifications(user!.uid),
    enabled: !!user,
    staleTime: 1000 * 60, // 1 minute
  });

  useEffect(() => {
    if (user && isOpen) {
      cleanupExpiredNotifications(user.uid).then(() => {
        queryClient.invalidateQueries({ queryKey: ["notifications", user.uid] });
      });
    }
  }, [user, isOpen, queryClient]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAsRead = async (id: string, currentlyRead: boolean) => {
    if (currentlyRead) return;
    try {
      await markAsRead(id);
      queryClient.invalidateQueries({ queryKey: ["notifications", user?.uid] });
    } catch (error) {
      console.error("Error marking as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead(user!.uid);
      queryClient.invalidateQueries({ queryKey: ["notifications", user?.uid] });
      toast.success("All messages marked as read");
    } catch (error) {
      toast.error("Failed to mark all as read");
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "approved": return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case "rejected": return <AlertCircle className="w-4 h-4 text-rose-500" />;
      case "visit": return <Calendar className="w-4 h-4 text-primary" />;
      default: return <MessageSquare className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteNotification(id);
      queryClient.invalidateQueries({ queryKey: ["notifications", user?.uid] });
      toast.success("Notification deleted");
    } catch (error) {
      toast.error("Failed to delete notification");
    }
  };

  if (!user) return null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className={cn(
            "relative w-11 h-11 rounded-full transition-all duration-300 flex items-center justify-center",
            !showSolid && "text-primary-foreground hover:bg-primary-foreground/10",
            isOpen && "bg-muted"
          )}
          aria-label="Open notifications"
        >
          <Inbox className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-background animate-pulse" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[calc(100vw-32px)] sm:w-[380px] p-0 rounded-3xl shadow-2xl border-border bg-card overflow-hidden" align="end" sideOffset={8}>
        <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Inbox className="w-4 h-4 text-primary" />
            <h3 className="font-black text-xs uppercase tracking-widest">Inbox</h3>
            {unreadCount > 0 && (
              <Badge variant="destructive" className="ml-2 rounded-full h-5 px-2 text-[10px] font-black">
                {unreadCount} New
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={handleMarkAllAsRead} className="h-8 text-[10px] font-black uppercase tracking-wider text-primary hover:text-primary/80 hover:bg-primary/5">
                <Check className="w-3 h-3 mr-1" />
                Mark all read
              </Button>
            )}
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => setIsOpen(false)}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <ScrollArea className="h-[400px]">
          {isLoading ? (
            <div className="p-10 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Finding messages...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                <Inbox className="w-8 h-8 text-muted-foreground/30" />
              </div>
              <div>
                <p className="font-black text-sm text-foreground">All Clear!</p>
                <p className="text-xs text-muted-foreground mt-1 font-medium">No new notifications at the moment.</p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.map((n) => (
                <div 
                  key={n.id}
                  onClick={() => handleMarkAsRead(n.id, n.read)}
                  className={cn(
                    "p-4 hover:bg-muted/50 transition-all cursor-pointer group relative flex gap-4",
                    !n.read && "bg-primary/[0.02]"
                  )}
                >
                  <div className={cn(
                    "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border border-border shadow-sm transition-transform group-hover:scale-110",
                    !n.read ? "bg-primary/5" : "bg-muted/50"
                  )}>
                    {getIcon(n.type)}
                  </div>
                  <div className="flex justify-between items-start gap-3 flex-1 min-w-0">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {!n.read && <div className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />}
                        <h4 className={cn(
                          "text-sm truncate",
                          !n.read ? "font-black text-foreground" : "font-semibold text-muted-foreground"
                        )}>
                          {n.subject}
                        </h4>
                      </div>
                      <p className={cn(
                        "text-xs leading-relaxed line-clamp-2",
                        !n.read ? "text-foreground/80 font-medium" : "text-muted-foreground"
                      )}>
                        {n.body}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                    
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="opacity-0 group-hover:opacity-100 h-8 w-8 rounded-full text-muted-foreground hover:text-destructive transition-all"
                      onClick={(e) => handleDelete(e, n.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="p-4 bg-muted/50 border-t border-border">
          <div className="flex gap-3 p-3 bg-white/50 border border-border rounded-2xl shadow-sm">
            <Info className="w-4 h-4 text-primary shrink-0" />
            <p className="text-[10px] leading-relaxed text-muted-foreground font-medium italic">
              Messages are automatically deleted 10 days after they are first opened. 
              Keep your inbox clean!
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
