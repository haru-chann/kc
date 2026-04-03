import { Property } from "@/types";

export interface SearchResults {
  properties: Property[];
  locations: string[];
}

export function smartSearch(query: string, properties: Property[]): SearchResults {
  const q = query.trim().toLowerCase();
  if (!q) return { properties: [], locations: [] };

  const startsWithResults: Property[] = [];
  const containsResults: Property[] = [];
  const matchedLocations = new Set<string>();

  properties.forEach(p => {
    // Search fields for location extraction: city, state
    const city = p.city ? String(p.city) : "";
    const state = p.state ? String(p.state) : "";
    
    // Check for location matches
    if (city.toLowerCase().includes(q)) matchedLocations.add(`${city}, ${state}`);
    else if (state.toLowerCase().includes(q)) matchedLocations.add(state);

    // Property matching logic
    const fields = [
      city,
      state,
      p.title,
      (p as any).locality, 
      (p as any).area,     
      p.propertyType,      
      (p as any).type
    ]
      .filter(Boolean)
      .map(f => String(f).toLowerCase());

    const startsWith = fields.some(f => f.startsWith(q));
    const wordStarts = fields.some(f => f.split(/\s+/).some(word => word.startsWith(q)));
    const contains = fields.some(f => f.includes(q));

    if (startsWith || wordStarts) {
      startsWithResults.push(p);
    } else if (contains) {
      containsResults.push(p);
    }
  });

  // Deduplicate and return priority-ordered results
  const seen = new Set<string>();
  const mergedProperties = [...startsWithResults, ...containsResults].filter(p => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });

  return {
    properties: mergedProperties,
    locations: Array.from(matchedLocations).slice(0, 5) // Limit to top 5 locations
  };
}
