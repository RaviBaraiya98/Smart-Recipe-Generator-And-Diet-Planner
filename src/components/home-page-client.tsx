
'use client';

import { Card } from '@/components/ui/card';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import Link from 'next/link';
import { Button } from './ui/button';
import { UnsplashImage } from './unsplash-image';

type Testimonial = {
  quote: string;
  name: string;
  role: string;
  aiHint: string;
};

interface HomePageClientProps {
  testimonials: Testimonial[];
}

export function HomePageClient({ testimonials }: HomePageClientProps) {
  return (
    <>
      {/* Testimonials Section */}
      <section
        id="testimonials"
        className="w-full py-12 md:py-24 lg:py-32 bg-muted"
      >
        <div className="container px-4 md:px-6">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
              What Our Users Say
            </h2>
          </div>
          <Carousel
            opts={{
              align: 'start',
              loop: true,
            }}
            className="w-full max-w-4xl mx-auto"
          >
            <CarouselContent>
              {testimonials.map((testimonial, i) => (
                <CarouselItem key={i} className="md:basis-1/2">
                  <Card className="p-6 text-center h-full flex flex-col justify-center bg-background rounded-xl">
                    <UnsplashImage
                      hint={testimonial.aiHint}
                      alt={testimonial.name}
                      width={80}
                      height={80}
                      className="rounded-full mx-auto mb-4"
                    />
                    <p className="text-muted-foreground italic flex-grow">
                      "{testimonial.quote}"
                    </p>
                    <p className="font-semibold mt-4">{testimonial.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {testimonial.role}
                    </p>
                  </Card>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>
      </section>

      {/* About Section */}
      <section
        id="about"
        className="w-full py-12 md:py-24 lg:py-32 bg-background"
      >
        <div className="container px-4 md:px-6 grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-4">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">
              About CookQuick
            </h2>
            <p className="text-muted-foreground text-lg">
              CookQuick helps you cook smarter, plan healthier, and track your
              meals. Built with AI, ML, and Voice tech. Powered by Firebase &
              Google AI.
            </p>
            <Button asChild>
              <Link href="/about">Learn More</Link>
            </Button>
          </div>
          <div className="flex justify-center">
            <svg
              className="w-40 h-40 text-primary"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 8V4H8" />
              <rect x="4" y="4" width="16" height="16" rx="2" />
              <path d="M2 14h2" />
              <path d="M20 14h2" />
              <path d="M15 13v2a2 2 0 0 0 4 0v-2a2 2 0 0 0-4 0Z" />

              <path d="M9 13v-2a2 2 0 0 1 4 0v2a2 2 0 0 1-4 0Z" />
            </svg>
          </div>
        </div>
      </section>
    </>
  );
}
