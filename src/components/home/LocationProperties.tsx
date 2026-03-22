import { Link } from "react-router-dom";
import { MapPin, ArrowRight, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

interface LocationData {
  name: string;
  image: string;
  propertyCount: number;
  avgPrice: string;
  trending: boolean;
  href: string;
}

const locations: LocationData[] = [
  {
    name: "Bandra West",
    image: "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=600&q=80",
    propertyCount: 45,
    avgPrice: "₹2.5 Cr",
    trending: true,
    href: "/listings?q=Bandra",
  },
  {
    name: "Andheri East",
    image: "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600&q=80",
    propertyCount: 78,
    avgPrice: "₹1.2 Cr",
    trending: false,
    href: "/listings?q=Andheri",
  },
  {
    name: "Powai",
    image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&q=80",
    propertyCount: 52,
    avgPrice: "₹1.8 Cr",
    trending: true,
    href: "/listings?q=Powai",
  },
  {
    name: "Worli",
    image: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=600&q=80",
    propertyCount: 31,
    avgPrice: "₹4.2 Cr",
    trending: true,
    href: "/listings?q=Worli",
  },
  {
    name: "Navi Mumbai",
    image: "https://images.unsplash.com/photo-1464938050520-ef2571e0d6e3?w=600&q=80",
    propertyCount: 94,
    avgPrice: "₹85 Lac",
    trending: false,
    href: "/listings?q=Navi+Mumbai",
  },
  {
    name: "Lonavala",
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&q=80",
    propertyCount: 28,
    avgPrice: "₹1.5 Cr",
    trending: false,
    href: "/listings?q=Lonavala",
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
};

export function LocationProperties() {
  return (
    <section className="py-16 md:py-24 bg-background">
      <div className="container">
        <motion.div
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <div>
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="w-5 h-5 text-primary" />
              <span className="text-sm font-semibold text-primary uppercase tracking-wider">
                Popular Locations
              </span>
            </div>
            <h2 className="section-heading mb-2">Properties Near You</h2>
            <p className="text-muted-foreground">
              Explore top localities with the best investment potential
            </p>
          </div>
          <Link
            to="/listings"
            className="inline-flex items-center gap-1 text-primary font-medium hover:underline"
          >
            View all locations
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
        >
          {locations.map((loc) => (
            <motion.div key={loc.name} variants={itemVariants}>
              <Link
                to={loc.href}
                className="property-card group block overflow-hidden"
              >
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={loc.image}
                    alt={loc.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 to-transparent" />

                  {loc.trending && (
                    <span className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 bg-accent text-accent-foreground text-xs font-bold rounded-full">
                      <TrendingUp className="w-3 h-3" />
                      Trending
                    </span>
                  )}

                  <div className="absolute bottom-3 left-3 right-3">
                    <h3 className="text-lg font-bold text-primary-foreground">
                      {loc.name}
                    </h3>
                  </div>
                </div>

                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{loc.propertyCount} Properties</span>
                    <span className="text-foreground font-semibold">
                      Avg. {loc.avgPrice}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
