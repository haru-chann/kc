import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface SkeletonCardProps {
  className?: string;
}

export function SkeletonCard({ className }: SkeletonCardProps) {
  return (
    <div className={cn("bg-card rounded-2xl overflow-hidden border border-border/50", className)}>
      {/* Image Placeholder */}
      <Skeleton className="w-full aspect-[4/3] rounded-none" />
      
      <div className="p-5">
        {/* Title Placeholder */}
        <Skeleton className="h-6 w-3/4 mb-4" />
        
        {/* Location Placeholder */}
        <div className="flex items-center gap-2 mb-6">
          <Skeleton className="w-4 h-4 rounded-full" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        
        {/* Footer Metrics Placeholder */}
        <div className="flex items-center gap-4 pt-4 border-t border-border/50">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </>
  );
}
