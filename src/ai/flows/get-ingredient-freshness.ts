'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GetIngredientFreshnessInputSchema = z.object({
  ingredientName: z.string().describe('The name of the ingredient to check freshness for.'),
  expiryDate: z.string().optional().describe('Optional expiry date in ISO format (YYYY-MM-DD).'),
});
export type GetIngredientFreshnessInput = z.infer<typeof GetIngredientFreshnessInputSchema>;

const GetIngredientFreshnessOutputSchema = z.object({
  status: z.enum(['fresh', 'soon', 'expired']).describe('The freshness status of the ingredient.'),
  daysUntilExpiry: z.number().optional().describe('Number of days until expiry (negative if expired).'),
  typicalShelfLife: z.number().optional().describe('Typical shelf life in days for this ingredient type.'),
  message: z.string().describe('A human-readable message about the ingredient status.'),
});
export type GetIngredientFreshnessOutput = z.infer<typeof GetIngredientFreshnessOutputSchema>;

export async function getIngredientFreshness(
  input: GetIngredientFreshnessInput
): Promise<GetIngredientFreshnessOutput> {
  return getIngredientFreshnessFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getIngredientFreshnessPrompt',
  input: {schema: GetIngredientFreshnessInputSchema},
  output: {schema: GetIngredientFreshnessOutputSchema},
  prompt: `You are a food safety and ingredient freshness expert.

Ingredient: {{{ingredientName}}}
{{#if expiryDate}}
Expiry Date: {{{expiryDate}}}
{{/if}}

Your task:
1. If an expiry date is provided, calculate the days until expiry from today's date.
2. If no expiry date is provided, provide typical shelf life information for this ingredient type.
3. Determine the freshness status:
   - "expired": If the ingredient has passed its expiry date
   - "soon": If the ingredient will expire within 3 days (or is within 3 days of typical shelf life)
   - "fresh": If the ingredient is still fresh (more than 3 days until expiry)

Consider typical storage conditions and ingredient type (fresh produce, dairy, meat, Kitchen staples, etc.).

Return a JSON object with:
- status: one of "fresh", "soon", or "expired"
- daysUntilExpiry: number (negative if expired)
- typicalShelfLife: typical days this ingredient type stays fresh
- message: a brief explanation
`,
});

const getIngredientFreshnessFlow = ai.defineFlow(
  {
    name: 'getIngredientFreshnessFlow',
    inputSchema: GetIngredientFreshnessInputSchema,
    outputSchema: GetIngredientFreshnessOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('Failed to get ingredient freshness.');
    }
    return output;
  }
);

