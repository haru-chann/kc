import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { Heart, Search, ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase";
import { collection, query } from "firebase/firestore";
import { PropertyCard } from "@/components/property/PropertyCard";
import { useQuery } from "@tanstack/react-query";
import { fetchDocsFast } from "@/lib/fetchUtils";
import { SkeletonGrid } from "@/components/ui/skeleton-card";

export default function Saved() {
  const { user, loading: authLoading } = useAuth();
  const { data: savedProperties = [], isLoading: loading } = useQuery({
    queryKey: ["savedProperties", user?.uid],
    queryFn: async () => {
      const q = query(collection(db, "users", user!.uid, "savedProperties"));
      const docs = await fetchDocsFast(q);
      docs.sort((a: any, b: any) => {
        const dateA = a.savedAt ? new Date(a.savedAt).getTime() : 0;
        const dateB = b.savedAt ? new Date(b.savedAt).getTime() : 0;
        return dateB - dateA;
      });
      return docs;
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });

  if (authLoading) {
    return (
      <Layout>
        <div className="pt-32 text-center min-h-screen">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground font-bold">Loading...</p>
        </div>
      </Layout>
    );
  }

  return (
    <>
      <Helmet>
        <title>Saved Properties | KC Associates</title>
      </Helmet>

      <Layout>
        {/* Header */}
        <section className="bg-muted/30 border-b border-border pt-28 pb-12">
          <div className="container">
            <h1 className="text-4xl md:text-6xl font-extrabold text-foreground mb-2 tracking-tighter">
              Saved Properties
            </h1>
            <p className="text-muted-foreground text-lg font-medium">
              Keep track of properties you love
            </p>
          </div>
        </section>

        {/* Content */}
        <section className="py-16 md:py-24">
          <div className="container">
            {!user ? (
              <div className="max-w-md mx-auto text-center">
                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-8 shadow-inner">
                  <Heart className="w-12 h-12 text-primary" />
                </div>
                <h2 className="text-2xl font-bold text-foreground mb-4">
                  Sign in to save properties
                </h2>
                <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
                  <Link to="/auth/login">
                    <Button size="lg" className="rounded-xl px-8 font-bold">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/listings">
                    <Button size="lg" variant="outline" className="rounded-xl px-8 font-bold">
                      Browse Properties
                    </Button>
                  </Link>
                </div>
              </div>
            ) : savedProperties.length === 0 ? (
              <div className="max-w-md mx-auto text-center">
                <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-8">
                  <Heart className="w-10 h-10 text-muted-foreground/40" />
                </div>
                <h2 className="text-2xl font-bold text-foreground mb-4">No saved properties yet</h2>
                <p className="text-muted-foreground mb-10 font-medium">
                  Start your journey by saving properties you love.
                </p>
                <Link to="/listings">
                  <Button size="lg" className="rounded-xl h-12 px-10 font-bold">
                    Explore properties
                  </Button>
                </Link>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                 <SkeletonGrid count={3} />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {savedProperties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
            )}
          </div>
        </section>
      </Layout>
    </>
  );
}