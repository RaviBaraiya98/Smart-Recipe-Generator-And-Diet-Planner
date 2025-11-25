'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { deleteSavedRecipeAction, listSavedRecipesAction } from '@/lib/actions';
import { ExternalLink, Loader2, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type SavedRecipe = {
  id: string;
  recipeName: string;
  createdAt?: string;
};

export default function SavedRecipesPage() {
  const [recipes, setRecipes] = useState<SavedRecipe[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;
    (async () => {
      const data = await listSavedRecipesAction();
      if (!mounted) return;
      setRecipes((data as any).map((r: any) => ({ id: r.id, recipeName: r.recipeName, createdAt: r.createdAt })));
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, []);

  const onDelete = async (id: string) => {
    setBusyId(id);
    try {
      const res = await deleteSavedRecipeAction(id);
      if (res.success) {
        setRecipes(prev => (prev || []).filter(r => r.id !== id));
        toast({ title: 'Deleted', description: 'Recipe removed.' });
      }
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin"/> Loading recipes...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle>My Recipes</CardTitle>
        </CardHeader>
        <CardContent>
          {(!recipes || recipes.length === 0) ? (
            <div className="text-muted-foreground">No saved recipes yet. Open a recipe and click “Save Recipe”.</div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recipe</TableHead>
                    <TableHead className="w-[180px]">Added</TableHead>
                    <TableHead className="w-[140px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recipes.map(r => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.recipeName}</TableCell>
                      <TableCell>{r.createdAt ? new Date(r.createdAt).toLocaleString() : '-'}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Link href={`/recipe/${encodeURIComponent(r.recipeName)}`} className="inline-flex">
                          <Button variant="outline" size="sm"><ExternalLink className="h-4 w-4 mr-1"/> View</Button>
                        </Link>
                        <Button variant="destructive" size="sm" onClick={() => onDelete(r.id)} disabled={busyId === r.id}><Trash2 className="h-4 w-4 mr-1"/> Delete</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


