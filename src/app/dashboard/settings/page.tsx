'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { updateUserAction } from '@/lib/actions';
import { useActionState, useEffect } from 'react';

export default function SettingsPage() {
  const { user, setLoggedIn } = useAuth();
  const [state, formAction] = useActionState(updateUserAction, null);
  const { toast } = useToast();

  useEffect(() => {
    if (!state) return;
    if ((state as any).success) {
      toast({ title: 'Account Updated', description: 'Your changes have been saved.' });
      setLoggedIn(true); // keep logged in, token refreshed server-side
    } else if ((state as any).message) {
      toast({ title: 'Update failed', description: (state as any).message, variant: 'destructive' });
    }
  }, [state, toast, setLoggedIn]);

  return (
    <div className="container mx-auto px-4 py-12">
      <Card className="max-w-xl mx-auto">
        <CardHeader>
          <CardTitle>Account Settings</CardTitle>
          <CardDescription>Update your profile and password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-6">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={user?.name || ''} placeholder="Your name" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" value={user?.email || ''} readOnly disabled />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">New Password</Label>
              <Input id="password" name="password" type="password" placeholder="••••••••" />
            </div>
            <Button type="submit">Save Changes</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}


