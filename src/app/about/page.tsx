
import { UnsplashImage } from '@/components/unsplash-image';
import { Target, Users } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="bg-background">
        <section className="w-full py-12 md:py-24 lg:py-32 bg-primary/5 text-center">
            <div className="container px-4 md:px-6">
                <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl">About CookQuick</h1>
                <p className="max-w-[700px] mx-auto text-muted-foreground md:text-xl mt-4">
                    Learn more about our mission, our team, and how we're changing the way people cook.
                </p>
            </div>
        </section>

        <section className="w-full py-12 md:py-24 lg:py-32">
            <div className="container px-4 md:px-6 grid md:grid-cols-2 gap-12 items-center">
                <div>
                    <h2 className="text-3xl font-bold tracking-tighter mb-4 flex items-center gap-3"><Target className="w-8 h-8 text-primary"/> Our Mission</h2>
                    <p className="text-muted-foreground text-lg">
                        Our mission is to make cooking accessible, fun, and sustainable for everyone. We believe that technology can help reduce food waste, encourage healthier eating habits, and bring creativity back to the kitchen. By leveraging artificial intelligence, we provide personalized recipes and meal plans that fit your lifestyle and preferences.
                    </p>
                </div>
                <div className="flex justify-center">
                    <UnsplashImage hint="food sharing" alt="Team mission" width={500} height={350} className="rounded-xl shadow-lg"/>
                </div>
            </div>
        </section>

        <section className="w-full py-12 md:py-24 lg:py-32 bg-muted/50">
            <div className="container px-4 md:px-6 text-center">
                <h2 className="text-3xl font-bold tracking-tighter mb-10 flex items-center gap-3 justify-center"><Users className="w-8 h-8 text-primary"/> Meet the Team</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    {teamMembers.map(member => (
                        <div key={member.name} className="flex flex-col items-center space-y-3">
                            <h3 className="font-bold text-lg">{member.name}</h3>
                            <p className="text-primary font-medium">{member.role}</p>
                            <p className="text-muted-foreground text-sm">{member.bio}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>

    </div>
);
}

const teamMembers = [
    { name: "Ravi Baraiya", role: "Backend Developer", bio: "The architect of our AI engine and backend systems."},
    { name: "Mohit Barad", role: "Backend Developer", bio: "Crafting beautiful and intuitive experiences for our users." },
    { name: "Vraj Patel", role: "Frontend Developer", bio: "Teaching our AI to be a smarter and more creative chef." },
    { name: "Shrey Patel", role: "Frontend Developer", bio: "Spreading the word about how we are revolutionizing the kitchen." },
];
