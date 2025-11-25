
import Link from 'next/link';
import { Instagram, Twitter, Linkedin } from 'lucide-react';
import { Button } from './ui/button';
import { ChefHat } from 'lucide-react';

export function Footer() {
    return (
        <footer className="bg-muted text-foreground">
            <div className="container mx-auto px-4 md:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
                <div className="flex flex-col gap-4">
                     <Link href="/" className="flex items-center space-x-2">
                        <ChefHat className="h-8 w-8 text-primary" />
                        <span className="text-xl font-bold tracking-tight">
                            CookQuick
                        </span>
                    </Link>
                    <p className="text-muted-foreground text-sm">Your AI-powered kitchen assistant for smarter cooking and healthier living.</p>
                     <div className="flex space-x-4 mt-4">
                        <Link href="#" className="text-muted-foreground hover:text-primary"><Instagram /></Link>
                        <Link href="#" className="text-muted-foreground hover:text-primary"><Twitter /></Link>
                        <Link href="#" className="text-muted-foreground hover:text-primary"><Linkedin /></Link>
                    </div>
                </div>
                <div>
                    <h3 className="font-bold text-lg mb-4">Company</h3>
                    <ul className="space-y-2">
                        <li><Link href="/about" className="text-muted-foreground hover:text-primary">About Us</Link></li>
                        <li><Link href="/features" className="text-muted-foreground hover:text-primary">Features</Link></li>
                        <li><Link href="/contact" className="text-muted-foreground hover:text-primary">Contact</Link></li>
                        <li><Link href="#" className="text-muted-foreground hover:text-primary">Privacy Policy</Link></li>
                    </ul>
                </div>
                <div>
                    <h3 className="font-bold text-lg mb-4">Quick Links</h3>
                    <ul className="space-y-2">
                        <li><Link href="/generate" className="text-muted-foreground hover:text-primary">Generate Recipe</Link></li>
                        <li><Link href="/meal-planner" className="text-muted-foreground hover:text-primary">Diet Planner</Link></li>
                        <li><Link href="/#popular-recipes" className="text-muted-foreground hover:text-primary">Popular Recipes</Link></li>
                        <li><Link href="/#testimonials" className="text-muted-foreground hover:text-primary">Testimonials</Link></li>
                    </ul>
                </div>
                 <div>
                    <h3 className="font-bold text-lg mb-4">Get Started</h3>
                    <p className="text-muted-foreground text-sm mb-4">Ready to revolutionize your kitchen? Sign up for free and start exploring.</p>
                    <Button asChild>
                        <Link href="/signup">Sign Up</Link>
                    </Button>
                </div>
            </div>
            <div className="container mx-auto px-4 md:px-6 mt-8 text-center text-muted-foreground text-sm border-t border-border py-6">
                © {new Date().getFullYear()} CookQuick. Made with ❤️ by Team AI-Chef.
            </div>
        </footer>
    );
}
