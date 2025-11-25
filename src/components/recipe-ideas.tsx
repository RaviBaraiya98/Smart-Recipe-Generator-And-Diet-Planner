
'use client';

import type {
  GenerateRecipeIdeasOutput,
  RecipeIdea,
} from '@/ai/schemas/recipe-ideas';
import { Card, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Loader2, ArrowRight } from 'lucide-react';
import { UnsplashImage } from './unsplash-image';

type RecipeIdeasProps = {
  ideas: GenerateRecipeIdeasOutput;
  onSelectIdea: (idea: RecipeIdea) => void;
  isLoading: boolean;
  selectedIdea: RecipeIdea | null;
};

export function RecipeIdeas({
  ideas,
  onSelectIdea,
  isLoading,
  selectedIdea,
}: RecipeIdeasProps) {
  return (
    <div className="w-full max-w-6xl text-center">
       <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl text-primary mb-4">
        Here are some ideas!
      </h2>
      <p className="text-muted-foreground md:text-xl mb-8">
        Select a recipe to see the full details.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {ideas.map((idea, index) => (
          <Card
            key={index}
            className="text-left hover:border-primary/50 transition-all flex flex-col overflow-hidden shadow-sm hover:shadow-lg"
          >
            <div className="relative h-48 w-full">
               <UnsplashImage hint={idea.recipeName} alt={idea.recipeName} fill className="object-cover"/>
            </div>
            <div className="p-6 flex flex-col flex-grow">
              <CardTitle className="mb-2 text-xl">{idea.recipeName}</CardTitle>
              <CardDescription className="flex-grow text-base">{idea.description}</CardDescription>
              <Button
                onClick={() => onSelectIdea(idea)}
                disabled={isLoading}
                className="w-full mt-4"
                variant="outline"
              >
                {isLoading && selectedIdea?.recipeName === idea.recipeName ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    View Recipe <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
