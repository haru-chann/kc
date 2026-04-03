import { Property } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Building2, 
  MapPin, 
  IndianRupee, 
  Eye, 
  Edit3, 
  Trash2, 
  ChevronRight,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface PropertyBarItemProps {
  property: Property;
  onDelete: (property: Property) => void;
  onEdit: (property: Property) => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

export function PropertyBarItem({ 
  property, 
  onDelete, 
  onEdit, 
  isExpanded,
  onToggleExpand 
}: PropertyBarItemProps) {
  
  const statusConfig = {
    pending: { color: "bg-amber-100 text-amber-700 border-amber-200", icon: Clock, label: "Pending Approval" },
    approved: { color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle2, label: "Live & Active" },
    rejected: { color: "bg-rose-100 text-rose-700 border-rose-200", icon: XCircle, label: "Rejected" },
    deleted: { color: "bg-slate-100 text-slate-700 border-slate-200", icon: Trash2, label: "Deleted" },
  };

  const status = statusConfig[property.status] || statusConfig.pending;
  const StatusIcon = status.icon;

  const formatPrice = (price: number) => {
    if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
    if (price >= 100000) return `₹${(price / 100000).toFixed(2)} Lac`;
    return `₹${price.toLocaleString("en-IN")}`;
  };

  return (
    <div className={cn(
      "group relative bg-card border border-border rounded-3xl overflow-hidden transition-all duration-300",
      isExpanded ? "ring-2 ring-primary shadow-2xl scale-[1.02] z-10" : "hover:shadow-lg hover:border-primary/20"
    )}>
      {/* Main Bar */}
      <div 
        className="flex flex-col sm:flex-row items-center gap-4 p-4 lg:p-5 cursor-pointer"
        onClick={onToggleExpand}
      >
        {/* Thumbnail */}
        <div className="relative w-full sm:w-24 lg:w-32 aspect-[4/3] sm:aspect-square rounded-2xl overflow-hidden bg-muted shrink-0">
          <img 
            src={property.thumbnail || (property.images && property.images[0])} 
            alt={property.title} 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          {property.sponsored && (
            <div className="absolute top-2 left-2 bg-primary/90 text-white text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter backdrop-blur-md">
              Featured
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-grow min-w-0 space-y-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
            <Badge variant="outline" className={cn("text-[10px] uppercase font-black px-2 py-0.5 rounded-full", status.color)}>
              <StatusIcon className="w-3 h-3 mr-1" />
              {status.label}
            </Badge>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              {property.propertyType}
            </span>
          </div>
          
          <h3 className="text-lg font-black text-foreground truncate transition-colors">
            {property.title}
          </h3>
          
          <div className="flex items-center justify-center sm:justify-start gap-1 text-muted-foreground text-sm font-medium">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            <span className="truncate">{property.city}, {property.state}</span>
          </div>
        </div>

        {/* Price & Toggle */}
        <div className="flex items-center gap-6 sm:ml-auto">
          <div className="text-right hidden sm:block">
            <div className="flex items-center justify-end text-foreground font-black text-xl">
              <IndianRupee className="w-4 h-4 mr-0.5 text-primary" />
              {formatPrice(property.price)}
            </div>
            <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">
              For {property.priceType}
            </p>
          </div>
          
          <div className={cn(
            "w-10 h-10 rounded-full bg-primary/5 flex items-center justify-center text-primary transition-transform duration-300",
            isExpanded ? "rotate-90 bg-primary text-white" : "group-hover:bg-primary group-hover:text-white"
          )}>
            <ChevronRight className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Expanded Actions Panel */}
      <div className={cn(
        "grid transition-all duration-300 ease-in-out border-t border-border bg-muted/30",
        isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
      )}>
        <div className="overflow-hidden">
          <div className="p-6 space-y-6">
            {/* Rejection Alert */}
            {property.status === "rejected" && property.rejectionReason && (
              <div className="flex gap-3 p-4 bg-rose-50 border border-rose-100 rounded-2xl">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <div className="space-y-1">
                  <p className="text-xs font-black uppercase text-rose-600 tracking-widest">Rejection Feedback</p>
                  <p className="text-sm font-medium text-rose-800 leading-relaxed italic">"{property.rejectionReason}"</p>
                </div>
              </div>
            )}

            {/* Stats / Quick Info */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
               {[
                 { label: "Listed On", value: new Date(property.createdAt).toLocaleDateString() },
                 { label: "Total Area", value: `${property.area} sq.ft` },
                 { label: "Views", value: "Upcoming feature" },
                 { label: "Leads", value: "Upcoming feature" }
               ].map((stat, i) => (
                 <div key={i} className="p-3 bg-white border border-border/50 rounded-xl shadow-sm">
                   <p className="text-[9px] font-black text-muted-foreground uppercase tracking-wider mb-1">{stat.label}</p>
                   <p className="text-sm font-bold text-foreground">{stat.value}</p>
                 </div>
               ))}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <Link to={`/listing/${property.id}`} className="flex-1 min-w-[140px]">
                <Button variant="outline" className="w-full rounded-xl h-12 font-bold gap-2 hover:bg-primary hover:text-white transition-all">
                  <Eye className="w-4 h-4" />
                  View Live
                </Button>
              </Link>
              <Button 
                onClick={() => onEdit(property)}
                className="flex-1 min-w-[140px] rounded-xl h-12 font-bold gap-2 bg-primary text-white shadow-lg shadow-primary/20"
              >
                <Edit3 className="w-4 h-4" />
                Edit Listing
              </Button>
              <Button 
                variant="destructive"
                onClick={() => onDelete(property)}
                className="flex-1 min-w-[140px] rounded-xl h-12 font-bold gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete Permanently
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
