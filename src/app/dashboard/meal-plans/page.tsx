'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { deleteMealPlanAction, listMealPlansAction, toggleMealDoneAction } from '@/lib/actions';
import { Loader2, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type Entry = {
  date: string | Date;
  mealType: 'breakfast' | 'lunch' | 'dinner';
  itemName: string;
  calories?: number;
  done?: boolean;
};

type Plan = {
  id: string;
  title: string;
  startDate: string | Date;
  duration: number;
  recommendedCalories: number;
  entries: Entry[];
  createdAt: string | Date;
};

export default function DashboardMealPlansPage() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await listMealPlansAction();
        if (!mounted) return;
        setPlans(data as any);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const progressByPlan = useMemo(() => {
    if (!plans) return {} as Record<string, { done: number; total: number }>;
    return Object.fromEntries(
      plans.map(p => {
        const total = p.entries.length;
        const done = p.entries.filter(e => e.done).length;
        return [p.id, { done, total }];
      })
    );
  }, [plans]);

  const handleDelete = async (id: string) => {
    setBusy(id);
    try {
      const res = await deleteMealPlanAction(id);
      if (res.success) {
        setPlans(prev => (prev || []).filter(p => p.id !== id));
        toast({ title: 'Deleted', description: 'Meal plan removed.' });
      } else {
        toast({ title: 'Delete failed', description: 'Please try again.', variant: 'destructive' });
      }
    } finally {
      setBusy(null);
    }
  };

  const toggleDone = async (planId: string, index: number, next: boolean) => {
    setBusy(`${planId}:${index}`);
    try {
      const res = await toggleMealDoneAction(planId, index, next);
      if (res.success) {
        setPlans(prev => (prev || []).map(p => p.id !== planId ? p : { ...p, entries: p.entries.map((e, i) => i === index ? { ...e, done: next } : e) }));
      }
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin"/> Loading meal plans...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle>My Meal Plans</CardTitle>
        </CardHeader>
        <CardContent>
          {(!plans || plans.length === 0) ? (
            <div className="text-muted-foreground">No saved meal plans yet. Go to the Meal Planner and click "Save This Plan".</div>
          ) : (
            plans.map(plan => (
              <div key={plan.id} className="mb-10">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="font-semibold">{plan.title}</div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(plan.startDate).toLocaleDateString()} • {plan.duration} days • {progressByPlan[plan.id]?.done}/{progressByPlan[plan.id]?.total} done
                    </div>
                  </div>
                  <Button variant="destructive" size="sm" onClick={() => handleDelete(plan.id)} disabled={busy === plan.id}>
                    <Trash2 className="h-4 w-4 mr-1"/> Delete
                  </Button>
                </div>

                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[140px]">Date</TableHead>
                        <TableHead>Meal</TableHead>
                        <TableHead>Food</TableHead>
                        <TableHead className="w-[120px] text-right">Calories</TableHead>
                        <TableHead className="w-[100px]">Done</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {plan.entries.map((e, i) => (
                        <TableRow key={i}>
                          <TableCell>{new Date(e.date).toLocaleDateString()}</TableCell>
                          <TableCell className="capitalize">{e.mealType}</TableCell>
                          <TableCell>{e.itemName}</TableCell>
                          <TableCell className="text-right">{e.calories ?? '-'}</TableCell>
                          <TableCell>
                            <Checkbox
                              checked={!!e.done}
                              onCheckedChange={(v) => toggleDone(plan.id, i, Boolean(v))}
                              disabled={busy === `${plan.id}:${i}`}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}


