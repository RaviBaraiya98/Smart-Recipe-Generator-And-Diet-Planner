import { config } from 'dotenv';
config();

import '@/ai/flows/generate-meal-plan.ts';
import '@/ai/flows/generate-recipe-ideas.ts';
import '@/ai/flows/generate-recipe-image.ts';
import '@/ai/flows/generate-recipes-from-expiring.ts';
import '@/ai/flows/generate-recipes-from-selected.ts';
import '@/ai/flows/get-ingredient-freshness.ts';
import '@/ai/flows/get-recipe-details.ts';
import '@/ai/schemas/recipe-details.ts';

