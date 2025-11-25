
import {z} from 'genkit';

export const GenerateMealPlanInputSchema = z.object({
  gender: z.enum(['male', 'female']).describe('The gender of the user.'),
  height: z.number().describe('The height of the user in centimeters.'),
  weight: z.number().describe('The weight of the user in kilograms.'),
  age: z.number().describe('The age of the user in years.'),
  goal: z
    .enum(['lose_weight', 'gain_muscle', 'eat_healthy'])
    .describe('The primary health goal of the user.'),
  activityLevel: z
    .enum(['sedentary', 'moderate', 'active'])
    .describe('The activity level of the user.'),
  dietaryPreference: z
    .enum(['none', 'vegan', 'paleo', 'keto', 'vegetarian'])
    .describe('The dietary preference of the user.'),
  duration: z
    .number()
    .int()
    .describe('The duration of the meal plan in days.'),
});

export type GenerateMealPlanInput = z.infer<typeof GenerateMealPlanInputSchema>;

const DailyPlanSchema = z.object({
  day: z.number().int().describe('The day number of the plan (e.g., 1, 2, 3).'),
  breakfast: z
    .string()
    .describe(
      'The meal suggestion for breakfast, including estimated calories (e.g., "Oatmeal with Berries (350 calories)").'
    ),
  lunch: z
    .string()
    .describe(
      'The meal suggestion for lunch, including estimated calories (e.g., "Quinoa Salad (500 calories)").'
    ),
  dinner: z
    .string()
    .describe(
      'The meal suggestion for dinner, including estimated calories (e.g., "Baked Salmon with Asparagus (600 calories)").'
    ),
});

export const GenerateMealPlanOutputSchema = z.object({
  recommendedCalories: z
    .number()
    .int()
    .describe('The estimated recommended daily calorie intake for the user.'),
  duration: z
    .number()
    .int()
    .describe('The duration of the meal plan in days, matching the input.'),
  dailyPlans: z
    .array(DailyPlanSchema)
    .describe('A list of daily meal plans for the specified duration.'),
});

export type GenerateMealPlanOutput = z.infer<
  typeof GenerateMealPlanOutputSchema
>;
