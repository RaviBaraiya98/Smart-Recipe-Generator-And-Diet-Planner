
'use client';

import type { GenerateMealPlanOutput } from '@/ai/schemas/meal-plan';
import { LoadingOverlay } from '@/components/loading-overlay';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UnsplashImage } from '@/components/unsplash-image';
import { useAuth } from '@/hooks/use-auth';
import { usePreventSpam } from '@/hooks/use-prevent-spam';
import { useToast } from '@/hooks/use-toast';
import { generateMealPlanAction, getRecipeDetailsAction, saveMealPlanAction, saveRecipeAction } from '@/lib/actions';
import { generateCacheKey, getCachedData } from '@/lib/cache';
import { zodResolver } from '@hookform/resolvers/zod';
import { Carrot, Coffee, Dumbbell, HeartPulse, Leaf, Loader2, Salad, Sparkles, Utensils } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';


const mealPlanSchema = z.object({
  gender: z.enum(['male', 'female']),
  height: z.coerce.number().positive('Height must be positive'),
  weight: z.coerce.number().positive('Weight must be positive'),
  age: z.coerce.number().positive().int('Age must be a whole number'),
  goal: z.enum(['lose_weight', 'gain_muscle', 'eat_healthy']),
  activityLevel: z.enum(['sedentary', 'moderate', 'active']),
  dietaryPreference: z.enum(['none', 'vegan', 'paleo', 'keto', 'vegetarian']),
  duration: z.coerce.number().min(1).max(14).int(),
});

type MealPlanFormValues = z.infer<typeof mealPlanSchema>;

