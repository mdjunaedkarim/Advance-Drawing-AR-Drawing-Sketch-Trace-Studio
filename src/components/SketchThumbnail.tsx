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
        background: `linear-gradient(135deg, ${gradient[0]}15, ${gradient[1]}28)`,
      }}
    >
      <div
        className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-md animate-studio-float"
        style={{ background: `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})` }}
      >
        <svg className="w-6 h-6 fill-current text-white" viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/>
        </svg>
      </div>
      {src && !errored && (
        <div className="absolute inset-0 bg-white flex items-center justify-center">
          <img
            src={src}
            alt={label}
            loading="lazy"
            onError={() => setErrored(true)}
            className="w-full h-full object-contain p-1.5 transition-transform duration-300 group-hover:scale-105"
          />
        </div>
      )}
    </div>
  );
};
