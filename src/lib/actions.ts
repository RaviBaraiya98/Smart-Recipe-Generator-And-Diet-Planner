
'use server';

import {
    generateMealPlan,
    type GenerateMealPlanInput,
    type GenerateMealPlanOutput,
} from '@/ai/flows/generate-meal-plan';
import {
    generateRecipeIdeas,
    type GenerateRecipeIdeasInput,
    type GenerateRecipeIdeasOutput,
} from '@/ai/flows/generate-recipe-ideas';
import {
    generateRecipeImage,
    type GenerateRecipeImageInput,
    type GenerateRecipeImageOutput
} from '@/ai/flows/generate-recipe-image';
import {
    generateRecipesFromExpiring,
    type GenerateRecipesFromExpiringInput,
    type GenerateRecipesFromExpiringOutput,
} from '@/ai/flows/generate-recipes-from-expiring';
import {
    generateRecipesFromSelected,
    type GenerateRecipesFromSelectedInput,
    type GenerateRecipesFromSelectedOutput,
} from '@/ai/flows/generate-recipes-from-selected';
import {
    getIngredientFreshness,
    type GetIngredientFreshnessInput,
    type GetIngredientFreshnessOutput,
} from '@/ai/flows/get-ingredient-freshness';
import {
    getRecipeDetails,
    type GetRecipeDetailsInput,
    type GetRecipeDetailsOutput,
} from '@/ai/flows/get-recipe-details';
import { generateCacheKey, getCachedData, setCachedData } from '@/lib/cache';
import { connectToDB } from '@/lib/db';
import Contact from '@/lib/models/contact.model';
import Ingredient from '@/lib/models/ingredient.model';
import MealPlan from '@/lib/models/meal-plan.model';
import SavedRecipe from '@/lib/models/saved-recipe.model';
import User from '@/lib/models/user.model';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { createClient as createPexelsClient } from 'pexels';
import { createApi as createUnsplashApi } from 'unsplash-js';
import { z } from 'zod';

// --- Auth Schemas ---
const signupSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const signinSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// --- Recipe Save Schema ---
const saveRecipeSchema = z.object({
    recipeName: z.string(),
    ingredients: z.string(),
    instructions: z.string(),
    prepTime: z.string().optional(),
    cookTime: z.string().optional(),
    nutritionalInformation: z.string().optional(),
    imageHint: z.string().optional(),
});


// --- Auth Actions ---
export async function signupAction(prevState: any, formData: FormData) {
  const data = Object.fromEntries(formData.entries());
  const validatedFields = signupSchema.safeParse(data);

  if (!validatedFields.success) {
    return {
      success: false,
      message: 'Invalid form data.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { name, email, password } = validatedFields.data;

  try {
    await connectToDB();

    const user = await User.findOne({ email });
    if (user) {
      return { success: false, message: 'User with this email already exists.' };
    }

    const salt = await bcryptjs.genSalt(10);
    const hashedPassword = await bcryptjs.hash(password, salt);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
    });
    
    await newUser.save();

  } catch (error) {
    console.error('Signup error:', error);
    return { success: false, message: 'An error occurred during signup. Please try again.' };
  }

  // Automatically sign in the user after successful signup
  const loginFormData = new FormData();
  loginFormData.append('email', email);
  loginFormData.append('password', password);
  return signinAction(null, loginFormData);
}

export async function signinAction(prevState: any, formData: FormData) {
  const data = Object.fromEntries(formData.entries());
  const validatedFields = signinSchema.safeParse(data);

  if (!validatedFields.success) {
    return {
      success: false,
      message: 'Invalid form data.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { email, password } = validatedFields.data;

  try {
    await connectToDB();

    const user = await User.findOne({ email });
    if (!user) {
      return { success: false, message: 'Invalid credentials.' };
    }

    const validPassword = await bcryptjs.compare(password, user.password);
    if (!validPassword) {
      return { success: false, message: 'Invalid credentials.' };
    }

    const tokenData = {
      id: user._id,
      name: user.name,
      email: user.email,
    };

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined");
    }

    const token = jwt.sign(tokenData, process.env.JWT_SECRET!, { expiresIn: '1d' });
    
    const cookieStore = await cookies();
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24, // 1 day
      path: '/',
    });
    
  } catch (error) {
    console.error('Signin error:', error);
    return { success: false, message: 'An error occurred during sign-in. Please try again.' };
  }
  
  return { success: true };
}


export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete('token');
}

