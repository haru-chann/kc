import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { PropertyCard, Property } from "@/components/property/PropertyCard";
import { Button } from "@/components/ui/button";
import { Helmet } from "react-helmet-async";
import { 
  Search, 
  SlidersHorizontal, 
  ChevronDown,
  Grid3X3,
  List
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchParams } from "react-router-dom";
import { db } from "@/lib/firebase";
import { useDebounce } from "@/hooks/use-debounce";
import { collection, query, where, orderBy, limit, startAfter } from "firebase/firestore";
import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchSnapshotFast } from "@/lib/fetchUtils";
import { SkeletonGrid } from "@/components/ui/skeleton-card";

const categories = ["All", "Residential", "Commercial", "Land", "Plots", "Luxury", "Agricultural"];
const sortOptions = ["Most Relevant", "Price: Low to High", "Price: High to Low", "Newest First"];

export default function Listings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("Most Relevant");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 600);

  const { 
    data, 
    fetchNextPage, 
    hasNextPage, 
    isFetchingNextPage, 
    status 
  } = useInfiniteQuery({
    queryKey: ["properties", "approved", debouncedSearch, selectedCategory],
    initialPageParam: null as any,
    queryFn: async ({ pageParam }) => {
      // Base Query
      let qOptions: any[] = [
        where("status", "==", "approved"),
        orderBy("createdAt", "desc"),
        limit(20)
      ];

      // Category Filter
      if (selectedCategory !== "All") {
        qOptions.push(where("propertyType", "==", selectedCategory.toLowerCase()));
      }

      // Native Text Search
      const keywords = Array.from(
        new Set(debouncedSearch.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(w => w.length > 2))
      ).slice(0, 10);
      
      if (keywords.length > 0) {
        qOptions.push(where("searchKeywords", "array-contains-any", keywords));
      }

      let q = query(collection(db, "properties"), ...qOptions);

      if (pageParam) {
        q = query(q, startAfter(pageParam));
      }
      const snapshot = await fetchSnapshotFast(q);
      if (!snapshot) return { properties: [], lastDoc: null };
      
      const props = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Property[];
      const lastDoc = snapshot.docs.length === 20 ? snapshot.docs[snapshot.docs.length - 1] : null;
      return { properties: props, lastDoc };
    },
    getNextPageParam: (lastPage) => lastPage.lastDoc,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 30, // 30 minutes
  });

  const isLoading = status === "pending";
  const properties = data?.pages.flatMap(page => page.properties) || [];

  const filteredProperties = properties.filter((property) => {
    const propertyLocation = `${property.address || ""} ${property.city || ""} ${property.state || ""}`.toLowerCase();
    const matchesSearch = property.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         propertyLocation.includes(searchQuery.toLowerCase());
    
    // Support either 'category' field or 'propertyType' field
    const pCategory = property.category || property.propertyType;
    const matchesCategory = selectedCategory === "All" || 
                           pCategory?.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  // Sort logic
  const sortedProperties = [...filteredProperties].sort((a, b) => {
    if (sortBy === "Price: Low to High") return a.price - b.price;
    if (sortBy === "Price: High to Low") return b.price - a.price;
    if (sortBy === "Newest First") {
       // @ts-ignore
       return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    }
    return 0;
  });

  return (
    <>
      <Helmet>
        <title>Property Listings | KC Associates</title>
        <meta name="description" content="Browse our extensive collection of properties. Find residential, commercial, luxury homes, and more." />
      </Helmet>
      
      <Layout>
        <div className="pt-20 min-h-screen bg-background">
          <div className="bg-muted/30 border-b border-border py-12 md:py-20">
            <div className="container">
              <h1 className="text-4xl md:text-6xl font-extrabold text-foreground mb-4 tracking-tighter">
                Explore Properties
              </h1>
              <p className="text-muted-foreground text-lg max-w-2xl font-medium">
                Find your next investment or dream home from our curated selection of premium real estate.
              </p>
            </div>
          </div>

          <div className="sticky top-16 z-40 bg-card border-b border-border shadow-md">
            <div className="container py-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search by location, property name..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (e.target.value) {
                        setSearchParams({ q: e.target.value });
                      } else {
                        setSearchParams({});
                      }
                    }}
                    className="w-full pl-10 pr-4 py-3 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                  />
                </div>

                <div className="hidden lg:flex items-center gap-2">
                  {categories.map((category) => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={cn(
                        "px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all border border-transparent shadow-sm",
                        selectedCategory === category
                          ? "bg-primary text-white shadow-primary/20"
                          : "bg-muted text-muted-foreground hover:border-primary/30"
                      )}
                    >
                      {category}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={() => setShowFilters(!showFilters)} className="lg:hidden h-12 rounded-xl">
                    <SlidersHorizontal className="w-4 h-4 mr-2" /> Filters
                  </Button>

                  <div className="relative">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="appearance-none pl-4 pr-10 h-12 bg-muted border border-border rounded-xl text-sm font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      {sortOptions.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  </div>

                  <div className="hidden md:flex items-center border border-border rounded-xl overflow-hidden h-12">
                    <button
                      onClick={() => setViewMode("grid")}
                      className={cn("px-4 transition-colors h-full", viewMode === "grid" ? "bg-primary text-white" : "hover:bg-muted")}
                    >
                      <Grid3X3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setViewMode("list")}
                      className={cn("px-4 transition-colors h-full", viewMode === "list" ? "bg-primary text-white" : "hover:bg-muted")}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {showFilters && (
                <div className="lg:hidden flex flex-wrap gap-2 mt-4 pt-4 border-t border-border">
                  {categories.map((category) => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={cn(
                        "px-4 py-2 rounded-full text-xs font-bold transition-all border border-border",
                        selectedCategory === category ? "bg-primary text-white" : "bg-card text-muted-foreground"
                      )}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="container py-12">
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                 <SkeletonGrid count={8} />
              </div>
            ) : sortedProperties.length > 0 ? (
              <div className={cn(
                "grid gap-8",
                viewMode === "grid" 
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" 
                  : "grid-cols-1"
              )}>
                {sortedProperties.map((property, index) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    className="animate-fade-in"
                    style={{ animationDelay: `${index * 0.05}s` }}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-24">
                <Search className="w-16 h-16 text-muted-foreground/30 mx-auto mb-6" />
                <h3 className="text-2xl font-bold text-foreground mb-2">No properties found</h3>
                <p className="text-muted-foreground mb-8 max-w-sm mx-auto">Try adjusting your search or filters</p>
                <Button onClick={() => { setSearchQuery(""); setSelectedCategory("All"); }} className="rounded-xl h-12 px-8 font-bold border-2">Clear Filters</Button>
              </div>
            )}

            {/* Load More Pagination */}
            {hasNextPage && sortedProperties.length > 0 && (
              <div className="mt-12 text-center">
                <Button 
                  onClick={() => fetchNextPage()} 
                  disabled={isFetchingNextPage}
                  className="rounded-xl h-12 px-10 font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-transform"
                >
                  {isFetchingNextPage ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Loading...
                    </>
                  ) : (
                    "Load More Properties"
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </Layout>
    </>
  );
}
