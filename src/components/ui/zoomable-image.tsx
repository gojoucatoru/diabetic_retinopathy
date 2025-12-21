
'use client';

import { useState, useRef, MouseEvent } from 'react';
import Image from 'next/image';
import { Plus, Minus, Search } from 'lucide-react';

interface ZoomableImageProps {
  src: string;
  alt: string;
}

export function ZoomableImage({ src, alt }: ZoomableImageProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const imageRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleZoomIn = () => {
    setScale((prevScale) => Math.min(prevScale * 1.2, 5));
  };

  const handleZoomOut = () => {
    setScale((prevScale) => {
        const newScale = Math.max(prevScale / 1.2, 1);
        if (newScale <= 1) {
            setPosition({ x: 0, y: 0 });
        }
        return newScale;
    });
  };
  
  const handleReset = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (scale > 1) {
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      e.currentTarget.style.cursor = 'grabbing';
    }
  };

  const handleMouseUp = (e: MouseEvent<HTMLDivElement>) => {
    setIsDragging(false);
    e.currentTarget.style.cursor = 'grab';
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (isDragging && imageRef.current) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      setPosition((prevPos) => ({
        x: prevPos.x + dx,
        y: prevPos.y + dy,
      }));
      setDragStart({ x: e.clientX, y: e.clientY });
    }
  };
  
  const handleMouseLeave = (e: MouseEvent<HTMLDivElement>) => {
      if (isDragging) {
          setIsDragging(false);
          e.currentTarget.style.cursor = 'grab';
      }
  };

  return (
    <div className="relative w-full h-full overflow-hidden border-2 border-gray-200 rounded-lg bg-gray-100">
      <div
        ref={imageRef}
        className="w-full h-full"
        style={{
          transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
          cursor: scale > 1 ? 'grab' : 'default',
          transition: isDragging ? 'none' : 'transform 0.1s ease-out',
        }}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div className="relative w-full h-full">
            <Image
                src={src}
                alt={alt}
                layout="fill"
                objectFit="contain"
            />
        </div>
      </div>

      <div className="absolute top-2 right-2 flex flex-col gap-2 z-10">
        <button onClick={handleZoomIn} className="p-2 bg-black/50 text-white rounded-full hover:bg-black/80 transition-colors">
          <Plus className="w-4 h-4" />
        </button>
        <button onClick={handleZoomOut} className="p-2 bg-black/50 text-white rounded-full hover:bg-black/80 transition-colors">
          <Minus className="w-4 h-4" />
        </button>
        <button onClick={handleReset} className="p-2 bg-black/50 text-white rounded-full hover:bg-black/80 transition-colors">
            <Search className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
