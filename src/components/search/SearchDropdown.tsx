import React from "react";
import { Property } from "@/types";
import { HighlightText } from "@/components/ui/HighlightText";
import { motion, AnimatePresence } from "framer-motion";
import { Home, MapPin, Search } from "lucide-react";

interface SearchDropdownProps {
  isVisible: boolean;
  suggestions: Property[];
  locations?: string[];
  query: string;
  onSuggestionClick: (p: Property) => void;
  onLocationClick?: (location: string) => void;
  isLoading?: boolean;
}

export const SearchDropdown: React.FC<SearchDropdownProps> = ({
  isVisible,
  suggestions,
  locations = [],
  query,
  onSuggestionClick,
  onLocationClick,
  isLoading = false
}) => {
  if (!isVisible || (!query.trim() && !isLoading)) return null;

  const hasResults = suggestions.length > 0 || locations.length > 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        className="absolute left-0 right-0 top-full mt-2 border border-border shadow-2xl rounded-2xl overflow-hidden z-[100] max-h-96 overflow-y-auto backdrop-blur-xl bg-card/95"
      >
        <div className="p-2">
          {isLoading ? (
            <div className="p-4 flex items-center justify-center gap-2 text-muted-foreground text-sm">
              <div className="w-4 h-4 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
              Searching database...
            </div>
          ) : hasResults ? (
            <>
              {/* Locations Section */}
              {locations.length > 0 && (
                <div className="mb-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-3 py-2 flex items-center gap-2">
                    <MapPin className="w-3 h-3" /> Cities & Regions
                  </p>
                  {locations.map((loc, idx) => (
                    <button
                      key={`loc-${idx}`}
                      type="button"
                      onClick={() => onLocationClick?.(loc)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-primary/5 rounded-xl transition-all text-left group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-sm text-foreground">
                          <HighlightText text={loc} match={query} />
                        </h4>
                        <p className="text-[10px] text-muted-foreground uppercase font-medium">Explore all properties</p>
                      </div>
                      <Search className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              )}

              {/* Properties Section */}
              {suggestions.length > 0 && (
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-3 py-2 flex items-center gap-2">
                    <Home className="w-3 h-3" /> Matching Properties
                  </p>
                  {suggestions.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSuggestionClick(p)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-muted rounded-xl transition-all text-left group"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-muted flex items-center justify-center relative">
                        {p.images?.[0] ? (
                          <img 
                            src={p.images[0]} 
                            alt="" 
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                            <Home className="w-5 h-5" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-sm text-foreground truncate">
                          <HighlightText text={p.title} match={query} />
                        </h4>
                        <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <HighlightText text={`${p.city}, ${p.state}`} match={query} />
                        </p>
                      </div>
                      <div className="text-primary opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0">
                        <Search className="w-4 h-4" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="p-8 text-center">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                <Search className="w-6 h-6 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-medium text-foreground">No results found</p>
              <p className="text-xs text-muted-foreground mt-1">Try a different location or property name</p>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
