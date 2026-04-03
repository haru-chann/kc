import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { getSponsoredProperties } from "@/lib/services/propertyService";

interface SponsoredProperty {
  id: string;
  title: string;
  tagline: string;
  image: string;
  developer: string;
  location: string;
  startingPrice: string;
  badge: string;
  href: string;
}

const FALLBACK_SPONSORED: SponsoredProperty[] = [];

export function SponsoredBanner() {
  const [current, setCurrent] = useState(0);

  const { data: dbProperties, isLoading } = useQuery({
    queryKey: ["properties", "sponsored"],
    queryFn: () => getSponsoredProperties(5),
  });

  // Map DB properties to SponsoredProperty interface
  const sponsoredProperties: SponsoredProperty[] = dbProperties && dbProperties.length > 0
    ? dbProperties.map(p => ({
        id: p.id,
        title: p.title,
        tagline: p.description.slice(0, 60) + (p.description.length > 60 ? "..." : ""),
        image: p.thumbnail || p.images?.[0] || "",
        developer: p.name || "Premium Developer",
        location: p.city ? `${p.city}, ${p.state || ""}` : "Multiple Locations",
        startingPrice: `₹${p.price >= 10000000 ? (p.price / 10000000).toFixed(2) + " Cr" : (p.price / 100000).toFixed(2) + " Lac"} onwards`,
        badge: "Sponsored",
        href: `/listing/${p.id}`,
      }))
    : FALLBACK_SPONSORED;

  const next = useCallback(() => {
    if (sponsoredProperties.length <= 1) return;
    setCurrent((prev) => (prev + 1) % sponsoredProperties.length);
  }, [sponsoredProperties.length]);

  const prev = useCallback(() => {
    if (sponsoredProperties.length <= 1) return;
    setCurrent((prev) => (prev - 1 + sponsoredProperties.length) % sponsoredProperties.length);
  }, [sponsoredProperties.length]);

  useEffect(() => {
    if (sponsoredProperties.length <= 1) return;
    const timer = setInterval(next, 7000);
    return () => clearInterval(timer);
  }, [next, sponsoredProperties.length]);

  if (isLoading) {
    return (
      <div className="container py-10">
        <div className="aspect-[21/9] md:aspect-[3/1] rounded-2xl bg-muted animate-pulse flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-muted-foreground animate-spin" />
        </div>
      </div>
    );
  }

  if (sponsoredProperties.length === 0) return null;

  const ad = sponsoredProperties[current];

  return (
    <section className="py-6 md:py-10 bg-background">
      <div className="container">
        <motion.div
          className="flex items-center gap-2 mb-4"
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <Sparkles className="w-5 h-5 text-accent" />
          <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Featured Properties
          </span>
        </motion.div>

        <div className="relative overflow-hidden rounded-2xl group">
          <AnimatePresence mode="wait">
            <motion.div
              key={ad.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="relative aspect-[4/5] xs:aspect-[1/1] sm:aspect-[21/9] md:aspect-[3/1] overflow-hidden rounded-2xl shadow-xl border border-border/50"
            >
              {/* Background Image with Overlay */}
              <img
                src={ad.image}
                alt={ad.title}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-[10s] group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-black/90 via-black/40 to-transparent" />

              {/* Content */}
              <div className="relative z-10 h-full flex flex-col justify-end sm:justify-center p-6 md:p-10 lg:p-14 max-w-3xl">
                <motion.span
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-accent text-accent-foreground text-[10px] sm:text-[11px] font-bold rounded-full w-fit mb-3 sm:mb-4 uppercase tracking-widest shadow-lg"
                >
                  <Sparkles className="w-3 h-3" />
                  {ad.badge}
                </motion.span>

                <motion.h3
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-2 sm:mb-3 tracking-tighter drop-shadow-2xl leading-none"
                >
                  {ad.title}
                </motion.h3>

                <motion.p
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-xs sm:text-sm md:text-lg text-white/80 mb-2 font-medium max-w-xl line-clamp-2 sm:line-clamp-3"
                >
                  {ad.tagline}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45 }}
                  className="text-[10px] sm:text-xs md:text-sm text-white/60 mb-4 sm:mb-6 flex flex-wrap items-center gap-x-3 gap-y-1"
                >
                  <span className="font-bold text-white/90">{ad.developer}</span>
                  <span className="hidden sm:block w-1 h-1 rounded-full bg-white/30" />
                  <span>{ad.location}</span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-8"
                >
                  <div className="flex flex-col">
                    <span className="text-[9px] sm:text-[10px] uppercase tracking-widest text-white/50 font-bold">Starting From</span>
                    <span className="text-xl sm:text-2xl md:text-3xl font-black text-accent drop-shadow-sm">
                      {ad.startingPrice}
                    </span>
                  </div>
                  <Link to={ad.href} className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      className="w-full sm:w-auto bg-white text-black hover:bg-white/90 rounded-xl px-10 font-bold shadow-xl transition-all hover:scale-105 active:scale-95"
                    >
                      View Details
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation Arrows */}
          {sponsoredProperties.length > 1 && (
            <>
              <button
                onClick={prev}
                className="absolute left-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/10 backdrop-blur-md hidden md:flex items-center justify-center hover:bg-white/20 transition-all border border-white/20 opacity-0 group-hover:opacity-100"
              >
                <ChevronLeft className="w-6 h-6 text-white" />
              </button>
              <button
                onClick={next}
                className="absolute right-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/10 backdrop-blur-md hidden md:flex items-center justify-center hover:bg-white/20 transition-all border border-white/20 opacity-0 group-hover:opacity-100"
              >
                <ChevronRight className="w-6 h-6 text-white" />
              </button>
            </>
          )}

          {/* Dots */}
          <div className="absolute bottom-6 left-14 z-20 flex gap-2">
            {sponsoredProperties.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-500 shadow-sm",
                  i === current ? "w-8 bg-accent" : "w-2 bg-white/30 hover:bg-white/50"
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