/**
 * Returns the current authenticated user's public data from the JWT/cookie.
 */
export async function getCurrentUserAction(): Promise<{ id: string; name: string; email: string } | null> {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) return null;
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    await connectToDB();
    const user = await User.findById(decoded.id).select('name email');
    if (!user) return null;
    return { id: decoded.id, name: user.name, email: user.email };
  } catch (e) {
    return null;
  }
}


/**
 * Action to generate a list of recipe ideas from a set of ingredients.
 */
export async function generateRecipeIdeasAction(
  data: GenerateRecipeIdeasInput
): Promise<GenerateRecipeIdeasOutput | null> {
  // Check cache first
  const cacheKey = generateCacheKey('recipe-ideas', `${data.ingredients}-${data.dietaryPreferences || ''}`);
  const cached = getCachedData<GenerateRecipeIdeasOutput>(cacheKey);
  if (cached) {
    return cached;
  }
  
  try {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise<GenerateRecipeIdeasOutput | null>((resolve) => {
      setTimeout(() => resolve(null), 30000); // 30 second timeout
    });
    
    const ideasPromise = generateRecipeIdeas(data);
    const ideas = await Promise.race([ideasPromise, timeoutPromise]);
    
    if (!ideas || ideas.length === 0) {
      // Generate fallback ideas
      const ingredients = data.ingredients.split(',').map(ing => ing.trim()).filter(ing => ing.length > 0);
      const mainIngredient = ingredients[0] || 'ingredients';
      
      const fallbackIdeas = [
        {
          recipeName: `${mainIngredient} Delight`,
          description: `A delicious recipe featuring ${mainIngredient} and other fresh ingredients. Perfect for a quick and satisfying meal.`
        },
        {
          recipeName: `Quick ${mainIngredient} Special`,
          description: `An easy-to-make dish that highlights the flavors of ${mainIngredient}. Great for busy weeknights.`
        },
        {
          recipeName: `${mainIngredient} Fusion`,
          description: `A creative combination of ${mainIngredient} with complementary ingredients for a unique culinary experience.`
        }
      ];
      
      // Cache fallback ideas too
      setCachedData(cacheKey, fallbackIdeas);
      return fallbackIdeas;
    }
    
    // Cache successful results
    setCachedData(cacheKey, ideas);
    return ideas;
  } catch (error) {
    console.error('Error in generateRecipeIdeasAction:', error);
    
    // Check cache on error
    const errorCache = getCachedData<GenerateRecipeIdeasOutput>(cacheKey);
    if (errorCache) {
      return errorCache;
    }
    
    // Return fallback ideas instead of throwing
    const ingredients = data.ingredients.split(',').map(ing => ing.trim()).filter(ing => ing.length > 0);
    const mainIngredient = ingredients[0] || 'ingredients';
    
    const fallbackIdeas = [
      {
        recipeName: `${mainIngredient} Delight`,
        description: `A delicious recipe featuring ${mainIngredient} and other fresh ingredients. Perfect for a quick and satisfying meal.`
      },
      {
        recipeName: `Quick ${mainIngredient} Special`,
        description: `An easy-to-make dish that highlights the flavors of ${mainIngredient}. Great for busy weeknights.`
      },
      {
        recipeName: `${mainIngredient} Fusion`,
        description: `A creative combination of ${mainIngredient} with complementary ingredients for a unique culinary experience.`
      }
    ];
    
    // Cache fallback for future use
    setCachedData(cacheKey, fallbackIdeas);
    return fallbackIdeas;
  }
}

/**
 * Action to get the full details for a selected recipe.
 */
