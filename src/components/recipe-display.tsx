
'use client';

import Image from 'next/image';
import type { GetRecipeDetailsOutput } from '@/ai/schemas/recipe-details';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { CookingPot, Utensils, Clock, Bookmark, Loader2 } from 'lucide-react';
import { VoiceControl } from './voice-control';
import { UnsplashImage } from './unsplash-image';
import { Button } from './ui/button';

type RecipeDisplayProps = {
  recipe?: GetRecipeDetailsOutput;
  image?: string;
  imageHint?: string;
  isLoading: boolean;
  onSave?: () => void;
  isSaving?: boolean;
  isLoggedIn?: boolean;
};

const getStepsArray = (text: string | undefined): string[] => {
    if (!text) return [];
    return text
        .split('\n')
        .map((item) => item.trim().replace(/^\d+\.\s*/, ''))
        .filter(Boolean);
};

export function RecipeDisplay({ recipe, image, imageHint, isLoading, onSave, isSaving, isLoggedIn }: RecipeDisplayProps) {
  if (isLoading) {
    return <RecipeSkeleton />;
  }
  
  const finalImageSrc = image || `https://picsum.photos/seed/${encodeURIComponent(recipe?.recipeName || 'recipe')}/1024/768`;
  const finalImageHint = imageHint || recipe?.recipeName || 'recipe';

  if (!recipe) {
    return (
      <Card className="flex flex-col items-center justify-center text-center p-10 h-full bg-muted">
        <CookingPot className="w-16 h-16 text-muted-foreground mb-4" />
        <CardHeader>
          <CardTitle>Your Recipe Awaits</CardTitle>
          <CardDescription>
            Enter some ingredients to get started.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }
  
  const steps = getStepsArray(recipe.instructions);
  const ingredientsList = recipe.ingredients?.split('\n').filter(Boolean) || [];

  return (
    <Card className="overflow-hidden shadow-xl border">
      <div className="relative w-full h-80">
        <UnsplashImage
          hint={finalImageHint}
          alt={recipe.recipeName}
          fill
          className="object-cover"
        />
         <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
      </div>
      <CardHeader className="pt-4">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-3xl text-primary">
              {recipe.recipeName}
            </CardTitle>
            {recipe.nutritionalInformation && (
              <CardDescription className="text-base text-muted-foreground mt-2">{recipe.nutritionalInformation}</CardDescription>
            )}
          </div>
           {isLoggedIn && onSave && (
              <Button onClick={onSave} disabled={isSaving} className="gap-2">
                {isSaving ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                    <Bookmark className="w-5 h-5" />
                )}
                <span>{isSaving ? 'Saving...' : 'Save Recipe'}</span>
            </Button>
           )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
          {recipe.prepTime && (
            <div className="flex items-center gap-2">
              <Utensils className="w-5 h-5 text-secondary" />
              <div>
                <p className="font-semibold">Prep Time</p>
                <p className="text-muted-foreground">{recipe.prepTime}</p>
              </div>
            </div>
          )}
          {recipe.cookTime && (
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-secondary" />
              <div>
                <p className="font-semibold">Cook Time</p>
                <p className="text-muted-foreground">{recipe.cookTime}</p>
              </div>
            </div>
          )}
        </div>
        <Separator className="my-6" />
        <div>
          <h3 className="font-bold text-xl mb-4 text-foreground">Ingredients</h3>
          <div className="prose prose-sm max-w-none text-muted-foreground">
             <ul className="list-disc list-outside space-y-2 pl-5">
              {ingredientsList.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <Separator className="my-6" />
        <div>
          <h3 className="font-bold text-xl mb-4 text-foreground">Instructions</h3>
          <VoiceControl steps={steps} />
        </div>
      </CardContent>
    </Card>
  );
}

function RecipeSkeleton() {
  return (
    <Card className="w-full max-w-4xl">
      <Skeleton className="w-full h-80" />
      <CardHeader>
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-10 w-3/4" />
        </div>
        <Separator />
        <div className="space-y-2">
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-full" />
        </div>
        <Separator />
        <div className="space-y-2">
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-full" />
        </div>
      </CardContent>
    </Card>
  );
}
