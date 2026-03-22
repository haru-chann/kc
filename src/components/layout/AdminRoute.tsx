import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export function AdminRoute() {
  const { user, isAdmin, loading } = useAuth();

  // While resolving, show an instant layout-matching skeleton
  if (loading) {
    return (
      <div className="flex h-screen w-full bg-background overflow-hidden">
        <div className="w-64 border-r border-border bg-card hidden md:flex flex-col p-4 animate-pulse">
          <div className="h-8 w-32 bg-muted rounded mb-8" />
          <div className="space-y-3">
            <div className="h-10 w-full bg-muted rounded" />
            <div className="h-10 w-full bg-muted rounded" />
            <div className="h-10 w-full bg-muted rounded" />
          </div>
        </div>
        <div className="flex-1 p-8 animate-pulse">
          <div className="h-10 w-48 bg-muted rounded mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-muted rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/auth/login" replace />;

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-6 px-4">
        <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center">
          <ShieldX className="w-10 h-10 text-destructive" />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">Access Denied</h1>
          <p className="text-muted-foreground max-w-sm">
            You don't have admin permissions. If recently elevated, log out and back in.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/">Back to Home</Link>
        </Button>
      </div>
    );
  }

  return <Outlet />;
}