export async function getRecipeDetailsAction(
  data: GetRecipeDetailsInput
): Promise<{ recipe: GetRecipeDetailsOutput } | null> {
  // Check cache first
  const cacheKey = generateCacheKey('recipe-details', `${data.recipeName}-${data.ingredients || ''}`);
  const cached = getCachedData<{ recipe: GetRecipeDetailsOutput }>(cacheKey);
  if (cached) {
    return cached;
  }
  
  try {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), 45000); // 45 second timeout
    });
    
    // If ingredients are not provided, we can add a default placeholder
    const input = {
      ...data,
      ingredients: data.ingredients || 'common Kitchen items'
    };
    
    const recipePromise = getRecipeDetails(input);
    const recipe = await Promise.race([recipePromise, timeoutPromise]);

    if (!recipe || !recipe.recipeName) {
      // Generate intelligent fallback recipe
      console.log('Generating intelligent fallback recipe in action...');
      const ingredientArray = data.ingredients 
        ? data.ingredients.split(',').map(ing => ing.trim()).filter(ing => ing.length > 0)
        : [];
      
      const ingredientsList = ingredientArray.length > 0
        ? ingredientArray.map((ing, idx) => {
            const quantities = ['2-3', '1 cup', '1/2 cup', '1 tablespoon', '1 teaspoon', '2 cloves', '1 medium'];
            const quantity = quantities[idx % quantities.length] || 'to taste';
            return `${quantity} ${ing}`;
          }).join('\n') + '\n- Salt and black pepper to taste\n- 2 tablespoons cooking oil'
        : `- Main ingredients as needed\n- Salt and black pepper to taste\n- 2 tablespoons cooking oil\n- Water as needed`;
      
      const recipeType = data.recipeName.toLowerCase();
      let instructions = '';
      
      if (recipeType.includes('soup') || recipeType.includes('stew')) {
        instructions = `1. Heat oil in a large pot over medium heat\n2. Add main ingredients and sauté for 5-7 minutes until fragrant\n3. Add remaining ingredients and bring to a boil\n4. Reduce heat and simmer for 20-25 minutes until ingredients are tender\n5. Season with salt and pepper to taste\n6. Serve hot, garnished if desired`;
      } else if (recipeType.includes('stir') || recipeType.includes('fry')) {
        instructions = `1. Heat oil in a large wok or pan over high heat\n2. Add ingredients in order of cooking time (hardest first)\n3. Stir-fry for 5-8 minutes until vegetables are crisp-tender\n4. Add seasonings and continue cooking for 1-2 minutes\n5. Serve immediately over rice or noodles`;
      } else if (recipeType.includes('salad')) {
        instructions = `1. Wash and prepare all fresh ingredients\n2. Chop vegetables into bite-sized pieces\n3. Combine all ingredients in a large bowl\n4. Toss with dressing or seasonings\n5. Let sit for 5-10 minutes to allow flavors to meld\n6. Serve fresh`;
      } else {
        instructions = `1. Prepare all ingredients: wash, chop, and measure everything\n2. Heat oil in a pan over medium heat\n3. Add ingredients in stages, starting with aromatics\n4. Cook for 10-15 minutes, stirring occasionally\n5. Add remaining ingredients and cook until tender\n6. Season with salt and pepper, adjust to taste\n7. Serve hot with your choice of sides`;
      }
      
      return {
        recipe: {
          recipeName: data.recipeName,
          ingredients: ingredientsList,
          instructions: instructions,
          prepTime: '15-20 minutes',
          cookTime: '20-30 minutes',
          nutritionalInformation: `Approximately 250-350 calories per serving. Contains protein, carbohydrates, and essential vitamins from fresh ingredients. Nutritional values may vary based on specific ingredient quantities used.`
        }
      };
    }

    // Cache successful result
    if (recipe) {
      setCachedData(cacheKey, { recipe });
    }
    
    return { recipe };
  } catch (error) {
    console.error('Error in getRecipeDetailsAction:', error);
    
    // Check cache on error
    const errorCache = getCachedData<{ recipe: GetRecipeDetailsOutput }>(cacheKey);
    if (errorCache) {
      return errorCache;
    }
    
    // Return intelligent fallback instead of throwing
    const ingredientArray = data.ingredients 
      ? data.ingredients.split(',').map(ing => ing.trim()).filter(ing => ing.length > 0)
      : [];
    
    const ingredientsList = ingredientArray.length > 0
      ? ingredientArray.map((ing, idx) => {
          const quantities = ['2-3', '1 cup', '1/2 cup', '1 tablespoon', '1 teaspoon', '2 cloves', '1 medium'];
          const quantity = quantities[idx % quantities.length] || 'to taste';
          return `${quantity} ${ing}`;
        }).join('\n') + '\n- Salt and black pepper to taste\n- 2 tablespoons cooking oil'
      : `- Main ingredients as needed\n- Salt and black pepper to taste\n- 2 tablespoons cooking oil\n- Water as needed`;
    
    const recipeType = data.recipeName.toLowerCase();
    let instructions = '';
    
    if (recipeType.includes('soup') || recipeType.includes('stew')) {
      instructions = `1. Heat oil in a large pot over medium heat\n2. Add main ingredients and sauté for 5-7 minutes until fragrant\n3. Add remaining ingredients and bring to a boil\n4. Reduce heat and simmer for 20-25 minutes until ingredients are tender\n5. Season with salt and pepper to taste\n6. Serve hot, garnished if desired`;
    } else if (recipeType.includes('stir') || recipeType.includes('fry')) {
      instructions = `1. Heat oil in a large wok or pan over high heat\n2. Add ingredients in order of cooking time (hardest first)\n3. Stir-fry for 5-8 minutes until vegetables are crisp-tender\n4. Add seasonings and continue cooking for 1-2 minutes\n5. Serve immediately over rice or noodles`;
    } else if (recipeType.includes('salad')) {
      instructions = `1. Wash and prepare all fresh ingredients\n2. Chop vegetables into bite-sized pieces\n3. Combine all ingredients in a large bowl\n4. Toss with dressing or seasonings\n5. Let sit for 5-10 minutes to allow flavors to meld\n6. Serve fresh`;
    } else {
      instructions = `1. Prepare all ingredients: wash, chop, and measure everything\n2. Heat oil in a pan over medium heat\n3. Add ingredients in stages, starting with aromatics\n4. Cook for 10-15 minutes, stirring occasionally\n5. Add remaining ingredients and cook until tender\n6. Season with salt and pepper, adjust to taste\n7. Serve hot with your choice of sides`;
    }
    
    return {
      recipe: {
        recipeName: data.recipeName,
        ingredients: ingredientsList,
        instructions: instructions,
        prepTime: '15-20 minutes',
        cookTime: '20-30 minutes',
        nutritionalInformation: `Approximately 250-350 calories per serving. Contains protein, carbohydrates, and essential vitamins from fresh ingredients. Nutritional values may vary based on specific ingredient quantities used.`
      }
    };
  }
}

