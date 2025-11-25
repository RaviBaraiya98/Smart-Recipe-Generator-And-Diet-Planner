'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ExpiringIngredientSchema = z.object({
  name: z.string().describe('Ingredient name.'),
  daysUntilExpiry: z.number().describe('Days until expiry (negative if expired).'),
});
export type ExpiringIngredient = z.infer<typeof ExpiringIngredientSchema>;

const GenerateRecipesFromExpiringInputSchema = z.object({
  expiringIngredients: z.array(ExpiringIngredientSchema).describe('Array of ingredients that are expiring soon or expired.'),
  availableIngredients: z.array(z.string()).optional().describe('All available ingredients the user has in their Kitchen.'),
});
export type GenerateRecipesFromExpiringInput = z.infer<typeof GenerateRecipesFromExpiringInputSchema>;

const ExpiringRecipeSchema = z.object({
  title: z.string().describe('Recipe title.'),
  whyToCookNow: z.string().describe('Why this recipe should be cooked now to avoid waste.'),
  ingredients: z.array(z.string()).describe('List of ingredients with quantities.'),
  steps: z.array(z.string()).describe('Step-by-step cooking instructions.'),
  timeRequired: z.string().describe('Total time required (e.g., "30 minutes").'),
  wasteReductionScore: z.string().describe('Waste reduction score from 1-10.'),
  nutritionSummary: z.string().describe('Brief nutritional summary.'),
});
export type ExpiringRecipe = z.infer<typeof ExpiringRecipeSchema>;

const GenerateRecipesFromExpiringOutputSchema = z.object({
  recipes: z.array(ExpiringRecipeSchema).describe('Array of recipes to use expiring ingredients.'),
});
export type GenerateRecipesFromExpiringOutput = z.infer<typeof GenerateRecipesFromExpiringOutputSchema>;

export async function generateRecipesFromExpiring(
  input: GenerateRecipesFromExpiringInput
): Promise<GenerateRecipesFromExpiringOutput> {
  return generateRecipesFromExpiringFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateRecipesFromExpiringPrompt',
  input: {schema: GenerateRecipesFromExpiringInputSchema},
  output: {schema: GenerateRecipesFromExpiringOutputSchema},
  prompt: `You are an AI food assistant helping reduce food waste. Your goal is to create practical recipes that use expiring ingredients.

EXPIRING INGREDIENTS (must use these):
{{{expiringIngredients}}}

{{#if availableIngredients}}
AVAILABLE INGREDIENTS in user's Kitchen (ONLY use ingredients from this list):
{{{availableIngredients}}}

CRITICAL INGREDIENT USAGE RULES:
1. PRIORITY: Use as many expiring ingredients as possible (these are the main focus)
2. STRICT CONSTRAINT: You MUST ONLY use ingredients from the availableIngredients list above
3. NO EXCEPTIONS: Do NOT add any ingredients that are NOT in the availableIngredients list
4. SMART SUBSTITUTIONS: If a recipe idea needs an ingredient not available, find a creative way to use only available ingredients
5. CREATIVE COOKING: Be creative with combinations using ONLY the available ingredients
6. SIMPLICITY: Simple recipes with fewer ingredients are better than complex ones requiring unavailable items

IMPORTANT: 
- ALL ingredients in your recipes MUST be from the availableIngredients list
- Do NOT include salt, pepper, oil, or any other ingredients unless they are explicitly in the availableIngredients list
- If you cannot create a recipe with only available ingredients, skip that recipe idea and try a different approach
- Focus on recipes that can be made with ONLY the ingredients provided
- Create at least 3-5 recipes using ONLY available ingredients
{{else}}
You can use any common ingredients to create recipes with the expiring ingredients.
{{/if}}

Your tasks:
1. Create 3-5 diverse recipes that use the expiring ingredients
2. Use as many expiring items as possible in each recipe (this is critical)
3. {{#if availableIngredients}}ONLY use ingredients from the availableIngredients list{{else}}Use common ingredients{{/if}}
4. Prioritize recipes that can be made quickly (under 45 minutes)
5. Provide clear, simple steps that a beginner can follow
6. Make recipes practical and achievable with {{#if availableIngredients}}ONLY available ingredients{{else}}common ingredients{{/if}}
7. Focus on reducing waste - use those expiring ingredients!

Output JSON only with:
{
  "recipes": [
    {
      "title": "Recipe name",
      "whyToCookNow": "Explanation of why this recipe helps reduce waste and uses expiring ingredients",
      "ingredients": ["ingredient 1 with quantity", "ingredient 2 with quantity"],
      "steps": ["step 1", "step 2", "step 3"],
      "timeRequired": "30 minutes",
      "wasteReductionScore": "8",
      "nutritionSummary": "Brief nutritional info"
    }
  ]
}

CRITICAL: Always return at least 3 recipes. Do not skip recipes unless absolutely impossible. Be creative and flexible with ingredient combinations.
`,
});

const generateRecipesFromExpiringFlow = ai.defineFlow(
  {
    name: 'generateRecipesFromExpiringFlow',
    inputSchema: GenerateRecipesFromExpiringInputSchema,
    outputSchema: GenerateRecipesFromExpiringOutputSchema,
  },
  async input => {
    try {
      const {output} = await prompt(input);
      if (!output || !output.recipes || output.recipes.length === 0) {
        // If no recipes, try one more time with the same constraints
        console.log('No recipes generated, retrying with same constraints...');
        const retryOutput = await prompt(input);
        if (retryOutput && retryOutput.recipes && retryOutput.recipes.length > 0) {
          return retryOutput;
        }
        throw new Error('Failed to generate recipes from expiring ingredients with available ingredients.');
      }
      return output;
    } catch (error) {
      console.error('Error in generateRecipesFromExpiringFlow:', error);
      // Return a fallback response with at least basic recipes using only available ingredients
      const expiringNames = input.expiringIngredients.map(ing => ing.name).join(', ');
      const firstExpiring = input.expiringIngredients[0]?.name || 'ingredients';
      
      // Only use ingredients that are in the available list (if provided)
      let fallbackIngredients = input.expiringIngredients.map(ing => `${ing.name} (use before expiry)`);
      if (input.availableIngredients && input.availableIngredients.length > 0) {
        // Filter to only include available ingredients
        const availableSet = new Set(input.availableIngredients.map(ing => ing.toLowerCase().trim()));
        fallbackIngredients = input.expiringIngredients
          .filter(ing => availableSet.has(ing.name.toLowerCase().trim()))
          .map(ing => `${ing.name} (use before expiry)`);
      }
      
      return {
        recipes: [
          {
            title: `Quick ${firstExpiring} Recipe`,
            whyToCookNow: `Uses your expiring ${expiringNames} to prevent waste`,
            ingredients: fallbackIngredients.length > 0 ? fallbackIngredients : [`${firstExpiring} (use before expiry)`],
            steps: [
              `Prepare your ${expiringNames}`,
              'Cook according to your preference',
              'Serve immediately to use before expiry'
            ],
            timeRequired: '20 minutes',
            wasteReductionScore: '7',
            nutritionSummary: 'Uses expiring ingredients to reduce food waste'
          }
        ]
      };
    }
  }
);

