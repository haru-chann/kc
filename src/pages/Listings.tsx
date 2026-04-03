import { useState, useEffect, useMemo } from "react";
import { PropertyCard } from "@/components/property/PropertyCard";
import { Property } from "@/types";
import { Button } from "@/components/ui/button";
import { Helmet } from "react-helmet-async";
import { 
  Search, 
  SlidersHorizontal, 
  ChevronDown,
  Grid3X3,
  List,
  AlertCircle,
  X,
  Home as HomeIcon,
  Filter
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchParams } from "react-router-dom";
import { useDebounce } from "@/hooks/use-debounce";
import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchProperties } from "@/lib/services/propertyService";
import { SkeletonGrid } from "@/components/ui/skeleton-card";
import { smartSearch, SearchResults } from "@/lib/utils/searchUtils";
import { SearchDropdown } from "@/components/search/SearchDropdown";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

const categories = ["All", "Residential", "Commercial", "Land", "Plots", "Luxury", "Agricultural"];
const sortOptions = ["Newest First", "A-Z (Alphabetical)", "Z-A (Alphabetical)", "Price: Low to High", "Price: High to Low"];

export default function Listings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<Property[]>([]);
  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);
  const [isSearchingSuggestions, setIsSearchingSuggestions] = useState(false);
  const selectedCategory = searchParams.get("category") || "All";
  const urlSearchQuery = searchParams.get("q") || "";
  
  // Local search state for smooth typing experience
  // Local search state for smooth typing experience
  const [searchQuery, setSearchQuery] = useState(urlSearchQuery);
  const [sortBy, setSortBy] = useState("Newest First");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);
  const [allCategoriesSeen, setAllCategoriesSeen] = useState<Set<string>>(new Set(["All"]));
  
  // New filters from Home Page
  const [minPrice, setMinPrice] = useState<number | null>(searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : null);
  const [maxPrice, setMaxPrice] = useState<number | null>(searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : null);
  const [listingType, setListingType] = useState<string>(searchParams.get("type") || "all");

  // Sync URL when search query changes (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      const newParams = new URLSearchParams(searchParams);
      if (searchQuery) {
        newParams.set("q", searchQuery);
      } else {
        newParams.delete("q");
      }
      setSearchParams(newParams);
    }, 400); // Slightly longer debounce for URL to avoid history spam
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Sync local search state only when URL changes externally (Navbar/Back button)
  useEffect(() => {
    if (urlSearchQuery !== searchQuery) {
      setSearchQuery(urlSearchQuery);
    }
  }, [urlSearchQuery]);

  // Live Suggestions Logic (Google-like smart suggestions)
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.trim().length >= 1) {
        setIsSearchingSuggestions(true);
        try {
          // Fetch a larger batch to filter locally for better partial matching
          // Using a higher limit for suggestions coverage
          const { properties: allApproved } = await fetchProperties("approved", "All", [], "Newest First", null, "all", null, null, 100);
          
          const results: SearchResults = smartSearch(searchQuery, allApproved);
          setSuggestions(results.properties.slice(0, 8)); // Top 8 matches
          setLocationSuggestions(results.locations);
          setShowSuggestions(true);
        } catch (error) {
          console.error("Suggestion fetch error:", error);
        } finally {
          setIsSearchingSuggestions(false);
        }
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const debouncedSearch = useDebounce(searchQuery, 300);

  const { 
    data, 
    fetchNextPage, 
    hasNextPage, 
    isFetchingNextPage, 
    status,
    error 
  } = useInfiniteQuery({
    queryKey: ["properties", "approved", debouncedSearch, selectedCategory, sortBy, listingType, minPrice, maxPrice],
    initialPageParam: null as any,
    queryFn: async ({ pageParam }) => {
      const keywords = Array.from(
        new Set(debouncedSearch.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(w => w.length >= 1))
      ).slice(0, 10);
      
      return fetchProperties("approved", selectedCategory, keywords, sortBy, pageParam, listingType, minPrice, maxPrice, 8);
    },
    getNextPageParam: (lastPage) => lastPage.lastDoc,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 30, // 30 minutes
  });

  const isLoading = status === "pending";
  const properties = data?.pages.flatMap(page => page.properties) || [];

  // Perspective Categories: Accrue categories as they are discovered, but don't lose them when filtering
  useEffect(() => {
    if (properties.length > 0) {
      setAllCategoriesSeen(prev => {
        const next = new Set(prev);
        properties.forEach(p => {
          const cat = p.category || p.propertyType;
          if (cat) {
            // Normalize to Title Case
            const normalized = cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();
            next.add(normalized);
          }
        });
        return next;
      });
    }
  }, [properties]);

  // Ensure category from URL is always in the selection list
  useEffect(() => {
    if (selectedCategory && selectedCategory !== "All") {
      setAllCategoriesSeen(prev => {
        const next = new Set(prev);
        const normalized = selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1).toLowerCase();
        next.add(normalized);
        return next;
      });
    }
  }, [selectedCategory]);

  const availableCategories = useMemo(() => 
    Array.from(allCategoriesSeen).sort((a, b) => 
      a === "All" ? -1 : b === "All" ? 1 : a.localeCompare(b)
    ),
  [allCategoriesSeen]);

  const baseFiltered = useMemo(() => properties.filter((property) => {
    // Support either 'category' field or 'propertyType' field
    const pCategory = (property.category || property.propertyType || "").toLowerCase();
    const matchesCategory = selectedCategory === "All" || 
                           pCategory === selectedCategory.toLowerCase();

    // Price Filter
    const matchesMinPrice = minPrice === null || property.price >= minPrice;
    const matchesMaxPrice = maxPrice === null || property.price <= maxPrice;

    // Listing Type Filter (Buy vs Rent)
    const matchesType = listingType === "all" || 
                       (listingType === "buy" && property.priceType === "sale") ||
                       (listingType === "rent" && property.priceType === "rent");

    return matchesCategory && matchesMinPrice && matchesMaxPrice && matchesType;
  }), [properties, selectedCategory, minPrice, maxPrice, listingType]);

  // We still keep the local smartSearch for high-accuracy instant filtering within the page
  const filteredProperties = useMemo(() => searchQuery 
    ? smartSearch(searchQuery, baseFiltered).properties
    : baseFiltered,
  [searchQuery, baseFiltered]);

  // Sorting is now handled entirely securely on the server to support pagination properly.
  // We keep the client-side text filter to polish the 'array-contains-any' results visually.
  const sortedProperties = useMemo(() => [...filteredProperties], [filteredProperties]);

  return (
    <>
      <Helmet>
        <title>Property Listings | KC Associates</title>
        <meta name="description" content="Browse our extensive collection of properties. Find residential, commercial, luxury homes, and more." />
      </Helmet>
      
      <>
        <div className="pt-20 min-h-screen bg-background">
          {/* Header */}
          <div className="bg-primary/5 border-b border-border">
            <div className="container py-10 md:py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-foreground mb-3 tracking-tighter">
                    Find Properties
                  </h1>
                  <p className="text-muted-foreground font-medium">
                    Exploration across <span className="text-primary font-bold">{filteredProperties.length}</span> premium listings
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground p-3 bg-muted/50 rounded-2xl border border-border/50">
                  <HomeIcon className="w-4 h-4 text-primary" />
                  <span>Real Estate Hub</span>
                </div>
              </div>
            </div>
          </div>

          {/* Search & Filters Bar - Non-sticky, elegant glass design */}
          <div className="relative z-30 bg-card/70 backdrop-blur-lg border-b border-border/50 shadow-sm will-change-transform">
            <div className="container py-3">
              <div className="flex flex-col lg:flex-row gap-3 items-center">
                {/* Search Input - Slim & Precise */}
                <div className="w-full lg:flex-1 relative group">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary transition-transform group-hover:scale-110" />
                  <input
                    type="text"
                    placeholder="Search properties, cities, or areas..."
                    value={searchQuery}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchQuery(val);
                      setShowSuggestions(val.length > 0);
                    }}
                    onFocus={() => searchQuery.length > 0 && setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    className="w-full pl-10 pr-12 h-11 bg-muted/40 hover:bg-muted/60 border border-transparent focus:border-primary/10 rounded-xl transition-all focus:outline-none focus:ring-4 focus:ring-primary/5 text-sm font-medium"
                  />
                  
                  {searchQuery && (
                    <button 
                      onClick={() => {
                        setSearchQuery("");
                        setShowSuggestions(false);
                      }}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 hover:bg-background rounded-full transition-colors text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  
                  <SearchDropdown
                    isVisible={showSuggestions}
                    suggestions={suggestions}
                    locations={locationSuggestions}
                    query={searchQuery}
                    isLoading={isSearchingSuggestions}
                    onSuggestionClick={(p) => {
                      setSearchQuery(p.title);
                      setShowSuggestions(false);
                      navigate(`/listing/${p.id}`);
                    }}
                    onLocationClick={(loc) => {
                      setSearchQuery(loc);
                      setShowSuggestions(false);
                    }}
                  />
                </div>

                {/* Buy/Rent Toggle - Hidden on mobile to save space, but elegant on desktop */}
                <div className="hidden lg:block relative min-w-[150px]">
                  <Select 
                    value={listingType} 
                    onValueChange={(val) => {
                      setListingType(val);
                      const newParams = new URLSearchParams(searchParams);
                      if (val === "all") newParams.delete("type");
                      else newParams.set("type", val);
                      setSearchParams(newParams);
                    }}
                  >
                    <SelectTrigger className="w-full h-11 bg-muted/40 border-transparent rounded-xl focus:ring-primary/5 text-xs font-bold pl-10 hover:bg-muted/60 transition-all">
                      <HomeIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-border/50 shadow-2xl p-1">
                      <SelectItem key="all" value="all" className="rounded-lg text-xs font-medium py-2">All Types</SelectItem>
                      <SelectItem key="buy" value="buy" className="rounded-lg text-xs font-medium py-2">For Sale</SelectItem>
                      <SelectItem key="rent" value="rent" className="rounded-lg text-xs font-medium py-2">For Rent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Category Pills - Scrollable & Tiny */}
                <div className="w-full lg:flex-1 relative">
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                    {availableCategories.map((category) => (
                      <button
                        key={category}
                        onClick={() => {
                          const newParams = new URLSearchParams(searchParams);
                          if (category === "All") {
                            newParams.delete("category");
                          } else {
                            newParams.set("category", category);
                          }
                          setSearchParams(newParams);
                        }}
                        className={cn(
                          "px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all border shrink-0",
                          selectedCategory === category
                            ? "bg-blue-600/10 text-blue-600 border-blue-600/20 shadow-sm"
                            : "bg-muted/30 text-muted-foreground border-transparent hover:bg-muted"
                        )}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action Buttons - Row on mobile */}
                <div className="flex items-center justify-between w-full lg:w-auto gap-2 shrink-0">
                  <Sheet open={showFilters} onOpenChange={setShowFilters}>
                    <SheetTrigger asChild>
                      <Button
                        variant="outline"
                        className="lg:hidden h-12 px-5 rounded-xl border-primary/20 hover:bg-primary/5 text-primary font-bold transition-all active:scale-95"
                      >
                        <SlidersHorizontal className="w-4 h-4 mr-2" />
                        Filters
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="right" className="w-full sm:max-w-md p-0 rounded-l-[2rem] overflow-hidden border-border bg-card">
                      <SheetHeader className="p-6 border-b border-border bg-muted/20">
                        <SheetTitle className="text-xl font-black tracking-tight flex items-center gap-2">
                          <Filter className="w-5 h-5 text-primary" />
                          Filter Results
                        </SheetTitle>
                      </SheetHeader>
                      <ScrollArea className="h-[calc(100vh-180px)] p-6">
                        <div className="space-y-8">
                          <div className="space-y-4">
                            <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Listing Type</h4>
                            <div className="grid grid-cols-3 gap-2">
                              {["all", "buy", "rent"].map((t) => (
                                <button
                                  key={t}
                                  onClick={() => setListingType(t)}
                                  className={cn(
                                    "py-3 rounded-2xl text-xs font-bold border transition-all",
                                    listingType === t 
                                      ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20" 
                                      : "bg-muted/50 border-border hover:bg-muted"
                                  )}
                                >
                                  {t === "all" ? "All" : t === "buy" ? "For Sale" : "For Rent"}
                                </button>
                              ))}
                            </div>
                          </div>

                          <Separator />

                          <div className="space-y-4">
                            <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground text-center">Price Range (Client Sync)</h4>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold text-muted-foreground uppercase ml-1">Min Price</label>
                                <input 
                                  type="number" 
                                  placeholder="Any"
                                  value={minPrice || ""}
                                  onChange={(e) => setMinPrice(e.target.value ? Number(e.target.value) : null)}
                                  className="w-full py-3 px-4 bg-muted border-0 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 transition-all"
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold text-muted-foreground uppercase ml-1">Max Price</label>
                                <input 
                                  type="number" 
                                  placeholder="Any"
                                  value={maxPrice || ""}
                                  onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : null)}
                                  className="w-full py-3 px-4 bg-muted border-0 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 transition-all"
                                />
                              </div>
                            </div>
                          </div>

                          <Separator />

                          <div className="space-y-4">
                            <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Category</h4>
                            <div className="flex flex-wrap gap-2">
                              {availableCategories.map((cat) => (
                                <button
                                  key={cat}
                                  onClick={() => {
                                    const newParams = new URLSearchParams(searchParams);
                                    if (cat === "All") newParams.delete("category");
                                    else newParams.set("category", cat);
                                    setSearchParams(newParams);
                                  }}
                                  className={cn(
                                    "px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                                    selectedCategory === cat 
                                      ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20" 
                                      : "bg-muted/50 border-border hover:bg-muted"
                                  )}
                                >
                                  {cat}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </ScrollArea>
                      <div className="p-6 bg-muted/30 border-t border-border mt-auto">
                        <Button 
                          className="w-full rounded-2xl h-14 font-black shadow-xl shadow-primary/20"
                          onClick={() => setShowFilters(false)}
                        >
                          Show {filteredProperties.length} Properties
                        </Button>
                      </div>
                    </SheetContent>
                  </Sheet>

                  <div className="relative min-w-[140px] sm:min-w-[180px]">
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-full h-12 bg-muted border-0 rounded-xl text-xs font-bold focus:ring-primary/20">
                        <SelectValue placeholder="Sort By" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-border/50 shadow-2xl">
                        {sortOptions.map((option) => (
                          <SelectItem key={option} value={option} className="rounded-lg">{option}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="hidden md:flex items-center border border-border rounded-lg overflow-hidden">
                    <button
                      onClick={() => setViewMode("grid")}
                      className={cn(
                        "p-2.5 transition-colors",
                        viewMode === "grid" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                      )}
                    >
                      <Grid3X3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setViewMode("list")}
                      className={cn(
                        "p-2.5 transition-colors",
                        viewMode === "list" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                      )}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Removed redundant mobile categories as the top bar is now scrollable for all */}
            </div>
          </div>

          <div className="container py-12">
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                 <SkeletonGrid count={8} />
              </div>
            ) : status === "error" ? (
              <div className="text-center py-16 bg-destructive/5 rounded-3xl border border-destructive/20 border-dashed max-w-2xl mx-auto">
                <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="w-8 h-8 text-destructive" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2">
                  Database Query Error
                </h3>
                <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                  We couldn't fetch the properties. This usually means a **Firestore Composite Index** is missing for the selected filters and sort order.
                </p>
                {error && (
                  <div className="bg-background/50 p-4 rounded-xl text-xs font-mono text-left max-w-xl mx-auto mb-6 border border-border overflow-x-auto">
                    <p className="text-destructive font-bold mb-1">Error Information:</p>
                    <p className="whitespace-pre-wrap">{(error as any).message || "Unknown error"}</p>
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
            ) : sortedProperties.length > 0 ? (
              <div className={cn(
                "grid gap-6 transition-all duration-500",
                viewMode === "grid" 
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" 
                  : "grid-cols-1"
              )}>
                <AnimatePresence mode="popLayout">
                  {filteredProperties.map((property, index) => (
                    <motion.div
                      key={property.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ 
                        duration: 0.3,
                        delay: Math.min(index * 0.05, 0.3)
                      }}
                    >
                      <PropertyCard
                        property={property}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-muted-foreground" />
                </div>
                 <h3 className="text-lg font-semibold text-foreground mb-2">
                  No properties found {searchQuery ? `for "${searchQuery}"` : ""}
                </h3>
                <p className="text-muted-foreground mb-6">
                  Try adjusting your search or filters to find what you're looking for
                </p>
                <Button 
                  variant="outline"
                  className="rounded-xl px-8"
                  onClick={() => {
                    setSearchQuery("");
                    setListingType("all");
                    setMinPrice(null);
                    setMaxPrice(null);
                    setSearchParams({});
                  }}
                >
                  Clear All Filters
                </Button>
              </div>
            )}

            {/* Elegant Show More Button */}
            {hasNextPage && sortedProperties.length > 0 && (
              <div className="mt-16 text-center">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                >
                  <Button 
                    onClick={() => fetchNextPage()} 
                    disabled={isFetchingNextPage}
                    variant="outline"
                    className="rounded-2xl h-14 px-12 font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all bg-background border-2 border-primary/10 hover:border-primary/30 group"
                  >
                    {isFetchingNextPage ? (
                      <div className="flex items-center gap-3">
                        <div className="w-5 h-5 border-3 border-primary/20 border-t-primary rounded-full animate-spin" />
                        <span className="text-primary">Loading More...</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span>Show More Properties</span>
                        <ChevronDown className="w-5 h-5 group-hover:translate-y-1 transition-transform" />
                      </div>
                    )}
                  </Button>
                  <p className="mt-4 text-xs text-muted-foreground font-medium">
                    You've viewed {sortedProperties.length} results
                  </p>
                </motion.div>
              </div>
            )}
          </div>
        </div>
      </>
    </>
  );
}
