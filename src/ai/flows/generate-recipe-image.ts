'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating recipe images based on a recipe name.
 *
 * It exports:
 * - `generateRecipeImage`: An async function that takes a recipe name and returns a data URI of the generated image.
 * - `GenerateRecipeImageInput`: The input type for the `generateRecipeImage` function (a string recipe name).
 * - `GenerateRecipeImageOutput`: The output type for the `generateRecipeImage` function (a string data URI).
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateRecipeImageInputSchema = z.string().describe('The name of the recipe to generate an image for.');
export type GenerateRecipeImageInput = z.infer<typeof GenerateRecipeImageInputSchema>;

const GenerateRecipeImageOutputSchema = z.string().describe('A data URI containing the generated image.');
export type GenerateRecipeImageOutput = z.infer<typeof GenerateRecipeImageOutputSchema>;

export async function generateRecipeImage(recipeName: GenerateRecipeImageInput): Promise<GenerateRecipeImageOutput> {
  return generateRecipeImageFlow(recipeName);
}

const generateRecipeImageFlow = ai.defineFlow(
  {
    name: 'generateRecipeImageFlow',
    inputSchema: GenerateRecipeImageInputSchema,
    outputSchema: GenerateRecipeImageOutputSchema,
  },
  async (recipeName) => {
    // This flow is now a fallback and will just return a placeholder.
    // The main image generation happens in the generate-recipe-ideas flow.
    // Using a placeholder to avoid issues with billed APIs.
    return `https://picsum.photos/1024/768`;
  }
);
