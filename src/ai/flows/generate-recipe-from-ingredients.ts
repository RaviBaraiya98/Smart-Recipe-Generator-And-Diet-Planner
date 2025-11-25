'use server';
/**
 * @fileOverview This file is deprecated. Use generate-recipe-ideas.ts instead.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateRecipeFromIngredientsInputSchema = z.object({
  ingredients: z
    .string()
    .describe('A comma-separated list of ingredients the user has available.'),
  dietaryPreferences: z
    .string()
    .optional()
    .describe('Dietary restrictions and preferences (e.g., Vegan, Vegetarian, Keto, Gluten-free).'),
});
export type GenerateRecipeFromIngredientsInput =
  z.infer<typeof GenerateRecipeFromIngredientsInputSchema>;

const GenerateRecipeFromIngredientsOutputSchema = z.object({
  recipeName: z.string().describe('The name of the generated recipe.'),
  ingredients: z.string().describe('The ingredients required for the recipe.'),
  instructions: z.string().describe('Step-by-step instructions for preparing the recipe.'),
  prepTime: z.string().optional().describe('Estimated preparation time (e.g., 15 minutes).'),
  cookTime: z.string().optional().describe('Estimated cooking time (e.g., 30 minutes).'),
  nutritionalInformation: z
    .string()
    .optional()
    .describe('Nutritional information for the recipe (e.g., calories, protein, carbs).'),
});
export type GenerateRecipeFromIngredientsOutput =
  z.infer<typeof GenerateRecipeFromIngredientsOutputSchema>;

export async function generateRecipeFromIngredients(
  input: GenerateRecipeFromIngredientsInput
): Promise<GenerateRecipeFromIngredientsOutput> {
  return generateRecipeFromIngredientsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateRecipeFromIngredientsPrompt',
  input: {schema: GenerateRecipeFromIngredientsInputSchema},
  output: {schema: GenerateRecipeFromIngredientsOutputSchema},
  prompt: `You are a recipe generation expert, skilled at creating recipes based on available ingredients and dietary preferences.

  Generate a recipe based on the following ingredients:
  Ingredients: {{{ingredients}}}

  Consider these dietary preferences:
  Dietary Preferences: {{{dietaryPreferences}}}

  The recipe should include:
  - A creative and descriptive recipe name.
  - A list of ingredients with quantities.
  - Detailed, step-by-step cooking instructions.
  - Estimated preparation and cooking times.
  - Optional nutritional information.
  `,
});

const generateRecipeFromIngredientsFlow = ai.defineFlow(
  {
    name: 'generateRecipeFromIngredientsFlow',
    inputSchema: GenerateRecipeFromIngredientsInputSchema,
    outputSchema: GenerateRecipeFromIngredientsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
