import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "@/contexts/AuthContext";

// ─── Eagerly loaded (above the fold, critical path) ───
import Index from "./pages/Index";
import Listings from "./pages/Listings";
import NotFound from "./pages/NotFound";

// ─── Lazy loaded (reduces initial JS bundle significantly) ───
const PropertyDetail = lazy(() => import("./pages/PropertyDetail"));
const Contact       = lazy(() => import("./pages/Contact"));
const About         = lazy(() => import("./pages/About"));
const ListProperty  = lazy(() => import("./pages/ListProperty"));
const Saved         = lazy(() => import("./pages/Saved"));
const Privacy       = lazy(() => import("./pages/Privacy"));
const Terms         = lazy(() => import("./pages/Terms"));
const Profile       = lazy(() => import("./pages/Profile"));
const EditProperty  = lazy(() => import("./pages/EditProperty"));

// Auth pages (only needed when not logged in)
const Login          = lazy(() => import("./pages/auth/Login"));
const Register       = lazy(() => import("./pages/auth/Register"));

// Admin pages (only needed for admins — heaviest bundle)
const AdminLayout     = lazy(() => import("./pages/admin/AdminLayout"));
const AdminDashboard  = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminProperties = lazy(() => import("./pages/admin/AdminProperties"));
const AdminContacts   = lazy(() => import("./pages/admin/AdminContacts"));
const AdminInquiries  = lazy(() => import("./pages/admin/AdminInquiries"));
const AdminNotifications = lazy(() => import("./pages/admin/AdminNotifications"));
const AdminSettings   = lazy(() => import("./pages/admin/AdminSettings"));

// Route Guards
import { AdminRoute }          from "./components/layout/AdminRoute";
import { ProtectedRoute }      from "./components/layout/ProtectedRoute";
import { UnauthenticatedRoute } from "./components/layout/UnauthenticatedRoute";
import { ErrorBoundary }       from "./components/ErrorBoundary";
import { Layout }              from "./components/layout/Layout";
import ScrollToTop           from "./components/layout/ScrollToTop";
import { SecurityShield }    from "./components/layout/SecurityShield";

// Global page skeleton fallback for Suspense
const PageSkeleton = () => (
  <div className="min-h-screen bg-background animate-pulse">
    <div className="h-16 bg-muted w-full mb-8" />
    <div className="max-w-7xl mx-auto px-4 space-y-4">
      <div className="h-10 w-64 bg-muted rounded" />
      <div className="h-64 bg-muted rounded-xl" />
    </div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: false, // Immediately fail on database errors to avoid 30-second freezing
      refetchOnWindowFocus: false,
    },
  },
});

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ScrollToTop />
            <SecurityShield />
            <Suspense fallback={<PageSkeleton />}>
              <ErrorBoundary>
                <Routes>
                  {/* ─── Routes with Main Layout ─── */}
                  <Route element={<Layout />}>
                    {/* ─── Public Routes (eagerly loaded) ─── */}
                    <Route path="/"          element={<Index />} />
                    <Route path="/listings"  element={<Listings />} />

                    {/* ─── Public Routes (lazy) ─── */}
                    <Route path="/listing/:id"   element={<PropertyDetail />} />
                    <Route path="/contact"       element={<Contact />} />
                    <Route path="/about"         element={<About />} />
                    <Route path="/list-property" element={<ListProperty />} />
                    <Route path="/saved"         element={<Saved />} />
                    <Route path="/privacy"       element={<Privacy />} />
                    <Route path="/terms"         element={<Terms />} />

                    {/* ─── Protected User Routes ─── */}
                    <Route element={<ProtectedRoute />}>
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/edit-property/:id" element={<EditProperty />} />
                    </Route>
                  </Route>

                  {/* ─── Auth Routes (guests only) ─── */}
                  <Route element={<UnauthenticatedRoute />}>
                    <Route path="/auth/login"          element={<Login />} />
                    <Route path="/auth/register"       element={<Register />} />
                  </Route>

                  {/* ─── Admin Routes ─── */}
                  <Route path="/admin" element={<AdminRoute />}>
                    <Route element={<AdminLayout />}>
                      <Route index                   element={<AdminDashboard />} />
                      <Route path="properties"       element={<AdminProperties />} />
                      <Route path="inquiries"        element={<AdminInquiries />} />
                      <Route path="notifications"    element={<AdminNotifications />} />
                      <Route path="contacts"         element={<AdminContacts />} />
                      <Route path="settings"         element={<AdminSettings />} />
                      <Route path="*"                element={<Navigate to="/admin" replace />} />
                    </Route>
                  </Route>

                  {/* ─── Global 404 ─── */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </ErrorBoundary>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;