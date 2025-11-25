
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { getUnsplashImageAction } from '@/lib/actions';
import { Skeleton } from './ui/skeleton';
import { cn } from '@/lib/utils';
import { UnsplashImage } from './unsplash-image';

const imageHints = [
  'gourmet pizza',
  'fresh pasta making',
  'vibrant salad bowl',
  'sizzling steak grill',
  'artisan bread loaf',
  'colorful fruit tart'
];

const SLIDE_INTERVAL = 7000; // 7 seconds

export function HeroImageSlideshow() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % imageHints.length);
    }, SLIDE_INTERVAL);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-muted">
      {imageHints.map((hint, index) => (
        <div
          key={hint}
          className={cn(
            'absolute inset-0 w-full h-full transition-opacity duration-2000 ease-in-out',
            index === currentIndex ? 'opacity-100' : 'opacity-0'
          )}
          style={{ transitionDuration: '2000ms' }}
        >
          <UnsplashImage
            hint={hint}
            alt={`Background image of ${hint}`}
            fill
            className="object-cover"
            priority={index === 0} // Add priority to the first image
          />
        </div>
      ))}
    </div>
  );
}
