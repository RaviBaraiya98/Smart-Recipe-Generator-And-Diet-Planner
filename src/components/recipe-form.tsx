'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useEffect } from 'react';
import { useDebounce } from '@/hooks/use-debounce';

const formSchema = z.object({
  ingredients: z.string().min(10, {
    message: 'Please enter at least a few ingredients (min. 10 characters).',
  }),
  dietaryPreferences: z.array(z.string()).optional(),
});

type RecipeFormProps = {
  onGenerate: (ingredients: string, dietaryPreferences?: string) => void;
  isLoading: boolean;
  initialIngredients?: string;
};

export function RecipeForm({
  onGenerate,
  isLoading,
  initialIngredients = '',
}: RecipeFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ingredients: initialIngredients,
      dietaryPreferences: [],
    },
  });

  useEffect(() => {
    if(initialIngredients){
      form.setValue('ingredients', initialIngredients)
    }
  }, [initialIngredients, form]);


  async function onSubmit(values: z.infer<typeof formSchema>) {
    onGenerate(values.ingredients, values.dietaryPreferences?.join(', '));
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="ingredients"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Textarea
                  placeholder="e.g., chicken breast, broccoli, garlic, olive oil..."
                  className="min-h-[120px] text-base rounded-2xl shadow-inner bg-muted/50 border-border focus:border-primary/50 focus:ring-primary/50"
                  {...field}
                />
              </FormControl>
              <FormMessage className="pl-4" />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isLoading} className="w-full rounded-full text-lg font-bold shadow-lg hover:shadow-xl transition-shadow duration-300" size="lg">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Crafting your recipe ideas...
            </>
          ) : (
            <>
            <Sparkles className="mr-2 h-5 w-5" />
            Generate with AI
            </>
          )}
        </Button>
      </form>
    </Form>
  );
}
