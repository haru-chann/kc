import React from "react";

interface HighlightTextProps {
  text: string;
  match: string;
  className?: string;
  highlightClassName?: string;
}

export const HighlightText: React.FC<HighlightTextProps> = ({ 
  text, 
  match, 
  className = "",
  highlightClassName = "font-bold text-foreground" 
}) => {
  if (!match.trim()) return <span className={className}>{text}</span>;

  const parts = text.split(new RegExp(`(${match.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')})`, "gi"));

  return (
    <span className={className}>
      {parts.map((part, i) => 
        part.toLowerCase() === match.toLowerCase() ? (
          <span key={i} className={highlightClassName}>
            {part}
          </span>
        ) : (
          part
        )
      )}
    </span>
  );
};
