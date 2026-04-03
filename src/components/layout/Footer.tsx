import { Link } from "react-router-dom";
import { Phone, Mail, MapPin } from "lucide-react";
import { motion } from "framer-motion";
import { db } from "@/lib/firebase";
import { doc, getDoc, getDocFromCache } from "firebase/firestore";
import { useQuery } from "@tanstack/react-query";
const footerLinks = {
  properties: [
    { label: "Residential", href: "/listings?category=residential" },
    { label: "Commercial", href: "/listings?category=commercial" },
    { label: "Land & Plots", href: "/listings?category=land" },
    { label: "Luxury Homes", href: "/listings?category=luxury" },
    { label: "Rentals", href: "/listings?type=rent" },
  ],
  company: [
    { label: "About Us", href: "/about" },
    { label: "Contact", href: "/contact" },
    { label: "List Property", href: "/list-property" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
  ],
};

export function Footer() {
  const fallbackSettings = {
    email: "info@kcassociates.in",
    phone: "+91 98765 43210",
    address: "123 Real Estate Avenue, Mumbai, MH 400001"
  };

  const { data: settings = fallbackSettings } = useQuery({
    queryKey: ["site_settings", "global"],
    staleTime: 1000 * 60 * 60 * 24, // 24 hours cache (rarely changes)
    queryFn: async () => {
      const docRef = doc(db, "site_settings", "global");
      try {
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          return docSnap.data() as typeof fallbackSettings;
        }
      } catch (error) {
        console.warn("Footer settings fetch offline, falling back to cache...");
        try {
          const cacheSnap = await getDocFromCache(docRef);
          if (cacheSnap.exists()) {
            return cacheSnap.data() as typeof fallbackSettings;
          }
        } catch (cacheError) {}
      }
      return fallbackSettings;
    }
  });

  return (
    <footer className="relative bg-foreground text-primary-foreground overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/0 via-primary/50 to-primary/0" />
      <div className="container py-16 md:py-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 md:gap-12">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-xl">KC</span>
              </div>
              <span className="font-bold text-xl">Associates</span>
            </Link>
            <p className="text-primary-foreground/70 text-sm leading-relaxed">
              Your trusted partner in real estate. We help you find your dream property 
              with VR tours, transparent pricing, and expert guidance.
            </p>
          </div>

          {/* Properties */}
          <div>
            <h4 className="font-semibold mb-4">Properties</h4>
            <ul className="space-y-2">
              {footerLinks.properties.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-primary-foreground/70 hover:text-primary-foreground transition-colors text-sm">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold mb-4">Company</h4>
            <ul className="space-y-2">
              {footerLinks.company.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-primary-foreground/70 hover:text-primary-foreground transition-colors text-sm">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold mb-4">Contact Us</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-sm text-primary-foreground/70">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-center gap-3 text-sm text-primary-foreground/70">
                <Phone className="w-4 h-4 flex-shrink-0" />
                <a href={`tel:${settings.phone.replace(/[^0-9+]/g, '')}`} className="hover:text-primary-foreground">{settings.phone}</a>
              </li>
              <li className="flex items-center gap-3 text-sm text-primary-foreground/70">
                <Mail className="w-4 h-4 flex-shrink-0" />
                <a href={`mailto:${settings.email}`} className="hover:text-primary-foreground">{settings.email}</a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-16 pt-8 border-t border-primary-foreground/10 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-sm text-primary-foreground/60 text-center md:text-left order-2 md:order-1">
            © {new Date().getFullYear()} KC Associates. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 order-1 md:order-2">
            {footerLinks.legal.map((link) => (
              <Link key={link.href} to={link.href} className="text-sm text-primary-foreground/60 hover:text-primary-foreground transition-colors font-medium whitespace-nowrap">
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
