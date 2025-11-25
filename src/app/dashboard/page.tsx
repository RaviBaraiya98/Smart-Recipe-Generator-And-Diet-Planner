
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/use-auth';
import { BookMarked, LogOut, Settings, ShoppingBag, User, Utensils } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardPage() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push('/signin');
  };

  // Avoid navigating during render; redirect unauthenticated users after mount
  useEffect(() => {
    if (!loading && !user) {
      router.push('/signin');
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex items-center gap-4">
                <Skeleton className="h-16 w-16 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-4 w-64" />
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
            </div>
             <div className="text-center">
                 <Skeleton className="h-10 w-24 mx-auto" />
            </div>
        </div>
      </div>
    );
  }

  if (!user) {
    // Render nothing while redirecting
    return null;
  }

  return (
    <div className="bg-muted/40 min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto space-y-8">
            <header className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="p-4 bg-primary/10 rounded-full flex-shrink-0">
                    <User className="h-12 w-12 text-primary" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold">Welcome, {user.name}!</h1>
                    <p className="text-muted-foreground">{user.email}</p>
                </div>
            </header>

            <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <DashboardCard 
                    href="/dashboard/recipes"
                    icon={<BookMarked className="w-8 h-8"/>} 
                    title="My Recipes" 
                    description="View and manage your saved recipes."
                />
                 <DashboardCard 
                    href="/dashboard/meal-plans"
                    icon={<Utensils className="w-8 h-8"/>} 
                    title="Meal Planner" 
                    description="Plan your weekly meals and stay organized."
                />
                 <DashboardCard
                    href="/dashboard/settings"
                    icon={<Settings className="w-8 h-8"/>}
                    title="Account Settings"
                    description="Update your profile and password."
                />
                 <DashboardCard 
                    href="/dashboard/pantry"
                    icon={<ShoppingBag className="w-8 h-8"/>} 
                    title="Kitchen" 
                    description="Manage your Kitchen items and ingredients."
                />
            </main>

            <footer className="text-center pt-8 border-t">
                <Button onClick={handleLogout} variant="outline">
                    <LogOut className="mr-2 h-4 w-4" />
                    Log Out
                </Button>
            </footer>
        </div>
      </div>
    </div>
  );
}

interface DashboardCardProps {
    href: string;
    icon: React.ReactNode;
    title: string;
    description: string;
}

function DashboardCard({ href, icon, title, description }: DashboardCardProps) {
    return (
         <Link href={href} className="block hover:no-underline">
            <Card className="h-full hover:shadow-lg hover:-translate-y-1 transition-transform duration-300">
                <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-2">
                    <div className="p-3 bg-secondary/10 rounded-full text-secondary">
                        {icon}
                    </div>
                    <CardTitle className="text-xl">{title}</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">{description}</p>
                </CardContent>
            </Card>
        </Link>
    )
}
