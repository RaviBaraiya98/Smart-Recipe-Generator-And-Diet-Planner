
'use client'

import { useState, useEffect } from 'react';
import type { GetRecipeDetailsOutput } from "@/ai/schemas/recipe-details";
import { RecipeDisplay } from "./recipe-display";
import { getUnsplashImageAction, saveRecipeAction } from '@/lib/actions';
import { Skeleton } from './ui/skeleton';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface RecipeDetailClientProps {
    recipe: GetRecipeDetailsOutput | null;
    initialImageUrl: string | null;
}

export function RecipeDetailClient({ recipe, initialImageUrl }: RecipeDetailClientProps) {
    const [imageUrl, setImageUrl] = useState<string | null>(initialImageUrl);
    const [isImageLoading, setIsImageLoading] = useState(!initialImageUrl);
    const [isSaving, setIsSaving] = useState(false);
    const [enhancedRecipe, setEnhancedRecipe] = useState<GetRecipeDetailsOutput | null>(recipe);
    const { loggedIn, loading: isAuthLoading } = useAuth(); // Use auth loading state
    const { toast } = useToast();
    const router = useRouter();

    // Try to enhance recipe with data from sessionStorage (from expiring recipes page)
    useEffect(() => {
        if (typeof window !== 'undefined' && recipe) {
            try {
                const storedData = sessionStorage.getItem('recipe-data');
                if (storedData) {
                    const parsed = JSON.parse(storedData);
                    // Only use if recipe name matches
                    if (parsed.title === recipe.recipeName) {
                        // Enhance recipe with stored data
                        setEnhancedRecipe({
                            ...recipe,
                            ingredients: parsed.ingredients?.join('\n') || recipe.ingredients,
                            instructions: parsed.steps?.join('\n') || recipe.instructions,
                            prepTime: parsed.timeRequired || recipe.prepTime,
                            nutritionalInformation: parsed.nutritionSummary || recipe.nutritionalInformation
                        });
                        // Clear sessionStorage after use
                        sessionStorage.removeItem('recipe-data');
                    }
                }
            } catch (e) {
                // Ignore errors
            }
        }
    }, [recipe]);


    useEffect(() => {
        let isMounted = true;
        async function fetchImage() {
            if (!imageUrl && recipe) {
                try {
                    const hint = recipe.recipeName;
                    const generatedImage = await getUnsplashImageAction(hint);
                    if (isMounted) setImageUrl(generatedImage);
                } catch (error) {
                    console.error("Failed to generate recipe image:", error);
                    if (isMounted) setImageUrl(`https://picsum.photos/seed/${encodeURIComponent(recipe.recipeName)}/1024/768`);
                } finally {
                    if (isMounted) setIsImageLoading(false);
                }
            }
        }

        if (recipe) {
          fetchImage();
        } else {
            setIsImageLoading(false);
        }
        return () => { isMounted = false; };
    }, [recipe, imageUrl]);
    
    const handleSave = async () => {
        if (isAuthLoading) return; // Do not proceed if auth state is not confirmed

        if (!loggedIn) {
            router.push('/signin?redirect=/recipe/' + encodeURIComponent(recipe?.recipeName || ''));
            return;
        }

        if (!recipe) {
            toast({ title: "Error", description: "No recipe data to save.", variant: "destructive" });
            return;
        }

        setIsSaving(true);
        try {
            const result = await saveRecipeAction({
                recipeName: recipe.recipeName,
                ingredients: recipe.ingredients || '',
                instructions: recipe.instructions || '',
                prepTime: recipe.prepTime,
                cookTime: recipe.cookTime,
                nutritionalInformation: recipe.nutritionalInformation,
                imageHint: recipe.recipeName,
            });

            if (result.success) {
                toast({ title: "Success!", description: result.message });
            } else {
                toast({ title: "Could Not Save", description: result.message, variant: "destructive" });
            }
        } catch (error) {
            toast({ title: "Error", description: "An unexpected error occurred while saving the recipe.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };


    if (!recipe) {
        return (
            <div className="text-center py-20">
                <h1 className="text-2xl font-bold">Loading recipe...</h1>
                <p className="text-muted-foreground mt-2">Please wait while we fetch the details.</p>
            </div>
        );
    }
    
    // Use enhanced recipe if available, otherwise use original
    const displayRecipe = enhancedRecipe || recipe;
    
    return <RecipeDisplay 
                recipe={displayRecipe} 
                image={imageUrl || ''} 
                isLoading={isImageLoading || isAuthLoading} // Show skeleton while auth is loading too
                onSave={handleSave}
                isSaving={isSaving}
                isLoggedIn={loggedIn}
            />;
}
