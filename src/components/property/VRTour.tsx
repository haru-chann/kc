import { useEffect, useRef, useState } from "react";
import { Loader2, Maximize2 } from "lucide-react";
import { Viewer } from "@photo-sphere-viewer/core";
import "@photo-sphere-viewer/core/index.css";

export interface VRTourData {
  type: "panorama" | "youtube";
  url: string;
}

interface VRTourProps {
  vrTour: VRTourData;
}

// ----------------------------------------------------------------------
// 1. YouTube 360 Support
// ----------------------------------------------------------------------
function extractYouTubeId(url: string) {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
}

function YouTubeViewer({ url }: { url: string }) {
  const videoId = extractYouTubeId(url);

  if (!videoId) {
    return (
      <div className="w-full aspect-video flex items-center justify-center bg-muted text-destructive rounded-xl border border-destructive/20">
        <p className="font-medium">Invalid YouTube link provided.</p>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-video rounded-xl overflow-hidden shadow-xl border border-border">
      <iframe
        src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&rel=0`}
        className="absolute inset-0 w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        title="360 YouTube VR Tour"
      />
    </div>
  );
}

// ----------------------------------------------------------------------
// 2. Performance-Optimized WebGL Panorama Viewer (Photo Sphere Viewer)
// ----------------------------------------------------------------------
function PanoramaViewer({ url }: { url: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    if (!containerRef.current) return;

    try {
      const viewer = new Viewer({
        container: containerRef.current,
        panorama: url,
        navbar: ["zoom", "move", "fullscreen"],
        defaultZoomLvl: 0,
        touchmoveTwoFingers: true,
        mousewheelCtrlKey: true,
      });

      viewer.addEventListener("ready", () => {
        if (isMounted) setLoading(false);
      }, { once: true });

      viewerRef.current = viewer;
    } catch (err) {
      console.error("VR Viewer failed to initialize:", err);
      if (isMounted) {
        setError(true);
        setLoading(false);
      }
    }

    // CLEANUP: Prevent WebGL contextual memory leaks
    return () => {
      isMounted = false;
      if (viewerRef.current) {
        try {
          viewerRef.current.destroy();
        } catch (e) {
          console.error("VR Viewer cleanup error:", e);
        }
        viewerRef.current = null;
      }
    };
  }, [url]);

  const toggleFullscreen = () => {
    if (viewerRef.current) {
      viewerRef.current.toggleFullscreen();
      setIsFullscreen(!isFullscreen);
    }
  };

  return (
    <div
      className={`relative w-full aspect-video rounded-xl overflow-hidden bg-black shadow-xl border border-border group ${
        isFullscreen ? "fixed inset-0 z-50 rounded-none aspect-auto" : ""
      }`}
    >
      {loading && !error && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 text-white backdrop-blur-sm">
          <Loader2 className="w-10 h-10 animate-spin mb-4 text-primary" />
          <p className="text-sm font-semibold tracking-wide uppercase">
            Initializing WebGL VR Engine...
          </p>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-muted text-destructive border border-destructive/20">
          <p className="font-semibold text-lg">VR Engine Failed to Load</p>
          <p className="text-sm opacity-80 mt-1">
            Please try reloading the page or check your connection.
          </p>
        </div>
      )}

      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing focus:outline-none"
      />

      {!loading && !error && (
        <div className="absolute top-4 right-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={toggleFullscreen}
            className="p-3 bg-black/50 hover:bg-black/80 text-white rounded-full backdrop-blur-md transition-all shadow-xl"
            title="Toggle Fullscreen"
          >
            <Maximize2 className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// 3. Unified VR Tour Component
// ----------------------------------------------------------------------
export function VRTour({ vrTour }: VRTourProps) {
  if (!vrTour || !vrTour.url) return null;

  if (vrTour.type === "youtube") {
    return <YouTubeViewer url={vrTour.url} />;
  }

  if (vrTour.type === "panorama") {
    return <PanoramaViewer url={vrTour.url} />;
  }

  return null;
}
