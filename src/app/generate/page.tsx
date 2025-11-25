
'use client';

import { useState, useEffect, useCallback } from 'react';
import type { RecipeIdea } from '@/ai/schemas/recipe-ideas';
import type { GetRecipeDetailsOutput } from '@/ai/schemas/recipe-details';
import { RecipeDisplay } from '@/components/recipe-display';
import { Button } from '@/components/ui/button';
import { RecipeForm } from '@/components/recipe-form';
import { RecipeIdeas } from '@/components/recipe-ideas';
import { generateRecipeIdeasAction, getRecipeDetailsAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { GenerateRecipeIdeasOutput } from '@/ai/flows/generate-recipe-ideas';
import { useSearchParams } from 'next/navigation';
import { LoadingOverlay } from '@/components/loading-overlay';
import { usePreventSpam } from '@/hooks/use-prevent-spam';

type RecipeResult = {
  recipe: GetRecipeDetailsOutput;
  imageHint: string;
};

export default function GeneratePage() {
  const searchParams = useSearchParams();
  const ingredientsParam = searchParams.get('ingredients');

  const [ideas, setIdeas] = useState<GenerateRecipeIdeasOutput | null>(null);
  const [selectedIdea, setSelectedIdea] = useState<RecipeIdea | null>(null);
  const [result, setResult] = useState<RecipeResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGettingDetails, setIsGettingDetails] = useState(false);
  const [initialIngredients, setInitialIngredients] = useState(ingredientsParam || '');
  const { toast } = useToast();
  const preventSpam = usePreventSpam(1000);

  const handleGenerate = useCallback((ingredients: string, dietaryPreferences?: string) => {
    preventSpam(async () => {
      setIsLoading(true);
      setInitialIngredients(ingredients);
      setIdeas(null);
      setResult(null);
      setSelectedIdea(null);
      try {
      const result = await generateRecipeIdeasAction({
        ingredients,
        dietaryPreferences,
      });
      
      if (result && result.length > 0) {
        setIdeas(result);
      } else {
        toast({
          title: 'Service Temporarily Unavailable',
          description: 'The recipe service is currently overloaded. We\'ve generated some basic recipe ideas for you. Please try again later for more creative suggestions.',
          variant: 'default',
        });
        // Set fallback ideas
        const ingredientArray = ingredients.split(',').map(ing => ing.trim()).filter(ing => ing.length > 0);
        const mainIngredient = ingredientArray[0] || 'ingredients';
        setIdeas([
          {
            recipeName: `${mainIngredient} Delight`,
            description: `A delicious recipe featuring ${mainIngredient} and other fresh ingredients. Perfect for a quick and satisfying meal.`
          },
          {
            recipeName: `Quick ${mainIngredient} Special`,
            description: `An easy-to-make dish that highlights the flavors of ${mainIngredient}. Great for busy weeknights.`
          },
          {
            recipeName: `${mainIngredient} Fusion`,
            description: `A creative combination of ${mainIngredient} with complementary ingredients for a unique culinary experience.`
          }
        ]);
      }
    } catch (error) {
      console.error('Error generating recipe ideas:', error);
      // Even on error, show fallback ideas
      const ingredientArray = ingredients.split(',').map(ing => ing.trim()).filter(ing => ing.length > 0);
      const mainIngredient = ingredientArray[0] || 'ingredients';
      setIdeas([
        {
          recipeName: `${mainIngredient} Delight`,
          description: `A delicious recipe featuring ${mainIngredient} and other fresh ingredients. Perfect for a quick and satisfying meal.`
        },
        {
          recipeName: `Quick ${mainIngredient} Special`,
          description: `An easy-to-make dish that highlights the flavors of ${mainIngredient}. Great for busy weeknights.`
        },
        {
          recipeName: `${mainIngredient} Fusion`,
          description: `A creative combination of ${mainIngredient} with complementary ingredients for a unique culinary experience.`
        }
      ]);
      toast({
        title: 'Using Fallback Recipe Ideas',
        description: 'The AI service is temporarily unavailable. We\'ve generated some basic recipe ideas for you.',
        variant: 'default',
      });
    } finally {
      setIsLoading(false);
    }
    });
  }, [preventSpam, toast, generateRecipeIdeasAction]);

  useEffect(() => {
    if (ingredientsParam) {
      handleGenerate(ingredientsParam);
    }
  }, [ingredientsParam, handleGenerate]);


  const handleReset = () => {
    setIdeas(null);
    setSelectedIdea(null);
    setResult(null);
    setIsLoading(false);
    setIsGettingDetails(false);
    setInitialIngredients('');
  };

  const handleSelectIdea = async (idea: RecipeIdea) => {
    setSelectedIdea(idea);
    setIsGettingDetails(true);
    try {
      const recipeDetails = await getRecipeDetailsAction({
        recipeName: idea.recipeName,
        ingredients: initialIngredients,
      });

      if (recipeDetails && recipeDetails.recipe && recipeDetails.recipe.recipeName) {
        setResult({ recipe: recipeDetails.recipe, imageHint: idea.recipeName });
      } else {
        // Show a message but still allow user to see the idea
        toast({
          title: 'Using Fallback Recipe',
          description: 'The AI service is temporarily unavailable. Showing a basic recipe structure.',
          variant: 'default',
        });
        // The action should have returned a fallback, but if not, we handle it
        if (recipeDetails && recipeDetails.recipe) {
          setResult({ recipe: recipeDetails.recipe, imageHint: idea.recipeName });
        }
      }

    } catch (error) {
      console.error('Error getting recipe details:', error);
      // Even on error, try to show something
      toast({
        title: 'Service Temporarily Unavailable',
        description: 'The recipe service is currently overloaded. Please try again in a moment.',
        variant: 'default',
      });
    } finally {
      setIsGettingDetails(false);
    }
  };

  const renderContent = () => {
    if (result) {
      return (
        <div className="w-full max-w-4xl">
          <RecipeDisplay
            recipe={result.recipe}
            imageHint={result.imageHint}
            isLoading={isGettingDetails}
          />
          <div className="text-center mt-8">
            <Button onClick={handleReset} variant="outline">
              Generate Another Recipe
            </Button>
          </div>
        </div>
      );
    }

    if (isLoading) {
        return (
             <div className="text-center flex flex-col items-center justify-center space-y-4">
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
                <p className='text-xl text-muted-foreground'>Crafting some delicious ideas for you...</p>
                <p className='text-sm text-muted-foreground/70'>(This can take a moment, good food takes time!)</p>
            </div>
        )
    }

    if (ideas) {
      return (
        <RecipeIdeas
          ideas={ideas}
          onSelectIdea={handleSelectIdea}
          isLoading={isGettingDetails}
          selectedIdea={selectedIdea}
        />
      );
    }

    return (
      <div className="max-w-2xl w-full mx-auto">
        <div className="text-center space-y-4 mb-12">
          <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl text-primary">
            {(initialIngredients && !ideas) ? `Finding ideas for "${initialIngredients}"...` : "Unlock Your Inner Chef"}
          </h1>
          <p className="text-muted-foreground md:text-xl">
            Input your ingredients and let our AI craft a culinary masterpiece
            for you.
          </p>
        </div>
        <RecipeForm
          onGenerate={handleGenerate}
          isLoading={isLoading}
          initialIngredients={initialIngredients}
        />
      </div>
    );
  };

  return (
    <div className="bg-background text-foreground font-sans">
      <LoadingOverlay isLoading={isLoading || isGettingDetails} message={isLoading ? "Generating recipe ideas..." : "Loading recipe details..."} />
      <div className="container mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-[calc(100vh-10rem)]">
        {renderContent()}
      </div>
    </div>
  );
}
