
'use server';
/**
 * @fileOverview Generates a list of recipe ideas based on user-provided ingredients.
 *
 * - generateRecipeIdeas - A function that generates recipe ideas.
 * - GenerateRecipeIdeasInput - The input type for the generateRecipeIdeas function.
 * - GenerateRecipeIdeasOutput - The return type for the generateRecipeIdeas function.
 */

import {ai} from '@/ai/genkit';
import {
  GenerateRecipeIdeasInputSchema,
  GenerateRecipeIdeasOutputSchema,
  RecipeIdeaSchema,
  type GenerateRecipeIdeasInput,
  type GenerateRecipeIdeasOutput,
} from '@/ai/schemas/recipe-ideas';

export type {
  GenerateRecipeIdeasInput,
  GenerateRecipeIdeasOutput,
  RecipeIdea,
} from '@/ai/schemas/recipe-ideas';

export async function generateRecipeIdeas(
  input: GenerateRecipeIdeasInput
): Promise<GenerateRecipeIdeasOutput> {
  return generateRecipeIdeasFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateRecipeIdeasPrompt',
  input: {schema: GenerateRecipeIdeasInputSchema},
  output: {schema: GenerateRecipeIdeasOutputSchema},
  prompt: `You are an expert chef who excels at crafting creative and highly relevant recipe ideas. Your goal is to interpret the user's query and provide the best possible suggestions.

  **Analyze the user's input:**
  - If the input seems to be a **specific dish or drink** (e.g., "tea", "chicken soup", "avocado toast"), you MUST generate 3 distinct variations of that specific dish. The first result should always be the most classic, standard version of the recipe.
  - If the input appears to be a **list of ingredients** (e.g., "chicken, broccoli, garlic"), generate 3 diverse and appealing recipe ideas that use those ingredients.

  **User Query:** {{{ingredients}}}
  {{#if dietaryPreferences}}
  Dietary Preferences: {{{dietaryPreferences}}}
  {{/if}}

  For each idea, provide a unique, creative name and a short, enticing description (1-2 sentences). Ensure the results are directly related to the user's query.
  `,
});

const generateRecipeIdeasFlow = ai.defineFlow(
  {
    name: 'generateRecipeIdeasFlow',
    inputSchema: GenerateRecipeIdeasInputSchema,
    outputSchema: GenerateRecipeIdeasOutputSchema,
  },
  async input => {
    const maxRetries = 3;
    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const {output} = await prompt(input);
        if (output && output.length > 0) {
          return output;
        }
        throw new Error('Empty output from recipe ideas prompt');
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        const errorMessage = lastError.message.toLowerCase();
        
        // If it's a 503 or overload error, wait and retry
        if ((errorMessage.includes('503') || errorMessage.includes('overloaded')) && attempt < maxRetries - 1) {
          const delay = (attempt + 1) * 2000; // 2s, 4s, 6s delays
          console.log(`Recipe ideas API overloaded, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        
        // If it's the last attempt or a different error, break
        if (attempt === maxRetries - 1) {
          break;
        }
      }
    }
    
    // Fallback: Generate basic recipe ideas from input
    console.log('Generating fallback recipe ideas...');
    const ingredients = input.ingredients.split(',').map(ing => ing.trim()).filter(ing => ing.length > 0);
    const mainIngredient = ingredients[0] || 'ingredients';
    
    return [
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
    ];
  }
);