export default function MealPlannerPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [mealPlan, setMealPlan] = useState<GenerateMealPlanOutput | null>(null);
  const { toast } = useToast();
  const { loggedIn, loading: authLoading } = useAuth();
  const router = useRouter();
  const preventSpam = usePreventSpam(2000);
  
  // Load cached meal plan on mount
  useEffect(() => {
    const weekKey = new Date().toISOString().split('T')[0].slice(0, 7);
    const defaultValues = form.getValues();
    const cacheKey = generateCacheKey('meal-plan', `${weekKey}-${JSON.stringify(defaultValues)}`);
    const cached = getCachedData<GenerateMealPlanOutput>(cacheKey);
    if (cached) {
      setMealPlan(cached);
    }
  }, []);

  const form = useForm<MealPlanFormValues>({
    resolver: zodResolver(mealPlanSchema),
    defaultValues: {
      gender: 'male',
      age: '' as any,
      height: '' as any,
      weight: '' as any,
      goal: 'eat_healthy',
      activityLevel: 'moderate',
      dietaryPreference: 'none',
      duration: 7,
    },
  });

  const onSubmit = (values: MealPlanFormValues) => {
    preventSpam(async () => {
      setIsLoading(true);
      setMealPlan(null);
      try {
        const result = await generateMealPlanAction(values);
        setMealPlan(result);
      } catch (error) {
        toast({
          title: 'Error Generating Meal Plan',
          description: error instanceof Error ? error.message : 'An unknown error occurred.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    });
  };
  
  const getMealHint = (mealName: string, mealType: 'breakfast' | 'lunch' | 'dinner') => {
    if (mealName.toLowerCase().includes('salad')) return 'healthy salad';
    if (mealName.toLowerCase().includes('oatmeal')) return 'oatmeal bowl';
    if (mealName.toLowerCase().includes('pancakes')) return 'pancakes breakfast';
    if (mealName.toLowerCase().includes('chicken')) return 'grilled chicken dish';
    if (mealName.toLowerCase().includes('salmon')) return 'baked salmon';
    if (mealName.toLowerCase().includes('smoothie')) return 'fruit smoothie';
    return `${mealType} food`;
  }

  const handleSaveMeal = async (mealName: string) => {
    if (authLoading) return;
    if (!loggedIn) {
      router.push('/signin');
      return;
    }
    try {
      const details = await getRecipeDetailsAction({ recipeName: mealName });
      const recipe = details.recipe;
      const result = await saveRecipeAction({
        recipeName: recipe.recipeName,
        ingredients: recipe.ingredients || '',
        instructions: recipe.instructions || '',
        prepTime: recipe.prepTime,
        cookTime: recipe.cookTime,
        nutritionalInformation: recipe.nutritionalInformation,
        imageHint: recipe.recipeName,
      });
      if (result.success) {
        toast({ title: 'Saved', description: 'Recipe added to your saved recipes.' });
      } else {
        toast({ title: 'Could not save', description: result.message, variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to save this recipe. Please try again.', variant: 'destructive' });
    }
  };

  const renderMeal = (meal: string | undefined, mealType: 'breakfast' | 'lunch' | 'dinner', icon: React.ReactNode) => {
    if(!meal) return null;
    const parts = meal.split(' (');
    const mealName = parts[0];
    const calories = parts[1] ? `(${parts[1]}` : '';
    return (
        <Link href={`/recipe/${encodeURIComponent(mealName)}`} className="block hover:no-underline">
          <Card className="flex flex-col overflow-hidden shadow-sm hover:shadow-lg transition-shadow duration-300">
              <div className="relative h-40 w-full">
                  <UnsplashImage
                      hint={getMealHint(mealName, mealType)}
                      alt={mealName}
                      fill
                      className="object-cover"
                  />
                   <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                   <div className="absolute bottom-0 left-0 p-4">
                      <div className="flex items-center gap-2">
                          <div className="p-2 bg-background/80 backdrop-blur-sm rounded-full text-primary">{icon}</div>
                          <h4 className="font-bold text-lg text-white shadow-md">{mealType.charAt(0).toUpperCase() + mealType.slice(1)}</h4>
                      </div>
                  </div>
              </div>
              <div className="p-4 bg-background flex-grow">
                  <p className="font-semibold text-lg">{mealName}</p>
                  <p className="text-sm text-muted-foreground">{calories}</p>
                  <div className="mt-4 flex gap-2">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        router.push(`/recipe/${encodeURIComponent(mealName)}`);
                      }}
                    >
                      View Recipe
                    </Button>
                    <Button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleSaveMeal(mealName); }} className="w-full">Add</Button>
                  </div>
              </div>
          </Card>
        </Link>
    );
  }

  return (
    <div className="bg-background">
      <LoadingOverlay isLoading={isLoading} message="Generating your personalized meal plan..." />
         <section className="relative w-full py-20 md:py-32 lg:py-40 text-center text-white overflow-hidden">
            <div className="absolute inset-0">
                <UnsplashImage
                    hint="healthy food ingredients flat lay"
                    alt="Healthy ingredients"
                    fill
                    className="object-cover"
                />
                 <div className="absolute inset-0 bg-black/60" />
            </div>
            <div className="container relative px-4 md:px-6">
                <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl text-white">Your Personal AI Nutritionist</h1>
                <p className="max-w-[700px] mx-auto text-white/90 md:text-xl mt-4">
                    Craft a meal plan that fits your body, goals, and lifestyle. Fill in your details and let our AI do the heavy lifting.
                </p>
            </div>
        </section>

        <div className="container mx-auto px-4 py-12 grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 h-fit lg:sticky top-24">
            <Card className="shadow-lg border-t-4 border-primary">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-3"><Sparkles className="w-6 h-6 text-primary"/> Create Your Plan</CardTitle>
                <CardDescription>Provide your info to generate a personalized plan.</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField control={form.control} name="age" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Age</FormLabel>
                          <FormControl><Input type="number" placeholder="e.g., 25" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}/>
                       <FormField control={form.control} name="gender" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                           <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="female">Female</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}/>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField control={form.control} name="height" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Height (cm)</FormLabel>
                            <FormControl><Input type="number" placeholder="e.g., 180" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}/>
                        <FormField control={form.control} name="weight" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Weight (kg)</FormLabel>
                            <FormControl><Input type="number" placeholder="e.g., 75" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}/>
                    </div>
                     <FormField control={form.control} name="activityLevel" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Activity Level</FormLabel>
                           <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select activity level" /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="sedentary">Sedentary (little to no exercise)</SelectItem>
                              <SelectItem value="moderate">Moderate (3-5 days/week)</SelectItem>
                              <SelectItem value="active">Active (6-7 days/week)</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}/>
                      <FormField control={form.control} name="goal" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Your Goal</FormLabel>
                           <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select your goal" /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="lose_weight">Lose Weight</SelectItem>
                              <SelectItem value="gain_muscle">Gain Muscle</SelectItem>
                              <SelectItem value="eat_healthy">Eat Healthy</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}/>
                      <FormField control={form.control} name="dietaryPreference" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Dietary Preference</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="Select a diet" /></SelectTrigger></FormControl>
                              <SelectContent>
                                  <SelectItem value="none">None</SelectItem>
                                  <SelectItem value="vegan">Vegan</SelectItem>
                                  <SelectItem value="vegetarian">Vegetarian</SelectItem>
                                  <SelectItem value="paleo">Paleo</SelectItem>
                                  <SelectItem value="keto">Keto</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}/>
                      <FormField control={form.control} name="duration" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Plan Duration (Days)</FormLabel>
                            <FormControl><Input type="number" placeholder="e.g., 7" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}/>
                    <Button type="submit" className="w-full" disabled={isLoading} size="lg">
                      {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating...</> : <><Sparkles className="mr-2 h-4 w-4" /> Generate My Plan</>}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
          
          <div className="lg:col-span-8">
            {isLoading && (
              <Card className="flex flex-col items-center justify-center p-10 min-h-[500px]">
                <Loader2 className="w-16 h-16 animate-spin text-primary mb-6" />
                <h3 className="text-2xl font-semibold tracking-tight">Crafting Your Perfect Meal Plan...</h3>
                <p className="text-muted-foreground mt-2">The AI is calculating your needs and picking recipes.</p>
              </Card>
            )}
            
            {mealPlan ? (
              <div className="space-y-8">
                 <Card className="shadow-lg border bg-muted/30">
                    <CardHeader className="text-center">
                    <CardTitle className="text-3xl font-bold">Your {mealPlan.duration}-Day Meal Plan</CardTitle>
                    <CardDescription className="text-lg">Recommended Daily Intake: <span className="font-bold text-primary">{mealPlan.recommendedCalories} Calories</span></CardDescription>
                    </CardHeader>
                 </Card>
                 <div className="flex justify-end">
                   <Button
                     onClick={async () => {
                       try {
                         if (authLoading) return;
                         if (!loggedIn) { router.push('/signin'); return; }
                         const start = new Date();
                         const res = await saveMealPlanAction({
                           title: undefined,
                           startDate: start.toISOString(),
                           duration: mealPlan.duration,
                           recommendedCalories: mealPlan.recommendedCalories,
                           dailyPlans: mealPlan.dailyPlans,
                         });
                         if ((res as any)?.success) {
                           toast({ title: 'Meal Plan Saved', description: 'You can view it in your dashboard.' });
                         } else {
                           toast({ title: 'Failed to save', description: (res as any)?.message || 'Try again', variant: 'destructive' });
                         }
                       } catch (e: any) {
                         toast({ title: 'Error', description: e?.message || 'Could not save meal plan', variant: 'destructive' });
                       }
                     }}
                   >
                     Save This Plan
                   </Button>
                 </div>

                {mealPlan.dailyPlans.map((day, index) => (
                    <Card key={index} className="overflow-hidden">
                        <CardHeader className="bg-muted/50 border-b">
                            <CardTitle className="text-2xl font-semibold">Day {day.day}</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {renderMeal(day.breakfast, 'breakfast', <Coffee className="w-6 h-6"/>)}
                            {renderMeal(day.lunch, 'lunch', <Salad className="w-6 h-6"/>)}
                            {renderMeal(day.dinner, 'dinner', <Utensils className="w-6 h-6"/>)}
                        </CardContent>
                    </Card>
                ))}
              </div>
            ) : !isLoading && (
               <Card className="flex flex-col items-center justify-center text-center p-10 min-h-[500px] border-dashed">
                <div className="p-6 bg-primary/10 rounded-full mb-6">
                    <Leaf className="w-16 h-16 text-primary"/>
                </div>
                <CardHeader>
                  <CardTitle className="text-3xl font-semibold">Your Custom Plan Awaits</CardTitle>
                  <CardDescription className="mt-2 text-lg max-w-md mx-auto">Fill out the form to generate a personalized meal plan tailored to your needs and goals.</CardDescription>
                </CardHeader>
                 <CardContent className="w-full max-w-md space-y-6">
                   <div className="grid grid-cols-3 gap-4 text-center">
                     <div className="flex flex-col items-center gap-2 p-4 bg-muted/50 rounded-lg">
                       <HeartPulse className="w-8 h-8 text-secondary"/>
                       <p className="font-semibold">Healthy Eating</p>
                     </div>
                      <div className="flex flex-col items-center gap-2 p-4 bg-muted/50 rounded-lg">
                       <Dumbbell className="w-8 h-8 text-secondary"/>
                       <p className="font-semibold">Muscle Gain</p>
                     </div>
                      <div className="flex flex-col items-center gap-2 p-4 bg-muted/50 rounded-lg">
                       <Carrot className="w-8 h-8 text-secondary"/>
                       <p className="font-semibold">Weight Loss</p>
                     </div>
                   </div>
                 </CardContent>
              </Card>
            )}
          </div>
        </div>
    </div>
  );
}
