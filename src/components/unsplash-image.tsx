
'use client';

import { useState, useEffect } from 'react';
import Image, { type ImageProps } from 'next/image';
import { getUnsplashImageAction } from '@/lib/actions';
import { Skeleton } from './ui/skeleton';
import { cn } from '@/lib/utils';

interface UnsplashImageProps extends Omit<ImageProps, 'src' | 'alt'> {
  hint: string;
  alt: string;
}

export function UnsplashImage({ hint, className, alt, ...props }: UnsplashImageProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadImage() {
      if (!hint) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const url = await getUnsplashImageAction(hint);
        if (isMounted) {
          setImageUrl(url);
        }
      } catch (error) {
        console.error(`Failed to load image for hint "${hint}":`, error);
        if (isMounted) {
          setImageUrl(null); // Explicitly set to null on error
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }
    loadImage();
    return () => { isMounted = false; };
  }, [hint]);

  if (isLoading) {
    const style = props.fill ? {} : { width: `${props.width}px`, height: `${props.height}px` };
    return <Skeleton className={cn('w-full h-full bg-muted/50', className)} style={style}/>;
  }

  const fallbackWidth = props.width || 600;
  const fallbackHeight = props.height || 400;
  const src = imageUrl || `https://picsum.photos/seed/${encodeURIComponent(hint)}/${fallbackWidth}/${fallbackHeight}`;

  return <Image src={src} alt={alt} className={className} {...props} />;
}
