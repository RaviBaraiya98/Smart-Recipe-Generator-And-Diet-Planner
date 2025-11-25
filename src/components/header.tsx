'use client'

import { Button } from '@/components/ui/button';
import { ChefHat, Moon, Sun } from 'lucide-react';
import Link from 'next/link';
import { useTheme } from "next-themes"
import { useAuth } from '@/hooks/use-auth';
import { useEffect, useState } from 'react';
import { DashboardMenu } from './dashboard-menu';

export function Header() {
  const { theme, setTheme } = useTheme()
  const { loggedIn } = useAuth();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <header className="bg-background/80 backdrop-blur-sm sticky top-0 z-50 border-b">
      <div className="container mx-auto px-4 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center space-x-2">
          <ChefHat className="h-8 w-8 text-primary" />
          <span className="text-2xl font-bold tracking-tight">
            CookQuick
          </span>
        </Link>
        
        {isMounted && (
            <div className="flex items-center space-x-4">
                <nav className="hidden md:flex items-center space-x-6">
                    <Link href="/" className="text-foreground/80 hover:text-primary transition-colors font-medium">Home</Link>
                    <Link href="/generate" className="text-foreground/80 hover:text-primary transition-colors font-medium">Generate Recipe</Link>
                    <Link href="/meal-planner" className="text-foreground/80 hover:text-primary transition-colors font-medium">Diet Planner</Link>
                    <Link href="/features" className="text-foreground/80 hover:text-primary transition-colors font-medium">Features</Link>
                    <Link href="/contact" className="text-foreground/80 hover:text-primary transition-colors font-medium">Contact</Link>
                </nav>
                <div className="flex items-center space-x-2">
                    {loggedIn ? (
                      <DashboardMenu />
                    ) : (
                      <Button asChild>
                          <Link href="/signin">Sign In</Link>
                      </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                        aria-label="Toggle theme"
                    >
                        <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                        <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                    </Button>
                </div>
            </div>
        )}
      </div>
    </header>
  );
}