/**
 * Action to generate an image for a given recipe name.
 */
export async function generateRecipeImageAction(
  recipeName: GenerateRecipeImageInput
): Promise<GenerateRecipeImageOutput> {
  try {
    const imageUrl = await generateRecipeImage(recipeName);
    if (!imageUrl) {
        throw new Error('The AI failed to generate an image.')
    }
    return imageUrl;
  } catch (error) {
     console.error('Error in generateRecipeImageAction:', error);
    throw new Error(
      error instanceof Error
        ? error.message
        : 'An unknown error occurred during image generation.'
    );
  }
}

/**
 * Action to generate a personalized meal plan.
 */
export async function generateMealPlanAction(
  data: GenerateMealPlanInput
): Promise<GenerateMealPlanOutput> {
  // Check cache first - cache by week and user preferences
  const weekKey = new Date().toISOString().split('T')[0].slice(0, 7); // YYYY-MM format
  const cacheKey = generateCacheKey('meal-plan', `${weekKey}-${JSON.stringify(data)}`);
  const cached = getCachedData<GenerateMealPlanOutput>(cacheKey);
  if (cached) {
    return cached;
  }
  
  try {
    const mealPlan = await generateMealPlan(data);
    if (!mealPlan?.dailyPlans || mealPlan.dailyPlans.length === 0) {
      throw new Error('The AI could not generate a meal plan. Please try different parameters.');
    }
    
    // Cache successful result (valid for the week)
    setCachedData(cacheKey, mealPlan);
    return mealPlan;
  } catch (error) {
    console.error('Error in generateMealPlanAction:', error);
    
    // Check cache on error
    const errorCache = getCachedData<GenerateMealPlanOutput>(cacheKey);
    if (errorCache) {
      return errorCache;
    }
    
    throw new Error(
      error instanceof Error
        ? error.message
        : 'An unknown error occurred during meal plan generation.'
    );
  }
}

// In-memory cache for Unsplash images
const imageCache = new Map<string, string>();

/**
 * Action to get a single image URL from Unsplash.
 * Optimized for recipe-specific images with caching.
 */
