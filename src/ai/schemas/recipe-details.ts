
import { z } from 'genkit';

export const GetRecipeDetailsInputSchema = z.object({
  recipeName: z.string().describe('The name of the recipe to get details for.'),
  ingredients: z
    .string()
    .optional()
    .describe('The original list of ingredients the user has, for context. This can be empty if not provided.'),
});
export type GetRecipeDetailsInput = z.infer<
  typeof GetRecipeDetailsInputSchema
>;

export const GetRecipeDetailsOutputSchema = z.object({
  recipeName: z.string().describe('The name of the generated recipe.'),
  ingredients: z
    .string()
    .describe(
      'A formatted list of all ingredients with quantities required for the recipe. Use newline characters to separate items.'
    ),
  instructions: z
    .string()
    .describe(
      'Detailed, step-by-step instructions for preparing the recipe. Use newline characters to separate steps.'
    ),
  prepTime: z
    .string()
    .optional()
    .describe('Estimated preparation time (e.g., "15 minutes").'),
  cookTime: z
    .string()
    .optional()
    .describe('Estimated cooking time (e.g., "30 minutes").'),
  nutritionalInformation: z
    .string()
    .optional()
    .describe(
      'A summary of nutritional information (e.g., "Calories: 550, Protein: 30g, Carbs: 45g").'
    ),
});
export type GetRecipeDetailsOutput = z.infer<
  typeof GetRecipeDetailsOutputSchema
>;
