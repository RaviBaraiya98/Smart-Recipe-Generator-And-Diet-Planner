
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChefHat, Target, PieChart, Mic, LayoutDashboard, Replace, CheckCircle, Zap } from 'lucide-react';
import Image from 'next/image';
import { UnsplashImage } from '@/components/unsplash-image';

export default function FeaturesPage() {
  return (
    <div className="bg-background">
        <section className="w-full py-12 md:py-24 lg:py-32 bg-primary/5 text-center">
            <div className="container px-4 md:px-6">
                <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl">Our Features</h1>
                <p className="max-w-[700px] mx-auto text-muted-foreground md:text-xl mt-4">
                    Discover how CookQuick revolutionizes your kitchen experience.
                </p>
            </div>
        </section>

        <section className="w-full py-12 md:py-24 lg:py-32">
            <div className="container px-4 md:px-6 grid gap-16">
                {featureDetails.map((feature, index) => (
                    <div key={feature.title} className={`grid md:grid-cols-2 gap-12 items-center ${index % 2 !== 0 ? 'md:grid-flow-col-dense' : ''}`}>
                        <div className={`space-y-4 ${index % 2 !== 0 ? 'md:col-start-2' : ''}`}>
                            <div className="inline-block rounded-lg bg-primary/10 px-3 py-1 text-sm text-primary font-medium mb-3">Feature</div>
                            <h2 className="text-3xl font-bold tracking-tighter flex items-center gap-3">{feature.icon} {feature.title}</h2>
                            <p className="text-muted-foreground text-lg">
                                {feature.description}
                            </p>
                            <ul className="space-y-2">
                                {feature.points.map(point => (
                                    <li key={point} className="flex items-center gap-3">
                                        <CheckCircle className="w-5 h-5 text-green-500" />
                                        <span className="text-muted-foreground">{point}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className={`flex justify-center ${index % 2 !== 0 ? 'md:col-start-1' : ''}`}>
                            <UnsplashImage hint={feature.aiHint} alt={feature.title} width={550} height={350} className="rounded-xl shadow-lg"/>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    </div>
  );
}

const featureDetails = [
    { 
        title: "Smart Recipe Generator", 
        description: "Turn your leftover ingredients into delicious meals. Our AI scans what you have and instantly suggests creative recipes, reducing food waste and sparking inspiration.", 
        icon: <ChefHat className="w-8 h-8 text-primary"/>,
        points: ["Get recipes from a list of ingredients.", "Discover new flavor combinations.", "Filter by cuisine, prep time, and more."],
        aiHint: "recipe generation"
    },
    { 
        title: "Personalized Diet Planner", 
        description: "Achieve your health goals with customized weekly meal plans. Whether you're aiming for weight loss, muscle gain, or balanced nutrition, our AI tailors a plan just for you.", 
        icon: <Target className="w-8 h-8 text-primary"/>,
        points: ["Set dietary goals and preferences.", "Generate shopping lists automatically.", "Track your progress over time."],
        aiHint: "diet planning"
    },
    { 
        title: "Nutrition Predictor", 
        description: "Stay informed about what you eat. Get detailed nutritional information, including calories, macronutrients (protein, carbs, fat), and micronutrients for every recipe.", 
        icon: <PieChart className="w-8 h-8 text-primary"/>,
        points: ["Instant calorie and macro breakdown.", "Visualize nutrition with charts.", "Align recipes with your dietary needs."],
        aiHint: "nutrition analysis"
    },
    { 
        title: "Voice-Guided Cooking", 
        description: "Enjoy a seamless, hands-free cooking experience. Our voice assistant guides you through each recipe step, so you can focus on cooking without touching your screen.", 
        icon: <Mic className="w-8 h-8 text-primary"/>,
        points: ["Start, pause, and navigate recipes with voice.", "Ask for ingredient quantities or reminders.", "Keep your hands clean and focused."],
        aiHint: "voice command cooking"
    },
];