export async function getUnsplashImageAction(query: string): Promise<string | null> {
  // Normalize query to be recipe-specific
  const normalizedQuery = query.toLowerCase().includes('recipe') || query.toLowerCase().includes('food') || query.toLowerCase().includes('dish')
    ? query
    : `${query} recipe food dish`;
  
  // Return the cached image URL if it exists (in-memory)
  if (imageCache.has(normalizedQuery)) {
    return imageCache.get(normalizedQuery)!;
  }
  
  if (!process.env.UNSPLASH_API_KEY) {
    console.warn('Unsplash API key is not configured. Skipping image fetch.');
    return null;
  }

  // Create Unsplash API client
  const unsplash = createUnsplashApi({
    accessKey: process.env.UNSPLASH_API_KEY,
  });

  try {
    // Use more specific query for recipe images
    const searchQuery = normalizedQuery.includes('recipe') 
      ? normalizedQuery 
      : `${normalizedQuery} recipe food cooking`;
    
    const result = await unsplash.search.getPhotos({
      query: searchQuery,
      perPage: 1,
      orientation: 'landscape',
    });
    
    // Handle different response structures from unsplash-js
    // The library can return either { type: 'success', response: {...} } or directly { response: {...} }
    const response = (result as any).type === 'success' 
      ? (result as any).response 
      : (result as any).response || result;
    
    // Handle error response
    if ((result as any).type === 'error') {
      console.warn(`Unsplash API error for query "${searchQuery}":`, (result as any).errors);
      return null;
    }
    
    if (response && response.results && response.results.length > 0) {
      const imageUrl = response.results[0].urls?.regular;
      if (imageUrl) {
        // Cache in memory
        imageCache.set(normalizedQuery, imageUrl);
        return imageUrl;
      }
    }
    
    console.warn(`No Unsplash image found for query: "${searchQuery}"`);
    return null;
  } catch (error) {
    console.error(`Error fetching image from Unsplash for query "${normalizedQuery}":`, error);
    // Return null instead of throwing to allow graceful degradation
    return null;
  }
}

/**
 * Action to get a video URL from Pexels.
 */
export async function getPexelsVideoAction(query: string): Promise<string | null> {
  if (!process.env.PEXELS_API_KEY) {
    console.warn('Pexels API key is not configured. Skipping video fetch.');
    return null;
  }

  const client = createPexelsClient(process.env.PEXELS_API_KEY);

  try {
    const response = await client.videos.search({ query, per_page: 1 });
    
    if ('videos' in response && response.videos.length > 0) {
      const video = response.videos[0];
      // Find a good quality, but compressed video file.
      const videoFile = video.video_files.find(f => f.quality === 'hd' && f.width === 1920) 
        || video.video_files.find(f => f.quality === 'hd') 
        || video.video_files[0];
        
      return videoFile?.link || null;
    }

    console.warn(`No Pexels video found for query: "${query}"`);
    return null;
  } catch (error) {
    console.error(`Error fetching video from Pexels for query "${query}":`, error);
    return null;
  }
}

/**
 * Action to save a recipe for a logged-in user.
 */
export async function saveRecipeAction(data: z.infer<typeof saveRecipeSchema>) {
  try {
    // 1. Authenticate user
    const token = (await cookies()).get('token')?.value;
    if (!token) {
      return { success: false, message: 'You must be logged in to save a recipe.' };
    }
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not defined');
    }
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    const userId = decodedToken.id;

    // 2. Validate data
    const validatedData = saveRecipeSchema.safeParse(data);
    if (!validatedData.success) {
      return { success: false, message: 'Invalid recipe data.' };
    }

    await connectToDB();

    // 3. Create and save the new recipe
    const newSavedRecipe = new SavedRecipe({
      userId,
      ...validatedData.data,
    });
    
    await newSavedRecipe.save();

    return { success: true, message: 'Recipe saved successfully!' };

  } catch (error: any) {
     // Handle unique constraint error
    if (error.code === 11000) {
      return { success: false, message: 'You have already saved this recipe.' };
    }
    console.error('Error saving recipe:', error);
    return { success: false, message: 'An error occurred while saving the recipe.' };
  }
}

export async function listSavedRecipesAction() {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) return [];
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    await connectToDB();
    const recipes = await SavedRecipe.find({ userId: decoded.id }).sort({ createdAt: -1 }).lean();
    return recipes.map((r: any) => ({
      id: r._id.toString(),
      recipeName: r.recipeName,
      ingredients: r.ingredients,
      instructions: r.instructions,
      prepTime: r.prepTime,
      cookTime: r.cookTime,
      nutritionalInformation: r.nutritionalInformation,
      imageHint: r.imageHint,
      createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
    }));
  } catch (e) {
    console.error('Error listing saved recipes:', e);
    return [];
  }
}

export async function deleteSavedRecipeAction(id: string) {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) return { success: false };
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    await connectToDB();
    const res = await SavedRecipe.deleteOne({ _id: id, userId: decoded.id });
    return { success: res.deletedCount === 1 };
  } catch (e) {
    console.error('Error deleting saved recipe:', e);
    return { success: false };
  }
}

