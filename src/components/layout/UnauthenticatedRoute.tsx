import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export function UnauthenticatedRoute() {
  const { user, loading } = useAuth();

  // Don't block while auth is resolving — show the page optimistically
  // If user turns out to be logged in, redirect then.
  if (loading) return <Outlet />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}
