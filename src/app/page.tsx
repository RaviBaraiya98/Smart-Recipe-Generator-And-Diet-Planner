
import { HeroSection } from '@/components/hero-section';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { UnsplashImage } from '@/components/unsplash-image';
import {
    ChefHat,
    LayoutDashboard,
    Mic,
    PieChart,
    Replace,
    Target,
} from 'lucide-react';
import Link from 'next/link';
 

export default function HomePage() {
  return (
    <div className="bg-background text-foreground font-sans">
      <HeroSection />

      {/* Key Features Section */}
      <section
        id="features"
        className="w-full py-12 md:py-24 lg:py-32 bg-background"
      >
        <div className="container px-4 md:px-6">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
              A Feature for Every Need
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {featureList.map((feature, i) => (
              <Card
                key={i}
                className="text-center hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 bg-card border rounded-xl"
              >
                <CardHeader className="items-center">
                  <div className="p-4 bg-primary/10 rounded-full mb-4">
                    {feature.icon}
                  </div>
                  <CardTitle>{feature.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="w-full py-12 md:py-24 lg:py-32 bg-muted"
      >
        <div className="container px-4 md:px-6">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
              How It Works in 3 Easy Steps
            </h2>
          </div>
          <div className="relative grid md:grid-cols-3 gap-12">
            <div className="absolute top-1/3 left-0 w-full h-0.5 bg-border/50 hidden md:block" />
            {howItWorksSteps.map((step, i) => (
              <div
                key={i}
                className="relative flex flex-col items-center text-center space-y-4"
              >
                <div className="relative z-10 flex items-center justify-center w-24 h-24 rounded-full bg-background text-primary-foreground border-8 border-muted p-4">
                  {step.icon}
                </div>
                <h3 className="text-xl font-semibold mt-4">{step.title}</h3>
                <p className="text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Recipe Preview Section */}
      <section
        id="popular-recipes"
        className="w-full py-12 md:py-24 lg:py-32 bg-background"
      >
        <div className="container px-4 md:px-6">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
              Popular Recipes
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {popularRecipes.map((recipe, i) => (
              <Card
                key={i}
                className="overflow-hidden group transform transition-all duration-300 hover:scale-105 hover:shadow-2xl rounded-xl"
              >
                <div className="relative h-56">
                  <UnsplashImage
                    hint={recipe.aiHint}
                    alt={recipe.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <Button asChild variant="default">
                      <Link
                        href={`/recipe/${encodeURIComponent(recipe.title)}`}
                      >
                        View Recipe
                      </Link>
                    </Button>
                  </div>
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold text-lg mb-1">{recipe.title}</h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    {recipe.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      

      {/* Final CTA Section */}
      <section id="cta" className="w-full py-20 md:py-32 text-center bg-muted">
        <div className="container px-4 md:px-6">
          <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl mb-6">
            Ready to Transform Your Cooking?
          </h2>
          <Button
            asChild
            size="lg"
            className="rounded-full px-12 py-7 text-xl font-semibold hover:scale-105 transition-transform"
          >
            <Link href="/generate">Get Started Free</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

const featureList = [
  {
    name: 'Smart Recipe Generator',
    description: 'Instant recipes from ingredients.',
    icon: <ChefHat className="w-10 h-10 text-primary" />,
  },
  {
    name: 'Personalized Diet Planner',
    description: 'Weekly meal plans for your goals.',
    icon: <Target className="w-10 h-10 text-secondary" />,
  },
  {
    name: 'Nutrition Predictor',
    description: 'Calories & macros per recipe.',
    icon: <PieChart className="w-10 h-10 text-secondary" />,
  },
  {
    name: 'Voice-Guided Cooking',
    description: 'Hands-free instructions.',
    icon: <Mic className="w-10 h-10 text-primary" />,
  },
  {
    name: 'Meal Logging Dashboard',
    description: 'Track your diet trends.',
    icon: <LayoutDashboard className="w-10 h-10 text-secondary" />,
  },
  {
    name: 'Ingredient Substitution',
    description: 'Smart alternatives for ingredients.',
    icon: <Replace className="w-10 h-10 text-primary" />,
  },
];

const howItWorksSteps = [
  {
    title: 'Define Your Profile',
    description: 'Tell us about your dietary needs, goals, and preferences.',
    icon: (
      <svg
        className="w-full h-full"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="10" r="3" />
        <path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />
      </svg>
    ),
  },
  {
    title: 'Generate Your Plan',
    description: 'Our AI crafts personalized recipes and plans in seconds.',
    icon: (
      <svg
        className="w-full h-full"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
        <path d="M15.5 8.5L12 12l-3.5 3.5" />
        <path d="M12 12l3.5 3.5" />
        <path d="M8.5 8.5L12 12" />
      </svg>
    ),
  },
  {
    title: 'Cook & Enjoy',
    description:
      'Follow easy instructions and track your meals with a single click.',
    icon: (
      <svg
        className="w-full h-full"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 12c0-2.39-1.36-4.46-3.43-5.5A8 8 0 1 0 12 20a8 8 0 0 0 7.3-4.66" />
        <path d="M12 2v2" />
        <path d="M12 8v4" />
        <path d="m15 5-1 1" />
      </svg>
    ),
  },
];

const popularRecipes = [
  {
    title: 'Spaghetti with Tomato & Basil',
    description:
      'A classic Italian dish that is simple to make and full of flavor.',
    aiHint:
      'A beautiful plate of spaghetti with fresh tomato sauce and basil leaves on top, beautifully lit',
  },
  {
    title: 'Chicken Alfredo Pasta',
    description:
      'Creamy, cheesy, and oh-so-satisfying, this is comfort food at its best.',
    aiHint:
      'A rich and creamy bowl of chicken alfredo pasta, garnished with fresh parsley and black pepper',
  },
  {
    title: 'Avocado Toast with Egg',
    description:
      'A healthy and delicious breakfast that is perfect for any day of the week.',
    aiHint:
      'A piece of artisanal toast with perfectly mashed avocado, a sunny-side-up egg, and a sprinkle of chili flakes',
  },
  {
    title: 'Vegan Buddha Bowl',
    description:
      'A vibrant and nutritious bowl packed with fresh vegetables and grains.',
    aiHint:
      'A colorful and healthy vegan buddha bowl with quinoa, chickpeas, roasted sweet potatoes, and mixed greens',
  },
  {
    title: 'Thai Green Curry',
    description: 'A spicy and fragrant curry with coconut milk and fresh herbs.',
    aiHint: 'steaming bowl of thai green curry with basil and chili',
  },
  {
    title: 'Berry Smoothie Bowl',
    description: 'A refreshing and healthy breakfast topped with granola and berries.',
    aiHint: 'smoothie bowl with berries and granola beautifully styled',
  },
  {
    title: 'Grilled Salmon with Lemon',
    description: 'Perfectly grilled salmon fillet with a zesty lemon-garlic glaze.',
    aiHint: 'grilled salmon fillet with lemon slices and herbs on a plate',
  },
  {
    title: 'Margherita Pizza',
    description: 'Classic thin-crust pizza topped with tomato, mozzarella, and basil.',
    aiHint: 'margherita pizza with fresh basil leaves and melted mozzarella',
  },
];

const testimonials = [
  {
    quote:
      "This app saved me so much time and I'm wasting less food. I love it!",
    name: 'Jessica Miller',
    role: 'Student User',
    aiHint: 'woman portrait',
  },
  {
    quote:
      'The personalized diet planner was a game-changer for my fitness goals. Finally helped me lose that last 5kg!',
    name: 'David Chen',
    role: 'Fitness Enthusiast',
    aiHint: 'man portrait',
  },
  {
    quote:
      "As someone who isn't a confident cook, the voice-guided instructions are a lifesaver. Highly recommended!",
    name: 'Sophia Rodriguez',
    role: 'Home Cook',
    aiHint: 'person cooking',
  },
];
