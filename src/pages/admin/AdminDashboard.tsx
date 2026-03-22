import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, Users, Clock, Eye, AlertCircle, RefreshCw } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

export default function AdminDashboard() {
  const { user, isAdmin, loading: authLoading } = useAuth();

  const {
    data: statsData = { total: 0, pending: 0, leads: 0, inquiries: 0 },
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin", "dashboardStats", user?.uid],
    // Only fire AFTER auth is fully resolved AND user is confirmed admin
    enabled: !authLoading && !!user && isAdmin,
    staleTime: 5 * 60 * 1000,
    retry: 1,
    queryFn: async () => {
      // Use getDocs with small limits — avoids getCountFromServer
      // which has documented rule compatibility issues with custom claims
      const [allProps, pendingProps, leads, inquiries] = await Promise.all([
        getDocs(query(collection(db, "properties"), limit(500))),
        getDocs(query(collection(db, "properties"), where("status", "==", "pending"), limit(100))),
        getDocs(query(collection(db, "messages"), limit(500))),
        getDocs(query(collection(db, "inquiries"), limit(500))),
      ]);

      return {
        total: allProps.size,
        pending: pendingProps.size,
        leads: leads.size,
        inquiries: inquiries.size,
      };
    },
  });

  // Loading skeleton while auth or query is resolving
  if (authLoading || isLoading) {
    return (
      <div className="p-6 md:p-8 space-y-6 animate-pulse">
        <div className="h-10 w-52 bg-muted rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="h-28 bg-muted rounded-xl" />
          <div className="h-28 bg-muted rounded-xl" />
          <div className="h-28 bg-muted rounded-xl" />
          <div className="h-28 bg-muted rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    const errMsg = (error as Error)?.message || "";
    const isPermission = errMsg.toLowerCase().includes("permission") || errMsg.includes("7");
    return (
      <div className="p-8 flex flex-col items-center justify-center text-destructive gap-4">
        <AlertCircle className="w-12 h-12 mb-2" />
        <h2 className="text-xl font-bold">Failed to load dashboard stats</h2>
        <p className="text-sm opacity-80 max-w-md text-center">
          {isPermission
            ? "🔒 Firestore permission denied. Your Firestore rules may not be deployed yet. Go to Firebase Console → Firestore → Rules and paste the contents of your firestore.rules file, then click Publish."
            : `Error: ${errMsg}`}
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RefreshCw className="w-4 h-4 mr-2" /> Retry
        </Button>
        {/* Debug info */}
        <div className="text-xs text-muted-foreground mt-2 font-mono bg-muted p-3 rounded">
          UID: {user?.uid} | Admin Claim: {String(isAdmin)}
        </div>
      </div>
    );
  }

  const stats = [
    { title: "Total Properties", value: statsData.total, icon: Building, color: "text-blue-500" },
    { title: "Pending Approvals", value: statsData.pending, icon: Clock, color: "text-amber-500" },
    { title: "Visit Requests", value: statsData.inquiries, icon: Users, color: "text-cyan-500" },
    { title: "Total Leads", value: statsData.leads, icon: Eye, color: "text-green-500" },
  ];

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard Overview</h1>
        <p className="text-muted-foreground mt-2">Welcome to your administrative control panel.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={index} className="bg-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 text-center text-muted-foreground p-12 border border-dashed rounded-xl border-border">
        Analytics and charts will be displayed here soon...
      </div>
    </div>
  );
}
