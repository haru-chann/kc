import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, Phone, User, Heart, LogOut, LayoutDashboard, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NotificationInbox } from "./NotificationInbox";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Explore Properties", href: "/listings" },
  { label: "About Us", href: "/about" },
  { label: "List Property", href: "/list-property" },
];

export function Navbar() {
  const { user, userData, isAdmin, signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";

  // Auto-close menu on path change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(window.scrollY > 50);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const showSolid = !isHome || scrolled || isOpen;

  return (
    <motion.header
      initial={{ y: -80 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        showSolid
          ? "bg-card/95 backdrop-blur-lg border-b border-border shadow-sm"
          : "bg-transparent"
      )}
    >
      <div className="container">
        <nav className="flex items-center justify-between h-16 md:h-18">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <motion.div 
              className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="text-primary-foreground font-bold text-xl">KC</span>
            </motion.div>
            <span className={cn(
              "font-bold text-xl hidden sm:block transition-colors",
              showSolid ? "text-foreground" : "text-primary-foreground"
            )}>
              Associates
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => {
              const isActive = link.href === "/" ? location.pathname === "/" : location.pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  to={link.href}
                  className={cn(
                    "font-medium transition-colors relative py-1",
                    isActive
                      ? (showSolid ? "text-primary font-bold" : "text-primary-foreground font-bold underline decoration-accent decoration-2 underline-offset-8")
                      : (showSolid ? "text-muted-foreground hover:text-primary" : "text-primary-foreground/90 hover:text-primary-foreground"),
                    "after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-primary after:scale-x-0 after:origin-right after:transition-transform hover:after:scale-x-100 hover:after:origin-left",
                    isActive && "after:scale-x-100 after:origin-left"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-4">
            <Link 
              to="/contact" 
              className={cn(
                "flex items-center gap-2 text-sm font-medium transition-colors",
                showSolid ? "text-muted-foreground hover:text-foreground" : "text-primary-foreground/90 hover:text-primary-foreground"
              )}
            >
              <Phone className="w-4 h-4" />
              <span>Contact</span>
            </Link>
            
            {user && (
              <NotificationInbox showSolid={showSolid} />
            )}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10 border-2 border-primary shadow-sm bg-primary/10">
                      <AvatarImage src={user.photoURL || ""} alt={userData?.name || user.displayName || "User"} className="object-cover" />
                      <AvatarFallback className="bg-primary text-white font-bold">
                        {(userData?.name || user.displayName || user.email || "U").charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-bold leading-none">{userData?.name || user.displayName || "User"}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile" className="cursor-pointer flex items-center">
                      <User className="mr-2 h-4 w-4" />
                      <span>My Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/saved" className="cursor-pointer flex items-center">
                      <Heart className="mr-2 h-4 w-4" />
                      <span>Saved Properties</span>
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link to="/admin" className="cursor-pointer flex items-center text-primary font-medium">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        <span>Admin Dashboard</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="cursor-pointer text-destructive focus:text-destructive" onClick={() => signOut()}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Link to="/saved">
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className={cn(
                      !showSolid && "text-primary-foreground hover:bg-primary-foreground/10"
                    )}
                  >
                    <Heart className="w-5 h-5" />
                  </Button>
                </Link>
                <Link to="/auth/login">
                  <Button 
                    variant={showSolid ? "default" : "secondary"}
                    className={cn(
                      !showSolid && "bg-primary-foreground text-primary hover:bg-primary-foreground/90"
                    )}
                  >
                    <User className="w-4 h-4 mr-2" />
                    Login
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center gap-3">
            {user && <NotificationInbox showSolid={showSolid} />}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className={cn(
                "w-11 h-11 flex items-center justify-center rounded-xl transition-all duration-300",
                showSolid
                  ? "text-foreground hover:bg-muted"
                  : "text-primary-foreground hover:bg-primary-foreground/10",
                isOpen && "bg-primary/10 text-primary rotate-90"
              )}
              aria-label={isOpen ? "Close menu" : "Open menu"}
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {isOpen && (
            <motion.div 
              className="lg:hidden fixed top-[72px] right-4 left-4 sm:left-auto sm:w-[280px] bg-card border border-border shadow-2xl rounded-3xl overflow-hidden z-[100] max-h-[calc(100vh-100px)] flex flex-col"
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <div className="flex flex-col overflow-y-auto">
                {/* User Profile Info - Google Style */}
                {user && (
                  <div className="px-6 py-5 bg-muted/20 border-b border-border">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12 border-2 border-primary/10 bg-primary/5">
                        <AvatarImage src={user.photoURL || ""} className="object-cover" />
                        <AvatarFallback className="bg-primary text-white font-bold text-lg">
                          {(userData?.name || user.displayName || user.email || "U").charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col overflow-hidden">
                        <p className="text-sm font-black text-foreground leading-tight truncate">{userData?.name || user.displayName || "User"}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Main Nav Links - Floating List */}
                <div className="p-3 space-y-1">
                  {navLinks.map((link) => {
                    const isActive = location.pathname === link.href || (link.href !== "/" && location.pathname.startsWith(link.href));
                    return (
                      <Link
                        key={link.href}
                        to={link.href}
                        className={cn(
                          "flex items-center px-4 py-3 rounded-2xl transition-all duration-200 text-sm font-medium",
                          isActive
                            ? "bg-blue-600/10 text-blue-600 border border-blue-600/10 font-bold"
                            : "text-foreground hover:bg-muted"
                        )}
                      >
                        {link.label}
                      </Link>
                    );
                  })}
                </div>

                <div className="h-px bg-border mx-6 opacity-30" />

                {/* Account Links */}
                <div className="p-3 space-y-1">
                  <Link
                    to="/contact"
                    className="flex items-center px-4 py-3 rounded-2xl text-sm font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    Contact Us
                  </Link>
                  <Link
                    to="/saved"
                    className="flex items-center px-4 py-3 rounded-2xl text-sm font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    Saved Properties
                  </Link>
                  {user && (
                    <>
                      <Link to="/profile" className="flex items-center px-4 py-3 rounded-2xl text-sm font-medium text-foreground hover:bg-muted transition-colors">
                        My Profile
                      </Link>
                      {isAdmin && (
                        <Link to="/admin" className="flex items-center px-4 py-3 rounded-2xl text-sm font-bold text-blue-600 hover:bg-blue-600/5 transition-colors">
                          Admin Panel
                        </Link>
                      )}
                    </>
                  )}
                </div>

                {/* Footer Section */}
                <div className="p-4 mt-auto border-t border-border bg-muted/10">
                  {user ? (
                    <Button 
                      variant="outline" 
                      className="w-full h-11 rounded-2xl font-bold border-destructive/20 text-destructive hover:bg-destructive/5 gap-2 transition-all" 
                      onClick={() => signOut()}
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </Button>
                  ) : (
                    <Link to="/auth/login">
                      <Button className="w-full h-11 rounded-2xl font-bold shadow-lg shadow-primary/20 flex items-center justify-center gap-2">
                        <User className="w-4 h-4" />
                        Log in / Register
                      </Button>
                    </Link>
                  )}
                  <p className="text-center text-[9px] text-muted-foreground mt-3 font-medium opacity-50 uppercase tracking-tighter">KC Estates Hub © 2026</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
