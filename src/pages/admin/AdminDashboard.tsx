import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, Users, Clock, Eye, AlertCircle, RefreshCw, ChevronRight, Activity } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, query, where, getCountFromServer, getDocs, updateDoc, doc } from "firebase/firestore";
import { toast } from "sonner";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { fetchRecentActivity } from "@/lib/services/activityService";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

export default function AdminDashboard() {
  const { user, isAdmin, loading: authLoading, firebaseReady } = useAuth();
  const navigate = useNavigate();

  const {
    data: statsData = { total: 0, pending: 0, inquiries: 0, leads: 0 },
    isLoading: loadingStats,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin", "dashboardStats", user?.uid],
    enabled: firebaseReady && !authLoading && !!user && isAdmin,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const [allProps, pendingProps, inquiries, leads] = await Promise.all([
        getCountFromServer(query(collection(db, "properties"))),
        getCountFromServer(query(collection(db, "properties"), where("status", "==", "pending"))),
        getCountFromServer(query(collection(db, "inquiries"))),
        getCountFromServer(query(collection(db, "messages"))),
      ]);

      return {
        total: allProps.data().count,
        pending: pendingProps.data().count,
        inquiries: inquiries.data().count,
        leads: leads.data().count,
      };
    },
  });

  const [isReindexing, setIsReindexing] = useState(false);

  const handleReindex = async () => {
    if (!confirm("This will re-index all properties for Smart Search. Proceed?")) return;
    
    setIsReindexing(true);
    const toastId = toast.loading("Re-indexing properties for Smart Search...");
    
    try {
      const snapshot = await getDocs(collection(db, "properties"));
      let count = 0;
      
      for (const d of snapshot.docs) {
        const data = d.data();
        const combinedText = `${data.title || ""} ${data.city || ""} ${data.state || ""} ${data.address || ""} ${data.propertyType || ""}`;
        const words = combinedText.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w.length >= 1);
        
        const searchKeywords = Array.from(new Set(
          words.flatMap(word => {
            const prefixes = [];
            for (let i = 1; i <= word.length; i++) {
              prefixes.push(word.substring(0, i));
            }
            return prefixes;
          })
        )).slice(0, 100);

        await updateDoc(doc(db, "properties", d.id), { searchKeywords });
        count++;
      }
      
      toast.success(`Successfully re-indexed ${count} properties!`, { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error("Re-indexing failed.", { id: toastId });
    } finally {
      setIsReindexing(false);
    }
  };

  const { data: recentActivity = [], isLoading: loadingActivity } = useQuery({
    queryKey: ["admin", "recentActivity"],
    queryFn: fetchRecentActivity,
    enabled: firebaseReady && !!user && isAdmin,
    refetchInterval: 10000, // Refresh every 10s for real-time feel
  });

  if (authLoading || loadingStats) {
    return (
      <div className="p-6 md:p-8 space-y-6 animate-pulse">
        <div className="h-10 w-52 bg-muted rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-muted rounded-[2rem]" />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
        <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center animate-pulse">
          <AlertCircle className="w-10 h-10 text-destructive" />
        </div>
        <div className="max-w-md space-y-2">
          <h2 className="text-2xl font-black text-foreground">Dashboard Sync Error</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">Failed to fetch real-time analytics. Please check your connection.</p>
        </div>
        <Button variant="outline" size="lg" className="rounded-2xl px-8" onClick={() => refetch()}>
          <RefreshCw className="w-4 h-4 mr-2" /> Retry Sync
        </Button>
      </div>
    );
  }

  const stats = [
    { title: "Total Properties", value: statsData.total, icon: Building, color: "bg-blue-500/10", iconColor: "text-blue-600", path: "/admin/properties?filter=all" },
    { title: "Pending Approvals", value: statsData.pending, icon: Clock, color: "bg-amber-500/10", iconColor: "text-amber-600", path: "/admin/properties?filter=pending" },
    { title: "Visit Requests", value: statsData.inquiries, icon: Users, color: "bg-purple-500/10", iconColor: "text-purple-600", path: "/admin/inquiries" },
    { title: "Total Leads", value: statsData.leads, icon: Eye, color: "bg-emerald-500/10", iconColor: "text-emerald-600", path: "/admin/inquiries" },
  ];

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-8 md:space-y-10 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium italic">Overview of your platform's health.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 sm:flex-none rounded-2xl h-11 px-5 border-dashed border-primary/30 hover:bg-primary/5" 
            onClick={handleReindex}
            disabled={isReindexing}
          >
            <RefreshCw className={cn("w-3.5 h-3.5 mr-2 text-primary", isReindexing && "animate-spin")} />
            {isReindexing ? "Re-indexing..." : "Repair Search"}
          </Button>
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground bg-muted/50 px-4 h-11 rounded-2xl border border-border/50">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
            <span className="hidden xs:inline">Live Status</span>
            <span className="xs:hidden">Live</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <button 
            key={index} 
            onClick={() => navigate(stat.path)}
            className="group relative text-left overflow-hidden bg-white rounded-[2rem] border border-border/50 p-6 transition-all hover:shadow-2xl hover:shadow-primary/5 hover:-translate-y-1"
          >
            <div className={`absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 rounded-full ${stat.color} opacity-20 blur-2xl group-hover:scale-150 transition-transform duration-500`} />
            
            <div className="flex items-center gap-4 mb-4">
              <div className={`p-3 rounded-2xl ${stat.color} ${stat.iconColor} transition-transform group-hover:scale-110`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none">{stat.title}</h3>
            </div>
            
            <div className="flex items-end justify-between">
              <span className="text-4xl font-black text-foreground">{stat.value}</span>
              <div className="p-2 rounded-full bg-muted/50 opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 items-start">
        <div className="space-y-6">
          <Card className="rounded-[2.5rem] border border-border shadow-sm overflow-hidden">
            <CardHeader className="p-8 border-b border-border bg-muted/20">
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-3">
                  <Activity className="w-5 h-5 text-primary" />
                  Detailed Recent Activity
                </CardTitle>
                <Badge variant="outline" className="rounded-full px-3 py-1 font-bold text-[10px] uppercase tracking-widest bg-white">
                  Live Feed
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loadingActivity ? (
                <div className="p-12 text-center text-muted-foreground">Loading action logs...</div>
              ) : recentActivity.length === 0 ? (
                <div className="p-20 text-center space-y-4">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto opacity-20"><Activity className="w-8 h-8" /></div>
                  <p className="text-sm font-bold text-muted-foreground uppercase">No activities logged yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {recentActivity.map((log) => (
                    <div key={log.id} className="p-6 hover:bg-muted/30 transition-colors flex gap-6 items-start">
                      <div className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-border shadow-sm",
                        log.action.includes("Approve") ? "bg-green-100 text-green-700" :
                        log.action.includes("Reject") ? "bg-rose-100 text-rose-700" :
                        log.action.includes("Delete") ? "bg-slate-100 text-slate-700" :
                        "bg-primary/10 text-primary"
                      )}>
                        <Activity className="w-5 h-5" />
                      </div>
                      <div className="space-y-1 flex-1">
                        <p className="font-black text-foreground">{log.action}</p>
                        <p className="text-sm text-muted-foreground leading-relaxed">{log.details}</p>
                        <div className="flex items-center gap-3 mt-3">
                          <span className="text-[10px] font-black uppercase text-primary bg-primary/5 px-2 py-0.5 rounded-full">
                            By {log.adminName}
                          </span>
                          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">
                            {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
