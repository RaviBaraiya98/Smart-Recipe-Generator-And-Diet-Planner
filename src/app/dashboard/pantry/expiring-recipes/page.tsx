'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/use-auth';
import { generateRecipesFromExpiringAction } from '@/lib/actions';
import { AlertTriangle, ArrowLeft, ChefHat, Clock, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

interface ExpiringIngredient {
  name: string;
  daysUntilExpiry: number;
}

interface ExpiringRecipe {
  title: string;
  whyToCookNow: string;
  ingredients: string[];
  steps: string[];
  timeRequired: string;
  wasteReductionScore: string;
  nutritionSummary: string;
}

export default function ExpiringRecipesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [recipes, setRecipes] = useState<ExpiringRecipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/signin');
      return;
    }

    // Get expiring ingredients from URL params
    const expiringData = searchParams.get('ingredients');
    const availableData = searchParams.get('available');
    
    if (!expiringData) {
      setError('No expiring ingredients provided');
      setIsLoading(false);
      return;
    }

    // Parse the data
    let expiringIngredients: ExpiringIngredient[] = [];
    let availableIngredients: string[] = [];

    try {
      expiringIngredients = JSON.parse(decodeURIComponent(expiringData));
      if (availableData) {
        availableIngredients = JSON.parse(decodeURIComponent(availableData));
      }
    } catch (e) {
      setError('Invalid ingredient data');
      setIsLoading(false);
      return;
    }

    // Generate recipes with retry logic - always use available ingredients constraint
    const generateWithRetry = async (retryCount = 0): Promise<void> => {
      try {
        // Always pass available ingredients if we have them - recipes must only use available ingredients
        const result = await generateRecipesFromExpiringAction({
          expiringIngredients,
          availableIngredients: availableIngredients.length > 0 ? availableIngredients : undefined,
        });
        
        if (result && result.recipes && result.recipes.length > 0) {
          setRecipes(result.recipes);
          setIsLoading(false);
        } else if (retryCount < 2) {
          // Retry with same constraints (only available ingredients)
          console.log(`Retrying recipe generation with available ingredients only (attempt ${retryCount + 2})...`);
          setTimeout(() => generateWithRetry(retryCount + 1), 2000);
        } else {
          // If still no recipes after retries, show error
          setError('Unable to generate recipes with only your available ingredients. Try adding more ingredients to your pantry or check back later.');
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Error generating recipes:', err);
        if (retryCount < 2) {
          setTimeout(() => generateWithRetry(retryCount + 1), 2000);
        } else {
          setError('Failed to generate recipes with your available ingredients. Please try again later.');
          setIsLoading(false);
        }
      }
    };
    
    generateWithRetry();
  }, [loading, user, router, searchParams]);

  const handleRecipeClick = (recipe: ExpiringRecipe) => {
    // Get available ingredients from URL params
    const availableData = searchParams.get('available');
    let availableIngredients: string[] = [];
    
    if (availableData) {
      try {
        availableIngredients = JSON.parse(decodeURIComponent(availableData));
      } catch (e) {
        // Ignore parse errors
      }
    }
    
    // Store recipe data in sessionStorage for better fallback
    sessionStorage.setItem('recipe-data', JSON.stringify({
      title: recipe.title,
      ingredients: recipe.ingredients,
      steps: recipe.steps,
      timeRequired: recipe.timeRequired,
      nutritionSummary: recipe.nutritionSummary
    }));
    
    // Navigate to recipe detail page with available ingredients in URL
    const encodedTitle = encodeURIComponent(recipe.title);
    const encodedIngredients = availableIngredients.length > 0 
      ? `&ingredients=${encodeURIComponent(availableIngredients.join(', '))}`
      : '';
    router.push(`/recipe/${encodedTitle}${encodedIngredients ? '?' + encodedIngredients.substring(1) : ''}`);
  };

  if (loading || isLoading) {
    return (
      <div className="bg-muted/40 min-h-screen">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-6xl mx-auto space-y-6">
            <Skeleton className="h-12 w-64" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-6 w-3/4" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="bg-muted/40 min-h-screen">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <Link href="/dashboard/pantry">
                <Button variant="ghost" className="mb-4">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Kitchen
                </Button>
              </Link>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent">
                Recipes to Reduce Food Waste
              </h1>
              <p className="text-muted-foreground mt-2">
                Use your expiring ingredients before they go to waste
              </p>
            </div>
          </div>

          {/* Error State */}
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Recipes Grid */}
          {recipes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recipes.map((recipe, idx) => (
                <Card
                  key={idx}
                  className="group cursor-pointer hover:shadow-xl transition-all duration-300 hover:-translate-y-2 border-2 hover:border-primary/50"
                  onClick={() => handleRecipeClick(recipe)}
                >
                  <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-xl group-hover:text-primary transition-colors line-clamp-2">
                        {recipe.title}
                      </CardTitle>
                      <ChefHat className="h-6 w-6 text-primary flex-shrink-0 ml-2" />
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-4">
                    {/* Why Cook Now */}
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg border border-yellow-200 dark:border-yellow-800">
                      <p className="text-sm text-yellow-800 dark:text-yellow-200 font-medium">
                        {recipe.whyToCookNow}
                      </p>
                    </div>

                    {/* Stats */}
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>{recipe.timeRequired}</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <TrendingUp className="h-4 w-4" />
                        <span>Score: {recipe.wasteReductionScore}/10</span>
                      </div>
                    </div>

                    {/* Ingredients Preview */}
                    <div>
                      <h4 className="font-semibold text-sm mb-2">Uses {recipe.ingredients.length} ingredient(s):</h4>
                      <div className="flex flex-wrap gap-2">
                        {recipe.ingredients.slice(0, 3).map((ing, i) => (
                          <span
                            key={i}
                            className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full"
                          >
                            {ing.split(' ')[0]}
                          </span>
                        ))}
                        {recipe.ingredients.length > 3 && (
                          <span className="text-xs text-muted-foreground">
                            +{recipe.ingredients.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Nutrition Summary */}
                    <div className="bg-muted p-3 rounded-lg">
                      <p className="text-xs text-muted-foreground">{recipe.nutritionSummary}</p>
                    </div>

                    {/* View Recipe Button */}
                    <Button 
                      className="w-full mt-4 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRecipeClick(recipe);
                      }}
                    >
                      View Full Recipe
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : !error ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No recipes found. Try again later.</p>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

