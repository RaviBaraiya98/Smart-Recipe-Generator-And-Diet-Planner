import {z} from 'genkit';

export const GenerateRecipeIdeasInputSchema = z.object({
  ingredients: z
    .string()
    .describe('A comma-separated list of ingredients the user has available.'),
  dietaryPreferences: z
    .string()
    .optional()
    .describe('Dietary restrictions or preferences (e.g., Vegan, Gluten-free).'),
});
export type GenerateRecipeIdeasInput = z.infer<
  typeof GenerateRecipeIdeasInputSchema
>;

export const RecipeIdeaSchema = z.object({
  recipeName: z.string().describe('The name of the recipe idea.'),
  description: z
    .string()
    .describe('A short, enticing description of the recipe (1-2 sentences).'),
});
export type RecipeIdea = z.infer<typeof RecipeIdeaSchema>;

export const GenerateRecipeIdeasOutputSchema = z.array(RecipeIdeaSchema);
export type GenerateRecipeIdeasOutput = z.infer<
  typeof GenerateRecipeIdeasOutputSchema
>;
