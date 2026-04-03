import { useState, useRef, useEffect, memo } from "react";
import { ChevronLeft, ChevronRight, Video, Building } from "lucide-react";
import { cn } from "@/lib/utils";

interface MediaCarouselProps {
  media: (string | File)[]; // Supports raw string URLs or File objects for local previews
  className?: string;
  autoSlide?: boolean;
}

export const MediaCarousel = memo(function MediaCarousel({ media, className, autoSlide = false }: MediaCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  const getMediaInfo = (item: string | File) => {
    const isVid = item instanceof File 
      ? item.type.startsWith("video/")
      : (typeof item === "string" ? item.toLowerCase().match(/\.(mp4|mov|webm|video)/) : false);
    
    const url = item instanceof File ? URL.createObjectURL(item) : item;
    return { isVid, url };
  };

  const handleImageError = (index: number) => {
    setImageErrors((prev) => ({ ...prev, [index]: true }));
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (!media || media.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % media.length);
  };

  const handlePrev = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (!media || media.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + media.length) % media.length);
  };

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.style.transform = `translateX(-${currentIndex * 100}%)`;
  }, [currentIndex]);

  if (!media || media.length === 0) {
    return (
      <div className={cn("w-full h-full bg-muted flex items-center justify-center", className)}>
        <span className="text-muted-foreground text-sm font-medium">No media available</span>
      </div>
    );
  }

  return (
    <div className={cn("relative w-full h-full overflow-hidden group/carousel", className)}>
      {/* Track */}
      <div 
        ref={containerRef}
        className="w-full h-full flex transition-transform duration-500 ease-out will-change-transform"
      >
        {media.map((item, index) => {
          const { isVid, url } = getMediaInfo(item);
          const hasError = imageErrors[index];
          
          return (
            <div key={index} className="w-full h-full flex-shrink-0 relative overflow-hidden">
              {isVid ? (
                <video 
                  src={url as string} 
                  autoPlay 
                  muted 
                  loop 
                  playsInline
                  className="w-full h-full object-contain bg-black/5" 
                />
              ) : hasError ? (
                <div className="w-full h-full bg-muted flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-muted-foreground/5 flex items-center justify-center mb-3">
                    <Building className="w-8 h-8 text-muted-foreground/20" />
                  </div>
                  <p className="text-[10px] font-black underline underline-offset-4 decoration-muted-foreground/20 text-muted-foreground/40 uppercase tracking-widest">Image unavailable</p>
                </div>
              ) : (
                <img 
                  src={url as string} 
                  alt={`Media ${index + 1}`} 
                  onError={() => handleImageError(index)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000 ease-in-out" 
                  loading="lazy" 
                />
              )}
              {isVid && (
                <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-md backdrop-blur-sm z-10">
                  <Video className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Controls */}
      {media.length > 1 && (
        <>
          <button
            onClick={handlePrev}
            className="absolute top-1/2 left-2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-black/20 hover:bg-black/50 text-white rounded-full opacity-0 group-hover/carousel:opacity-100 transition-all z-20"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={handleNext}
            className="absolute top-1/2 right-2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-black/20 hover:bg-black/50 text-white rounded-full opacity-0 group-hover/carousel:opacity-100 transition-all z-20"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Indicators */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
            {media.map((_, i) => (
              <div
                key={i}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === currentIndex ? "w-4 bg-white shadow-sm" : "w-1.5 bg-white/50"
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
});
