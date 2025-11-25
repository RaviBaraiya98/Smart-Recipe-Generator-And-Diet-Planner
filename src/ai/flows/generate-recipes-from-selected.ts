'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateRecipesFromSelectedInputSchema = z.object({
  ingredients: z.array(z.string()).describe('Array of selected ingredient names.'),
});
export type GenerateRecipesFromSelectedInput = z.infer<typeof GenerateRecipesFromSelectedInputSchema>;

const RecipeSchema = z.object({
  title: z.string().describe('Recipe title.'),
  ingredients: z.array(z.string()).describe('List of ingredients with quantities.'),
  steps: z.array(z.string()).describe('Step-by-step cooking instructions.'),
  nutrition: z.object({
    calories: z.number().describe('Calories per serving.'),
    protein: z.string().describe('Protein content (e.g., "20g").'),
    carbs: z.string().describe('Carbohydrate content (e.g., "30g").'),
    fat: z.string().describe('Fat content (e.g., "10g").'),
  }).describe('Nutritional information.'),
});
export type Recipe = z.infer<typeof RecipeSchema>;

const GenerateRecipesFromSelectedOutputSchema = z.object({
  recipes: z.array(RecipeSchema).describe('Array of generated recipes.'),
});
export type GenerateRecipesFromSelectedOutput = z.infer<typeof GenerateRecipesFromSelectedOutputSchema>;

export async function generateRecipesFromSelected(
  input: GenerateRecipesFromSelectedInput
): Promise<GenerateRecipesFromSelectedOutput> {
  return generateRecipesFromSelectedFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateRecipesFromSelectedPrompt',
  input: {schema: GenerateRecipesFromSelectedInputSchema},
  output: {schema: GenerateRecipesFromSelectedOutputSchema},
  prompt: `You are a professional chef and food planning assistant.

The user selected the following ingredients: {{{ingredients}}}

Your tasks:
1. Generate 3-5 recipes using as many of these selected ingredients as possible.
2. Only add extra ingredients if absolutely required for the recipe to work.
3. Make the recipes practical and easy to follow.

Output format (JSON only):
{
  "recipes": [
    {
      "title": "Recipe name",
      "ingredients": ["ingredient 1 with quantity", "ingredient 2 with quantity"],
      "steps": ["step 1", "step 2", "step 3"],
      "nutrition": {
        "calories": 350,
        "protein": "20g",
        "carbs": "30g",
        "fat": "10g"
      }
    }
  ]
}
`,
});

const generateRecipesFromSelectedFlow = ai.defineFlow(
  {
    name: 'generateRecipesFromSelectedFlow',
    inputSchema: GenerateRecipesFromSelectedInputSchema,
    outputSchema: GenerateRecipesFromSelectedOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('Failed to generate recipes.');
    }
    return output;
  }
);

