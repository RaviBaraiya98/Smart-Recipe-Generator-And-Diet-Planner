"use client";

import { HeroImageSlideshow } from '@/components/hero-image-slideshow';
import { HeroSearchForm } from '@/components/hero-search-form';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

export function HeroSection() {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const subRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const handler = () => {
      const y = window.scrollY;
      const translate = Math.min(y * 0.1, 30);
      if (titleRef.current) titleRef.current.style.transform = `translateY(${translate}px)`;
      if (subRef.current) subRef.current.style.transform = `translateY(${translate * 1.2}px)`;
    };
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <section className="relative w-full h-[calc(100vh-5rem)] flex items-center justify-center text-center overflow-hidden">
      <HeroImageSlideshow />
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/60 z-10" />
      <div className="container px-4 md:px-6 animate-fade-in-up space-y-8 z-20">
        <div>
          <h1 ref={titleRef} className="text-5xl font-bold tracking-tighter sm:text-6xl md:text-7xl text-white [text-shadow:2px_2px_8px_rgba(0,0,0,0.6)] will-change-transform">
            Find your next favorite recipe
          </h1>
          <p ref={subRef} className="max-w-[800px] mx-auto text-lg md:text-xl text-white/80 mt-4 [text-shadow:1px_1px_4px_rgba(0,0,0,0.5)] will-change-transform">
            What are you craving today? Let our chef find the perfect dish for
            you.
          </p>
        </div>

        <HeroSearchForm />

        <div className="flex justify-center gap-4">
          <Button
            asChild
            size="lg"
            className="rounded-full px-8 py-3 text-lg font-semibold bg-primary/90 backdrop-blur-sm hover:bg-primary shadow-xl hover:shadow-primary/40"
          >
            <Link href="/generate">Generate with AI</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="secondary"
            className="rounded-full px-8 py-3 text-lg font-semibold bg-secondary/90 backdrop-blur-sm hover:bg-secondary shadow-xl"
          >
            <Link href="#features">Explore Features</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
