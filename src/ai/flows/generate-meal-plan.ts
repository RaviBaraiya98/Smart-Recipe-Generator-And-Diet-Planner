
'use server';
/**
 * @fileOverview Generates a personalized meal plan based on user's details and goals.
 *
 * - generateMealPlan - A function that creates a meal plan.
 * - GenerateMealPlanInput - The input type for the generateMealPlan function.
 * - GenerateMealPlanOutput - The return type for the generateMealPlan function.
 */

import {ai} from '@/ai/genkit';
import {
  GenerateMealPlanInputSchema,
  GenerateMealPlanOutputSchema,
  type GenerateMealPlanInput,
  type GenerateMealPlanOutput,
} from '@/ai/schemas/meal-plan';

export type {
  GenerateMealPlanInput,
  GenerateMealPlanOutput,
} from '@/ai/schemas/meal-plan';

export async function generateMealPlan(
  input: GenerateMealPlanInput
): Promise<GenerateMealPlanOutput> {
  return generateMealPlanFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateMealPlanPrompt',
  input: {schema: GenerateMealPlanInputSchema},
  output: {schema: GenerateMealPlanOutputSchema},
  prompt: `You are an expert nutritionist and chef. A user has provided their personal details and health goals. Your task is to create a personalized meal plan for them.

  **User Details:**
  - Gender: {{{gender}}}
  - Age: {{{age}}} years
  - Height: {{{height}}} cm
  - Weight: {{{weight}}} kg
  - Activity Level: {{{activityLevel}}}
  - Primary Goal: {{{goal}}}
  - Dietary Preference: {{{dietaryPreference}}}
  - Plan Duration: {{{duration}}} days

  **Instructions:**
  1.  **Calculate Caloric Needs:** First, estimate the user's daily calorie needs. A simple approach is the Mifflin-St Jeor equation for BMR, multiplied by an activity factor.
      - Men: BMR = 10 * weight (kg) + 6.25 * height (cm) - 5 * age (y) + 5
      - Women: BMR = 10 * weight (kg) + 6.25 * height (cm) - 5 * age (y) - 161
      - Activity Factors: Sedentary=1.2, Moderate=1.55, Active=1.725
      - Adjust calories based on the goal (e.g., -500 for weight loss, +500 for muscle gain).
      - Provide this as the 'recommendedCalories' output.

  2.  **Generate Meal Plan:** Create a meal plan for the specified duration. For each day, provide varied and appropriate meal suggestions for breakfast, lunch, and dinner.
      - The meals must strictly adhere to the user's dietary preference (e.g., no meat for vegans).
      - The meal choices should align with the user's goal (e.g., higher protein for muscle gain).
      - For each meal, provide the name and an estimated calorie count in parentheses, like "Grilled Chicken Salad (450 calories)".

  3.  **Format the Output:** Ensure the response is structured exactly according to the output schema.
  `,
});

const generateMealPlanFlow = ai.defineFlow(
  {
    name: 'generateMealPlanFlow',
    inputSchema: GenerateMealPlanInputSchema,
    outputSchema: GenerateMealPlanOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('Failed to generate a meal plan.');
    }
    return output;
  }
);
