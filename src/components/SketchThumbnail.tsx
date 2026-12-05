import React, { useEffect, useState } from 'react';
import { getHomeCardPreview } from '../services/sketchSearch';

interface SketchThumbnailProps {
  queryOrChar: string;
  label: string;
  gradient?: [string, string];
  className?: string;
}

export const SketchThumbnail: React.FC<SketchThumbnailProps> = ({
  queryOrChar,
  label,
  gradient = ['#7C3AED', '#4F46E5'],
  className = '',
}) => {
  const [src, setSrc] = useState<string | null>(null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    let active = true;
    setErrored(false);
    getHomeCardPreview(queryOrChar).then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [queryOrChar]);

  const initial = (label.trim()[0] || 'A').toUpperCase();

  if (src && !errored) {
    return (
      <div className={`relative w-full h-full bg-white overflow-hidden flex items-center justify-center ${className}`}>
        <img
          src={src}
          alt={label}
          loading="lazy"
          onError={() => setErrored(true)}
          className="w-full h-full object-contain p-1.5 transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(135deg, ${gradient[0]}22, ${gradient[1]}38)`,
      }}
    >
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center font-display font-bold text-xl text-white shadow-md"
        style={{ background: `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})` }}
      >
        {initial}
      </div>
    </div>
  );
};
