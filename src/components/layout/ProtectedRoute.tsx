import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export function ProtectedRoute() {
  const { user, loading } = useAuth();

  // While auth resolves, show nothing (avoids redirect to login on reload)
  if (loading) return null;
  if (!user) return <Navigate to="/auth/login" replace />;
  return <Outlet />;
}