// --- Account settings ---
const updateUserSchema = z.object({
  name: z.string().min(3).optional(),
  password: z.string().min(6).optional(),
});

export async function updateUserAction(prevState: any, formData: FormData) {
  const token = (await cookies()).get('token')?.value;
  if (!token) return { success: false, message: 'Not authenticated' };
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
  const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };

  const data = Object.fromEntries(formData.entries());
  const parsed = updateUserSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, message: 'Invalid data' };
  }

  try {
    await connectToDB();
    const updates: any = {};
    if (parsed.data.name) updates.name = parsed.data.name;
    if (parsed.data.password) {
      const salt = await bcryptjs.genSalt(10);
      updates.password = await bcryptjs.hash(parsed.data.password, salt);
    }
    const user = await User.findByIdAndUpdate(decoded.id, updates, { new: true }).select('name email');
    if (!user) return { success: false, message: 'User not found' };

    // Re-issue JWT with new name if changed
    const newToken = jwt.sign({ id: user._id, name: user.name, email: user.email }, process.env.JWT_SECRET!, { expiresIn: '1d' });
    const cookieStore = await cookies();
    cookieStore.set('token', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24,
      path: '/',
    });
    return { success: true };
  } catch (e) {
    console.error('Error updating user:', e);
    return { success: false, message: 'Failed to update account' };
  }
}

// --- Meal Plan Actions ---

const saveMealPlanSchema = z.object({
  title: z.string().optional(),
  startDate: z.string(), // ISO date
  duration: z.number().int().min(1),
  recommendedCalories: z.number().int(),
  dailyPlans: z.array(z.object({
    day: z.number().int(),
    breakfast: z.string().optional(),
    lunch: z.string().optional(),
    dinner: z.string().optional(),
  }))
});

export async function saveMealPlanAction(data: z.infer<typeof saveMealPlanSchema>) {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) return { success: false, message: 'You must be logged in to save a meal plan.' };
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    const userId = decoded.id;

    const parsed = saveMealPlanSchema.safeParse(data);
    if (!parsed.success) return { success: false, message: 'Invalid meal plan data.' };

    await connectToDB();

    const entries = parsed.data.dailyPlans.flatMap((d) => {
      const date = new Date(parsed.data.startDate);
      date.setDate(date.getDate() + (d.day - 1));
      const items: Array<{ date: Date; mealType: 'breakfast' | 'lunch' | 'dinner'; itemName: string; calories?: number; done?: boolean }> = [];
      const parse = (s?: string | null) => {
        if (!s) return null;
        const parts = s.split(' (');
        const name = parts[0];
        const caloriesText = parts[1] || '';
        const match = caloriesText.match(/(\d+)/);
        const cal = match ? parseInt(match[1], 10) : undefined;
        return { name, cal };
      };
      const b = parse(d.breakfast); if (b) items.push({ date, mealType: 'breakfast', itemName: b.name, calories: b.cal });
      const l = parse(d.lunch); if (l) items.push({ date, mealType: 'lunch', itemName: l.name, calories: l.cal });
      const dn = parse(d.dinner); if (dn) items.push({ date, mealType: 'dinner', itemName: dn.name, calories: dn.cal });
      return items;
    });

    const plan = new MealPlan({
      userId,
      title: parsed.data.title || `Meal Plan starting ${new Date(parsed.data.startDate).toLocaleDateString()}`,
      startDate: new Date(parsed.data.startDate),
      duration: parsed.data.duration,
      recommendedCalories: parsed.data.recommendedCalories,
      entries,
    });
    await plan.save();
    return { success: true, id: plan._id.toString() };
  } catch (e) {
    console.error('Error saving meal plan:', e);
    return { success: false, message: 'Failed to save meal plan.' };
  }
}

export async function listMealPlansAction() {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) return [];
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    await connectToDB();
    const plans = await MealPlan.find({ userId: decoded.id }).sort({ createdAt: -1 }).lean();
    return plans.map((p: any) => ({
      id: p._id.toString(),
      title: p.title,
      startDate: p.startDate instanceof Date ? p.startDate.toISOString() : p.startDate,
      duration: p.duration,
      recommendedCalories: p.recommendedCalories,
      entries: (p.entries || []).map((e: any) => ({
        id: e._id ? e._id.toString() : undefined,
        date: e.date instanceof Date ? e.date.toISOString() : e.date,
        mealType: e.mealType,
        itemName: e.itemName,
        calories: e.calories,
        done: Boolean(e.done),
      })),
      createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
    }));
  } catch (e) {
    console.error('Error listing meal plans:', e);
    return [];
  }
}

