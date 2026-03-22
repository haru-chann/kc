import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PropertyCard, Property } from "@/components/property/PropertyCard";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useQuery } from "@tanstack/react-query";

export function FeaturedProperties() {
  const { data: properties = [], isLoading } = useQuery({
    queryKey: ["properties", "featured"],
    queryFn: async () => {
      const q = query(
        collection(db, "properties"), 
        where("status", "==", "approved"),
        where("sponsored", "==", true)
      );
      const snapshot = await getDocs(q);
      let fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      fetched.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      return fetched.slice(0, 6) as Property[];
    }
  });

  if (isLoading) {
    return (
      <section className="py-16 bg-muted">
        <div className="container text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      </section>
    );
  }

  if (properties.length === 0) return null;

  return (
    <section className="py-16 md:py-24 bg-muted">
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
              <span className="w-10 h-0.5 bg-primary" />
              <span className="text-primary font-bold tracking-wider uppercase text-sm">Premium Selection</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-2 italic">Featured Properties</h2>
            <p className="text-muted-foreground">Handpicked premium properties for your dream lifestyle</p>
          </div>
          <Link to="/listings">
            <Button variant="outline" className="group border-primary text-primary hover:bg-primary hover:text-white transition-all">
              Explore All
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {properties.map((property, index) => (
            <motion.div
              key={property.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <PropertyCard property={property} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
