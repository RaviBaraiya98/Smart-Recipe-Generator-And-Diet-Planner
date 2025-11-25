
'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { User as UserIcon } from 'lucide-react';

export function DashboardMenu() {
  const { loggedIn } = useAuth();

  if (!loggedIn) {
    return null;
  }

  return (
    <Button asChild variant="ghost" className="relative h-9 w-9 rounded-full">
      <Link href="/dashboard">
        <Avatar className="h-9 w-9">
            <AvatarFallback>
              <UserIcon className="h-5 w-5" />
            </AvatarFallback>
        </Avatar>
      </Link>
    </Button>
  );
}
