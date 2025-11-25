
import { RecipeDetailClient } from '@/components/recipe-detail-client';
import { getRecipeDetailsAction, getUnsplashImageAction } from '@/lib/actions';

export default async function RecipePage({ 
  params,
  searchParams 
}: { 
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ ingredients?: string }>;
}) {
  const resolvedParams = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  // Gracefully handle cases where slug might be missing to prevent server crashes.
  if (!resolvedParams?.slug) {
    return (
        <div className="bg-background">
            <div className="container mx-auto px-4 py-12">
                <div className="text-center py-20">
                    <h1 className="text-2xl font-bold text-destructive">Invalid Recipe URL</h1>
                    <p className="text-muted-foreground mt-4 max-w-lg mx-auto">The URL seems to be missing a recipe identifier. Please check the link and try again.</p>
                </div>
            </div>
        </div>
    );
  }

  const recipeName = decodeURIComponent(resolvedParams.slug);
  const availableIngredients = resolvedSearchParams?.ingredients || undefined;
  
  let recipeDetails = null;
  let imageUrl: string | null = null;

  // Fetch image and recipe details in parallel, but handle their results separately
  try {
    imageUrl = await getUnsplashImageAction(recipeName);
  } catch (e) {
    console.error(`Failed to load unsplash image for "${recipeName}":`, e);
    // We can proceed without an image, it will use a fallback.
  }
    
  try {
    const detailsResult = await getRecipeDetailsAction({ 
      recipeName,
      ingredients: availableIngredients
    });
    
    if (detailsResult && detailsResult.recipe) {
      recipeDetails = detailsResult.recipe;
    } else {
      // If API failed, recipeDetails will be null, but we'll handle it below
      recipeDetails = null;
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
    console.error(`Failed to load recipe details for "${recipeName}":`, e);
    // Don't set error - we'll use fallback instead
    recipeDetails = null;
  }
  
  // If no recipe details, create an intelligent fallback
  if (!recipeDetails) {
    // Parse available ingredients
    const ingredientArray = availableIngredients 
      ? availableIngredients.split(',').map(ing => ing.trim()).filter(ing => ing.length > 0)
      : [];
    
    // Create proper ingredients list
    const ingredientsList = ingredientArray.length > 0
      ? ingredientArray.map((ing, idx) => {
          const quantities = ['2-3', '1 cup', '1/2 cup', '1 tablespoon', '1 teaspoon', '2 cloves', '1 medium'];
          const quantity = quantities[idx % quantities.length] || 'to taste';
          return `${quantity} ${ing}`;
        }).join('\n') + '\n- Salt and black pepper to taste\n- 2 tablespoons cooking oil'
      : `- Main ingredients as needed\n- Salt and black pepper to taste\n- 2 tablespoons cooking oil\n- Water as needed`;
    
    // Create instructions based on recipe type
    const recipeType = recipeName.toLowerCase();
    let instructions = '';
    
    if (recipeType.includes('soup') || recipeType.includes('stew')) {
      instructions = `1. Heat oil in a large pot over medium heat\n2. Add main ingredients and sauté for 5-7 minutes until fragrant\n3. Add remaining ingredients and bring to a boil\n4. Reduce heat and simmer for 20-25 minutes until ingredients are tender\n5. Season with salt and pepper to taste\n6. Serve hot, garnished if desired`;
    } else if (recipeType.includes('stir') || recipeType.includes('fry')) {
      instructions = `1. Heat oil in a large wok or pan over high heat\n2. Add ingredients in order of cooking time (hardest first)\n3. Stir-fry for 5-8 minutes until vegetables are crisp-tender\n4. Add seasonings and continue cooking for 1-2 minutes\n5. Serve immediately over rice or noodles`;
    } else if (recipeType.includes('salad')) {
      instructions = `1. Wash and prepare all fresh ingredients\n2. Chop vegetables into bite-sized pieces\n3. Combine all ingredients in a large bowl\n4. Toss with dressing or seasonings\n5. Let sit for 5-10 minutes to allow flavors to meld\n6. Serve fresh`;
    } else {
      instructions = `1. Prepare all ingredients: wash, chop, and measure everything\n2. Heat oil in a pan over medium heat\n3. Add ingredients in stages, starting with aromatics\n4. Cook for 10-15 minutes, stirring occasionally\n5. Add remaining ingredients and cook until tender\n6. Season with salt and pepper, adjust to taste\n7. Serve hot with your choice of sides`;
    }
    
    recipeDetails = {
      recipeName: recipeName,
      ingredients: ingredientsList,
      instructions: instructions,
      prepTime: '15-20 minutes',
      cookTime: '20-30 minutes',
      nutritionalInformation: `Approximately 250-350 calories per serving. Contains protein, carbohydrates, and essential vitamins from fresh ingredients. Nutritional values may vary based on specific ingredient quantities used.`
    };
  }

  return (
    <div className="bg-background">
        <div className="container mx-auto px-4 py-12">
          {recipeDetails ? (
            <RecipeDetailClient recipe={recipeDetails} initialImageUrl={imageUrl} />
          ) : (
            <div className="text-center py-20">
                <h1 className="text-2xl font-bold text-destructive">Failed to Load Recipe</h1>
                <p className="text-muted-foreground mt-4 max-w-lg mx-auto">
                  Unable to load recipe details at this time. Please try again later.
                </p>
            </div>
          )}
        </div>
    </div>
  );
}
