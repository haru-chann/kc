import { Search, MapPin, Home, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { smartSearch, SearchResults } from "@/lib/utils/searchUtils";
import { SearchDropdown } from "@/components/search/SearchDropdown";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const propertyTypes = ["All", "Residential", "Commercial", "Land", "Rental"];
const budgetRanges = [
  "Any Budget",
  "Under ₹50 Lac",
  "₹50 Lac - 1 Cr",
  "₹1 Cr - 2 Cr",
  "₹2 Cr - 5 Cr",
  "Above ₹5 Cr",
];

export function HeroSection() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"buy" | "rent">("buy");
  const [propertyType, setPropertyType] = useState("All");
  const [budget, setBudget] = useState("Any Budget");
  const [location, setLocation] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const handleSearch = () => {
    const params = new URLSearchParams();
    params.set("type", activeTab);
    if (propertyType !== "All") params.set("category", propertyType.toLowerCase());
    if (location) params.set("q", location);
    budgetMapping(params);
    navigate(`/listings?${params.toString()}`);
  };

  const handleLocationClick = (loc: string) => {
    const params = new URLSearchParams();
    params.set("type", activeTab);
    if (propertyType !== "All") params.set("category", propertyType.toLowerCase());
    params.set("q", loc); // Search for the city/region
    budgetMapping(params);
    navigate(`/listings?${params.toString()}`);
    setShowSuggestions(false);
  };

  const budgetMapping = (params: URLSearchParams) => {
    if (budget === "Under ₹50 Lac") params.set("maxPrice", "5000000");
    else if (budget === "₹50 Lac - 1 Cr") { params.set("minPrice", "5000000"); params.set("maxPrice", "10000000"); }
    else if (budget === "₹1 Cr - 2 Cr") { params.set("minPrice", "10000000"); params.set("maxPrice", "20000000"); }
    else if (budget === "₹2 Cr - 5 Cr") { params.set("minPrice", "20000000"); params.set("maxPrice", "50000000"); }
    else if (budget === "Above ₹5 Cr") params.set("minPrice", "50000000");
  };

  // Live suggestions logic
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (location.trim().length >= 1) {
        setIsSearching(true);
        try {
          const { fetchProperties } = await import("@/lib/services/propertyService");
          // Fetch a larger batch to filter locally for better partial matching
          const { properties: allFetched } = await fetchProperties("approved", "All", [], "Newest First");
          
          const results: SearchResults = smartSearch(location, allFetched);
          setSuggestions(results.properties.slice(0, 5));
          setLocationSuggestions(results.locations);
          setShowSuggestions(true);
        } catch (error) {
          console.error("Quick search error:", error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [location, activeTab]);

  return (
    <section className="relative min-h-[90vh] flex items-center overflow-visible z-20">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-primary-hover" />
      
      {/* Animated Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div 
          className="absolute -top-1/4 -right-1/4 w-1/2 h-1/2 bg-primary-foreground/5 rounded-full blur-3xl"
          animate={{ scale: [1, 1.2, 1], opacity: [0.05, 0.1, 0.05] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute -bottom-1/4 -left-1/4 w-1/2 h-1/2 bg-primary-foreground/5 rounded-full blur-3xl"
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.1, 0.05, 0.1] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      {/* Grid Pattern */}
      <div 
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      <div className="container relative z-10 pt-20">
        <div className="max-w-4xl mx-auto text-center">

          {/* Heading */}
          <motion.h1 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-3xl xs:text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-primary-foreground mb-6 leading-[1.1] tracking-tight"
          >
            Find Your Perfect
            <br />
            <span className="text-accent underline decoration-accent/20 underline-offset-8">Home</span> Today
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="text-base sm:text-lg md:text-xl text-primary-foreground/80 mb-10 max-w-2xl mx-auto px-4"
          >
            Discover premium properties with VR tours, transparent pricing, 
            and expert guidance from KC Associates.
          </motion.p>

          {/* Search Box */}
          <motion.div 
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3, type: "spring", stiffness: 100 }}
            className="glass-card p-1.5 max-w-3xl mx-auto relative z-50 backdrop-blur-lg shadow-xl border-white/20 will-change-transform"
          >
            {/* Tabs - Sleek Glass Blue Highlight */}
            <div className="flex gap-1 mb-3 p-1 bg-muted/40 rounded-xl w-fit mx-auto backdrop-blur-md">
              <button
                onClick={() => setActiveTab("buy")}
                className={cn(
                  "px-5 py-1.5 rounded-lg text-xs font-bold transition-all duration-300",
                  activeTab === "buy"
                    ? "bg-blue-600/10 text-blue-600 border border-blue-600/20 shadow-sm backdrop-blur-md"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Buy
              </button>
              <button
                onClick={() => setActiveTab("rent")}
                className={cn(
                  "px-5 py-1.5 rounded-lg text-xs font-bold transition-all duration-300",
                  activeTab === "rent"
                    ? "bg-blue-600/10 text-blue-600 border border-blue-600/20 shadow-sm backdrop-blur-md"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Rent
              </button>
            </div>

            {/* Search Fields - Compact & Precise */}
            <div className="flex flex-col md:flex-row gap-2">
              <div className="flex-1 relative group">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary transition-transform group-hover:scale-110" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  onFocus={() => location.length >= 1 && setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder="Enter location, city, or area"
                  className="w-full pl-10 pr-12 h-12 bg-muted/50 border border-transparent hover:border-primary/10 rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-4 focus:ring-primary/5 text-sm transition-all"
                />

                {location && (
                  <button 
                    onClick={() => {
                      setLocation("");
                      setShowSuggestions(false);
                    }}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-2 hover:bg-background rounded-full transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                
                {/* Suggestions Overlay */}
                <SearchDropdown
                  isVisible={showSuggestions}
                  suggestions={suggestions}
                  locations={locationSuggestions}
                  query={location}
                  isLoading={isSearching}
                  onSuggestionClick={(p) => {
                    navigate(`/listing/${p.id}`);
                    setShowSuggestions(false);
                  }}
                  onLocationClick={handleLocationClick}
                />
              </div>

              <div className="grid grid-cols-2 md:contents gap-2">
                <div className="relative">
                  <Select value={propertyType} onValueChange={setPropertyType}>
                    <SelectTrigger className="w-full h-12 px-9 bg-muted/50 border-transparent rounded-xl focus:ring-primary/5 text-xs font-bold transition-all hover:bg-muted">
                      <Home className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-border/50 shadow-2xl p-1">
                      {propertyTypes.map((type) => (
                        <SelectItem key={type} value={type} className="rounded-lg py-2.5 text-xs font-medium">{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="relative">
                  <Select value={budget} onValueChange={setBudget}>
                    <SelectTrigger className="w-full h-12 bg-muted/50 border-transparent rounded-xl focus:ring-primary/5 text-xs font-bold transition-all hover:bg-muted">
                      <SelectValue placeholder="Budget" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-border/50 shadow-2xl p-1">
                      {budgetRanges.map((range) => (
                        <SelectItem key={range} value={range} className="rounded-lg py-2.5 text-xs font-medium">{range}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button className="h-12 md:px-8 rounded-xl font-black shadow-lg shadow-primary/20 bg-primary hover:bg-primary/95 text-white transition-all active:scale-95 flex items-center justify-center gap-2 text-xs uppercase tracking-widest" onClick={handleSearch}>
                <Search className="w-4 h-4 flex-shrink-0" />
                <span>Search</span>
              </Button>
            </div>
          </motion.div>

        </div>
      </div>

    </section>
  );
}