export async function deleteMealPlanAction(id: string) {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) return { success: false };
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    await connectToDB();
    const res = await MealPlan.deleteOne({ _id: id, userId: decoded.id });
    return { success: res.deletedCount === 1 };
  } catch (e) {
    console.error('Error deleting meal plan:', e);
    return { success: false };
  }
}

export async function toggleMealDoneAction(planId: string, entryIndex: number, done: boolean) {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) return { success: false };
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    await connectToDB();
    const plan = await MealPlan.findOne({ _id: planId, userId: decoded.id });
    if (!plan) return { success: false };
    if (!plan.entries[entryIndex]) return { success: false };
    plan.entries[entryIndex].done = done;
    await plan.save();
    return { success: true };
  } catch (e) {
    console.error('Error toggling meal done:', e);
    return { success: false };
  }
}

// --- Contact Actions ---
const contactSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  message: z.string().min(10),
});

export async function saveContactAction(prevState: any, formData: FormData) {
  try {
    const raw = Object.fromEntries(formData.entries());
    const parsed = contactSchema.safeParse(raw);
    if (!parsed.success) {
      return { success: false, message: 'Please fill all fields correctly (name ≥ 2, valid email, message ≥ 10 characters).' };
    }

    const token = (await cookies()).get('token')?.value;
    let userId: string | undefined;
    if (token && process.env.JWT_SECRET) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
        userId = decoded.id;
      } catch {}
    }

    await connectToDB();
    const doc = new Contact({
      userId,
      name: parsed.data.name,
      email: parsed.data.email,
      message: parsed.data.message,
    });
    await doc.save();
    return { success: true };
  } catch (e) {
    console.error('Error saving contact:', e);
    return { success: false, message: 'Failed to send message' };
  }
}

/**
 * Action to get ingredient freshness status.
 * Returns null if API fails - allows fallback logic in UI.
 */
export async function getIngredientFreshnessAction(
  data: GetIngredientFreshnessInput
): Promise<GetIngredientFreshnessOutput | null> {
  try {
    return await getIngredientFreshness(data);
  } catch (error) {
    console.error('Error in getIngredientFreshnessAction:', error);
    // Return null instead of throwing - allows UI to use fallback logic
    return null;
  }
}

/**
 * Action to generate recipes from selected ingredients.
 * Returns null if API fails - allows UI to show fallback message.
 */
export async function generateRecipesFromSelectedAction(
  data: GenerateRecipesFromSelectedInput
): Promise<GenerateRecipesFromSelectedOutput | null> {
  // Check cache first
  const cacheKey = generateCacheKey('selected-recipes', JSON.stringify(data.ingredients));
  const cached = getCachedData<GenerateRecipesFromSelectedOutput>(cacheKey);
  if (cached) {
    return cached;
  }
  
  try {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise<GenerateRecipesFromSelectedOutput | null>((resolve) => {
      setTimeout(() => resolve(null), 30000); // 30 second timeout
    });
    
    const recipePromise = generateRecipesFromSelected(data);
    const result = await Promise.race([recipePromise, timeoutPromise]);
    
    // Cache successful results
    if (result) {
      setCachedData(cacheKey, result);
    }
    
    return result;
  } catch (error) {
    console.error('Error in generateRecipesFromSelectedAction:', error);
    
    // Check cache on error
    const errorCache = getCachedData<GenerateRecipesFromSelectedOutput>(cacheKey);
    if (errorCache) {
      return errorCache;
    }
    
    // Return null instead of throwing - allows UI to handle gracefully
    return null;
  }
}

/**
 * Action to generate recipes from expiring ingredients.
 * Returns null if API fails - allows UI to show fallback message.
 */
export async function generateRecipesFromExpiringAction(
  data: GenerateRecipesFromExpiringInput
): Promise<GenerateRecipesFromExpiringOutput | null> {
  // Check cache first
  const cacheKey = generateCacheKey('expiring-recipes', JSON.stringify(data.expiringIngredients));
  const cached = getCachedData<GenerateRecipesFromExpiringOutput>(cacheKey);
  if (cached) {
    return cached;
  }
  
  try {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise<GenerateRecipesFromExpiringOutput | null>((resolve) => {
      setTimeout(() => resolve(null), 30000); // 30 second timeout
    });
    
    const recipePromise = generateRecipesFromExpiring(data);
    const result = await Promise.race([recipePromise, timeoutPromise]);
    
    // Cache successful results
    if (result) {
      setCachedData(cacheKey, result);
    }
    
    return result;
  } catch (error) {
    console.error('Error in generateRecipesFromExpiringAction:', error);
    
    // Check cache on error
    const errorCache = getCachedData<GenerateRecipesFromExpiringOutput>(cacheKey);
    if (errorCache) {
      return errorCache;
    }
    
    // Return null instead of throwing - allows UI to handle gracefully
    return null;
  }
}

