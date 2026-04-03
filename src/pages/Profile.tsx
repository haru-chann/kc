import { useAuth } from "@/contexts/AuthContext";
import { Helmet } from "react-helmet-async";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Mail, ShieldCheck, Heart, Building2, X, Eye, AlertCircle } from "lucide-react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/firebase";
import { collection, query, where, orderBy } from "firebase/firestore";
import { PropertyCard } from "@/components/property/PropertyCard";
import { PropertyBarItem } from "@/components/property/PropertyBarItem";
import { Badge } from "@/components/ui/badge";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchDocsFast } from "@/lib/fetchUtils";
import { SkeletonGrid } from "@/components/ui/skeleton-card";
import { deleteProperty } from "@/lib/services/propertyService";
import { toast } from "sonner";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Property } from "@/types";

export default function Profile() {
  const { user, userData, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const currentTab = searchParams.get("tab") || "account";

  const handleTabChange = (value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value === "account") newParams.delete("tab");
    else newParams.set("tab", value);
    setSearchParams(newParams);
  };

  const [expandedPropertyId, setExpandedPropertyId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: enlistedProperties = [], isLoading: loadingProperties, status: queryStatus, error: queryError } = useQuery({
    queryKey: ["enlistedProperties", user?.uid],
    queryFn: async () => {
      const q = query(
        collection(db, "properties"),
        where("userId", "==", user.uid as string),
        orderBy("createdAt", "desc")
      );
      return await fetchDocsFast(q);
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });

  const handleDelete = async (property: Property) => {
    if (!confirm("Are you sure you want to PERMANENTLY delete this listing? This action cannot be undone and all media will be removed.")) {
      return;
    }

    try {
      setIsDeleting(true);
      toast.loading("Deleting property and media...");
      await deleteProperty(property);
      queryClient.invalidateQueries({ queryKey: ["enlistedProperties", user?.uid] });
      toast.dismiss();
      toast.success("Listing deleted successfully");
    } catch (err) {
      toast.dismiss();
      toast.error("Failed to delete property");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEdit = (property: Property) => {
    navigate(`/edit-property/${property.id}`);
  };

  if (authLoading) {
    return (
      <>
        <div className="pt-32 text-center min-h-screen">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground uppercase tracking-widest text-xs font-bold">Loading...</p>
        </div>
      </>
    );
  }

  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }

  return (
    <>
      <Helmet>
        <title>My Profile | KC Associates</title>
      </Helmet>
      
      <>
        <div className="pt-28 pb-16 min-h-screen bg-muted/30">
          <div className="container max-w-5xl">
            <h1 className="text-3xl font-bold mb-8">My Profile</h1>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Profile Sidebar */}
              <Card className="lg:col-span-1 border-none shadow-xl h-fit rounded-3xl bg-card overflow-hidden">
                <div className="h-24 bg-primary/5 w-full absolute top-0 left-0" />
                <CardContent className="pt-12 flex flex-col items-center text-center relative z-10">
                  <Avatar className="w-28 h-28 mb-4 border-4 border-white shadow-xl">
                    <AvatarImage src={user.photoURL || ""} className="object-cover" />
                    <AvatarFallback className="text-3xl bg-primary text-white font-black">
                      {(userData?.name || user.displayName || user.email || "U").charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="space-y-1">
                    <h2 className="text-2xl font-black text-foreground">{userData?.name || user.displayName || "Homeowner"}</h2>
                    <p className="text-muted-foreground text-sm font-medium">{user.email}</p>
                  </div>
                  
                  <div className="w-full flex flex-col gap-3 mt-8">
                    <Link to="/saved" className="w-full">
                      <Button variant="outline" className="w-full justify-start rounded-2xl h-12 hover:bg-muted transition-all border-border shadow-sm">
                        <Heart className="w-4 h-4 mr-3 text-destructive" />
                        Saved Properties
                      </Button>
                    </Link>
                    {userData?.role === "admin" && (
                      <Link to="/admin" className="w-full">
                        <Button className="w-full justify-start rounded-2xl h-12 bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
                          <ShieldCheck className="w-4 h-4 mr-3" />
                          Admin Dashboard
                        </Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Account Details & Enlisted Properties */}
              <div className="lg:col-span-2 space-y-8">
                <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
                  <TabsList className="mb-0 bg-transparent border-b border-border rounded-none w-full justify-start h-auto p-0 space-x-10">
                    <TabsTrigger 
                      value="account" 
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none py-4 px-1 font-black text-xs uppercase tracking-widest text-muted-foreground data-[state=active]:text-primary transition-all"
                    >
                      Account Information
                    </TabsTrigger>
                    <TabsTrigger 
                      value="enlisted"
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none py-4 px-1 font-black text-xs uppercase tracking-widest text-muted-foreground data-[state=active]:text-primary transition-all"
                    >
                      My Listings
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="account" className="mt-8 space-y-6">
                    <div className="grid grid-cols-1 gap-4">
                       <div className="flex items-center gap-5 p-6 bg-card rounded-3xl shadow-sm border border-border/50">
                          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                            <User className="w-7 h-7" />
                          </div>
                          <div>
                            <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest mb-1">Full Name</p>
                            <p className="text-lg font-bold text-foreground">{userData?.name || user.displayName || "Homeowner"}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-5 p-6 bg-card rounded-3xl shadow-sm border border-border/50">
                          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                            <Mail className="w-7 h-7" />
                          </div>
                          <div>
                            <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest mb-1">Email</p>
                            <p className="text-lg font-bold text-foreground break-all">{user.email}</p>
                          </div>
                       </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="enlisted" className="mt-8 space-y-6">
                    <div className="flex flex-col md:flex-row justify-between md:items-start gap-4 mb-8">
                      <div className="space-y-4">
                        <h3 className="text-2xl font-black text-foreground underline underline-offset-4 decoration-primary/30">Your Properties</h3>
                        <p className="text-xs md:text-sm text-primary font-bold bg-primary/5 px-5 py-3 rounded-xl border border-primary/10 shadow-sm inline-block max-w-md md:max-w-lg leading-relaxed">
                          Note: Your properties will be visible to the public once they are approved by the admin.
                        </p>
                      </div>
                      <Link to="/list-property" className="shrink-0">
                        <Button size="sm" className="rounded-full px-8 h-12 bg-primary shadow-lg shadow-primary/20 hover:scale-105 transition-all w-full md:w-auto mt-1">
                          <Building2 className="w-4 h-4 mr-2" />
                          Post New Property
                        </Button>
                      </Link>
                    </div>

                    {loadingProperties ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        <SkeletonGrid count={2} />
                      </div>
                    ) : queryStatus === "error" ? (
                      <div className="text-center py-16 bg-destructive/5 rounded-3xl border border-destructive/20 border-dashed max-w-2xl mx-auto">
                        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                          <AlertCircle className="w-8 h-8 text-destructive" />
                        </div>
                        <h3 className="text-xl font-bold text-foreground mb-2">
                          Database Query Error
                        </h3>
                        <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                          We couldn't fetch your listings. This usually means a **Firestore Composite Index** is missing for the "My Listings" sort order.
                        </p>
                        {queryError && (
                          <div className="bg-background/50 p-4 rounded-xl text-xs font-mono text-left max-w-xl mx-auto mb-6 border border-border overflow-x-auto">
                            <p className="text-destructive font-bold mb-1">Error Information:</p>
                            <p className="whitespace-pre-wrap">{(queryError as any).message || "Unknown error"}</p>
                          </div>
                        )}
                        <div className="flex flex-col gap-3 items-center">
                          <Button variant="destructive" onClick={() => (window as any).location.reload()} className="rounded-xl px-8">
                            Retry Page
                          </Button>
                          <a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer" className="text-xs text-primary underline font-medium">
                            Open Firebase Console to check for Index Link
                          </a>
                        </div>
                      </div>
                    ) : enlistedProperties.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-24 bg-card rounded-3xl border border-dashed border-border text-center px-6">
                        <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center mb-6 shadow-inner">
                          <Building2 className="w-10 h-10 text-muted-foreground/30" />
                        </div>
                        <h3 className="text-2xl font-black mb-3">No Listings</h3>
                        <p className="text-muted-foreground mb-10 max-w-sm font-medium leading-relaxed">
                          Your listed properties will appear here. Start your journey by posting your first property today.
                        </p>
                        <Link to="/list-property">
                          <Button className="rounded-2xl h-14 px-12 font-black text-base shadow-2xl shadow-primary/30 transition-all hover:scale-105">List Now</Button>
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {enlistedProperties.map((property: Property) => (
                           <PropertyBarItem 
                             key={property.id} 
                             property={property}
                             onDelete={handleDelete}
                             onEdit={handleEdit}
                             isExpanded={expandedPropertyId === property.id}
                             onToggleExpand={() => setExpandedPropertyId(expandedPropertyId === property.id ? null : property.id)}
                           />
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </div>
        </div>
      </>
    </>
  );
}
