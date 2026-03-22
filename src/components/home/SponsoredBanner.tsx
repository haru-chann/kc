import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface SponsoredProperty {
  id: string;
  title: string;
  tagline: string;
  image: string;
  logo?: string;
  developer: string;
  location: string;
  startingPrice: string;
  badge: string;
  href: string;
}

const sponsoredProperties: SponsoredProperty[] = [
  {
    id: "sp1",
    title: "Oberoi Sky City",
    tagline: "Live Above the Clouds — Ultra Luxury Living in Worli",
    image: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&q=80",
    developer: "Oberoi Realty",
    location: "Worli, Mumbai",
    startingPrice: "₹4.5 Cr onwards",
    badge: "Premium Launch",
    href: "/listing/5",
  },
  {
    id: "sp2",
    title: "Godrej Horizon",
    tagline: "Where Nature Meets Modern Architecture",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80",
    developer: "Godrej Properties",
    location: "Wadala, Mumbai",
    startingPrice: "₹2.1 Cr onwards",
    badge: "Trending",
    href: "/listing/2",
  },
  {
    id: "sp3",
    title: "Lodha The Park",
    tagline: "India's Tallest Residential Tower — Redefine Luxury",
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&q=80",
    developer: "Lodha Group",
    location: "Lower Parel, Mumbai",
    startingPrice: "₹3.8 Cr onwards",
    badge: "Bestseller",
    href: "/listing/1",
  },
];

export function SponsoredBanner() {
  const [current, setCurrent] = useState(0);

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % sponsoredProperties.length);
  }, []);

  const prev = useCallback(() => {
    setCurrent((prev) => (prev - 1 + sponsoredProperties.length) % sponsoredProperties.length);
  }, []);

  useEffect(() => {
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [next]);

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
            Sponsored
          </span>
        </motion.div>

        <div className="relative overflow-hidden rounded-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={ad.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="relative aspect-[21/9] md:aspect-[3/1] overflow-hidden rounded-2xl"
            >
              {/* Background Image */}
              <img
                src={ad.image}
                alt={ad.title}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-foreground/80 via-foreground/50 to-transparent" />

              {/* Content */}
              <div className="relative z-10 h-full flex flex-col justify-center p-6 md:p-10 lg:p-14 max-w-2xl">
                <motion.span
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-accent text-accent-foreground text-xs font-bold rounded-full w-fit mb-3"
                >
                  {ad.badge}
                </motion.span>

                <motion.h3
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-2"
                >
                  {ad.title}
                </motion.h3>

                <motion.p
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-sm md:text-base text-primary-foreground/80 mb-1"
                >
                  {ad.tagline}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45 }}
                  className="text-xs md:text-sm text-primary-foreground/60 mb-4"
                >
                  By {ad.developer} • {ad.location}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="flex items-center gap-4"
                >
                  <span className="text-lg md:text-xl font-bold text-accent">
                    {ad.startingPrice}
                  </span>
                  <Link to={ad.href}>
                    <Button
                      size="sm"
                      className="bg-primary-foreground text-foreground hover:bg-primary-foreground/90"
                    >
                      View Details
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation Arrows */}
          <button
            onClick={prev}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-card/80 backdrop-blur-sm flex items-center justify-center hover:bg-card transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <button
            onClick={next}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-card/80 backdrop-blur-sm flex items-center justify-center hover:bg-card transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-foreground" />
          </button>

          {/* Dots */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
            {sponsoredProperties.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === current ? "w-6 bg-primary-foreground" : "w-1.5 bg-primary-foreground/40"
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