// --- Ingredient Actions ---
const ingredientSchema = z.object({
  name: z.string().min(1, 'Ingredient name is required'),
  quantity: z.string().min(1, 'Quantity is required'),
  expiryDate: z.string().optional(),
  status: z.enum(['fresh', 'soon', 'expired']).optional(),
  daysUntilExpiry: z.number().optional(),
  imageUrl: z.string().optional(),
});

export async function saveIngredientAction(data: z.infer<typeof ingredientSchema>) {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) {
      return { success: false, message: 'You must be logged in to save an ingredient.' };
    }
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not defined');
    }
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    const userId = decodedToken.id;

    const validatedData = ingredientSchema.safeParse(data);
    if (!validatedData.success) {
      return { success: false, message: 'Invalid ingredient data.' };
    }

    await connectToDB();

    const newIngredient = new Ingredient({
      userId,
      ...validatedData.data,
      expiryDate: validatedData.data.expiryDate ? new Date(validatedData.data.expiryDate) : undefined,
    });
    
    await newIngredient.save();

    return { 
      success: true, 
      message: 'Ingredient saved successfully!',
      ingredient: {
        id: newIngredient._id.toString(),
        name: newIngredient.name,
        quantity: newIngredient.quantity,
        expiryDate: newIngredient.expiryDate?.toISOString().split('T')[0],
        status: newIngredient.status,
        daysUntilExpiry: newIngredient.daysUntilExpiry,
        imageUrl: newIngredient.imageUrl,
      }
    };
  } catch (error: any) {
    console.error('Error saving ingredient:', error);
    return { success: false, message: 'An error occurred while saving the ingredient.' };
  }
}

export async function listIngredientsAction() {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) return [];
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    await connectToDB();
    const ingredients = await Ingredient.find({ userId: decoded.id }).sort({ createdAt: -1 }).lean();
    return ingredients.map((ing: any) => ({
      id: ing._id.toString(),
      name: ing.name,
      quantity: ing.quantity,
      expiryDate: ing.expiryDate ? ing.expiryDate.toISOString().split('T')[0] : undefined,
      status: ing.status || 'fresh',
      daysUntilExpiry: ing.daysUntilExpiry,
      imageUrl: ing.imageUrl,
    }));
  } catch (e) {
    console.error('Error listing ingredients:', e);
    return [];
  }
}

export async function updateIngredientAction(id: string, data: Partial<z.infer<typeof ingredientSchema>>) {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) {
      return { success: false, message: 'You must be logged in to update an ingredient.' };
    }
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not defined');
    }
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    const userId = decodedToken.id;

    await connectToDB();

    const updateData: any = { ...data };
    if (data.expiryDate) {
      updateData.expiryDate = new Date(data.expiryDate);
    }

    const ingredient = await Ingredient.findOneAndUpdate(
      { _id: id, userId },
      updateData,
      { new: true }
    );

    if (!ingredient) {
      return { success: false, message: 'Ingredient not found or you do not have permission to update it.' };
    }

    return { 
      success: true, 
      message: 'Ingredient updated successfully!',
      ingredient: {
        id: ingredient._id.toString(),
        name: ingredient.name,
        quantity: ingredient.quantity,
        expiryDate: ingredient.expiryDate?.toISOString().split('T')[0],
        status: ingredient.status,
        daysUntilExpiry: ingredient.daysUntilExpiry,
        imageUrl: ingredient.imageUrl,
      }
    };
  } catch (error: any) {
    console.error('Error updating ingredient:', error);
    return { success: false, message: 'An error occurred while updating the ingredient.' };
  }
}

export async function deleteIngredientAction(id: string) {
  try {
    const token = (await cookies()).get('token')?.value;
    if (!token) return { success: false };
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string };
    await connectToDB();
    const res = await Ingredient.deleteOne({ _id: id, userId: decoded.id });
    return { success: res.deletedCount === 1 };
  } catch (e) {
    console.error('Error deleting ingredient:', e);
    return { success: false };
  }
}
