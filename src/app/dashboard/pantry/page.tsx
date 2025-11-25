'use client';

import { LoadingOverlay } from '@/components/loading-overlay';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { usePreventSpam } from '@/hooks/use-prevent-spam';
import {
  deleteIngredientAction,
  generateRecipesFromSelectedAction,
  getIngredientFreshnessAction,
  getUnsplashImageAction,
  listIngredientsAction,
  saveIngredientAction,
  updateIngredientAction
} from '@/lib/actions';
import { calculateExpiryStatus, getStatusColorClass, getStatusGradientClass, getStatusOverlayClass, getStatusText } from '@/lib/utils/expiry';
import { format } from 'date-fns';
import {
  AlertTriangle,
  Check,
  ChefHat,
  Edit,
  Plus,
  ShoppingBag,
  Trash2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

interface Ingredient {
  id: string;
  name: string;
  quantity: string;
  expiryDate?: string;
  status: 'fresh' | 'soon' | 'expired';
  daysUntilExpiry?: number;
  imageUrl?: string;
  imageLoading?: boolean;
}

interface Recipe {
  title: string;
  ingredients: string[];
  steps: string[];
  nutrition: {
    calories: number;
    protein: string;
    carbs: string;
    fat: string;
  };
}


export default function KitchenPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [showRecipes, setShowRecipes] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingIngredients, setIsLoadingIngredients] = useState(true);
  
  // Form state
  const [ingredientName, setIngredientName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  
  // Edit state
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/signin');
    }
  }, [loading, user, router]);

  // Load ingredients from database on mount - FAST LOAD
  useEffect(() => {
    if (!user) {
      setIsLoadingIngredients(false);
      return;
    }
    
    async function loadIngredients() {
      try {
        const savedIngredients = await listIngredientsAction();
        if (savedIngredients && savedIngredients.length > 0) {
          // Convert database format to component format - FAST
          const formattedIngredients: Ingredient[] = savedIngredients.map(ing => ({
            id: ing.id,
            name: ing.name,
            quantity: ing.quantity,
            expiryDate: ing.expiryDate,
            status: ing.status as 'fresh' | 'soon' | 'expired',
            daysUntilExpiry: ing.daysUntilExpiry,
            imageUrl: ing.imageUrl, // Use cached images from DB
          }));
          setIngredients(formattedIngredients);
        }
        setIsLoadingIngredients(false);
      } catch (error) {
        console.error('Error loading ingredients:', error);
        setIsLoadingIngredients(false);
      }
    }
    
    loadIngredients();
  }, [user]);

  // Load images for ingredients that don't have them yet - LAZY LOAD (after initial render)
  useEffect(() => {
    // Wait a bit after ingredients load to not block initial render
    if (isLoadingIngredients) return;
    
    const ingredientsNeedingImages = ingredients.filter(
      ing => !ing.imageUrl && !ing.imageLoading && !ing.id.startsWith('temp-')
    );
    
    if (ingredientsNeedingImages.length === 0) return;
    
    // Lazy load images after a short delay to prioritize initial render
    const timeoutId = setTimeout(() => {
      // Batch load images - limit to 5 at a time for performance
      const batchSize = 5;
      const batches = [];
      for (let i = 0; i < ingredientsNeedingImages.length; i += batchSize) {
        batches.push(ingredientsNeedingImages.slice(i, i + batchSize));
      }
      
      batches.forEach((batch, batchIndex) => {
        // Stagger batches slightly
        setTimeout(() => {
          // Mark all in batch as loading at once
          setIngredients(prev => prev.map(ing => 
            batch.some(b => b.id === ing.id) ? { ...ing, imageLoading: true } : ing
          ));
          
          // Load all images in batch in parallel
          Promise.all(
            batch.map(ingredient => 
              getUnsplashImageAction(`${ingredient.name} ingredient food`)
                .then(url => ({ id: ingredient.id, url }))
                .catch(() => ({ id: ingredient.id, url: null }))
            )
          ).then(results => {
            // Update all at once for better performance
            setIngredients(prev => prev.map(ing => {
              const result = results.find(r => r.id === ing.id);
              if (result) {
                const updated = { ...ing, imageLoading: false };
                if (result.url) {
                  updated.imageUrl = result.url;
                  // Save to database in background
                  setTimeout(() => {
                    updateIngredientAction(ing.id, { imageUrl: result.url || undefined }).catch(() => {});
                  }, 0);
                }
                return updated;
              }
              return ing;
            }));
          });
        }, batchIndex * 200); // Stagger batches by 200ms
      });
    }, 300); // Wait 300ms after ingredients load
    
    return () => clearTimeout(timeoutId);
  }, [ingredients.length, isLoadingIngredients]); // Only run when count changes or loading completes

  // Prevent spam clicking - define early
  const preventSpam = usePreventSpam(1000);

  // Use utility function instead of inline calculation
  const getExpiryStatus = useCallback((expiryDate?: string) => {
    return calculateExpiryStatus(expiryDate);
  }, []);

  // Smart fallback freshness detection without API
  const getSmartFreshnessStatus = (ingredientName: string, expiryDate?: string): { status: 'fresh' | 'soon' | 'expired', daysUntilExpiry?: number } => {
    // If expiry date provided, use it directly
    if (expiryDate) {
      return getExpiryStatus(expiryDate);
    }
    
    // Fallback: Use ingredient type knowledge for common items
    const name = ingredientName.toLowerCase();
    const perishableKeywords = ['milk', 'cheese', 'yogurt', 'meat', 'chicken', 'fish', 'eggs', 'lettuce', 'spinach', 'berries', 'banana', 'tomato', 'cucumber'];
    const longLastingKeywords = ['rice', 'pasta', 'flour', 'sugar', 'salt', 'oil', 'vinegar', 'honey', 'canned', 'jar', 'bottle'];
    
    const isPerishable = perishableKeywords.some(keyword => name.includes(keyword));
    const isLongLasting = longLastingKeywords.some(keyword => name.includes(keyword));
    
    // Default to fresh, but can be enhanced with more logic
    return { status: 'fresh' };
  };

  const handleAddIngredient = async () => {
    if (!ingredientName.trim() || !quantity.trim()) {
      alert('Please fill in ingredient name and quantity');
      return;
    }

    const trimmedName = ingredientName.trim();
    const trimmedQuantity = quantity.trim();
    
    // INSTANT UPDATE: Add ingredient immediately with fallback status (optimistic update)
    const expiryInfo = getSmartFreshnessStatus(trimmedName, expiryDate);
    const tempId = `temp-${Date.now()}`;
    const newIngredient: Ingredient = {
      id: tempId,
      name: trimmedName,
      quantity: trimmedQuantity,
      expiryDate: expiryDate || undefined,
      status: expiryInfo.status,
      daysUntilExpiry: expiryInfo.daysUntilExpiry,
      imageLoading: true,
    };

    // Add immediately - no waiting for API
    setIngredients([...ingredients, newIngredient]);
    setIngredientName('');
    setQuantity('');
    setExpiryDate('');
    setIsAdding(false);

    // Save to database and fetch image/freshness in parallel
    Promise.all([
      saveIngredientAction({
        name: trimmedName,
        quantity: trimmedQuantity,
        expiryDate: expiryDate || undefined,
        status: expiryInfo.status,
        daysUntilExpiry: expiryInfo.daysUntilExpiry,
      }).catch(() => null),
      getUnsplashImageAction(`${trimmedName} ingredient food`).catch(() => null),
      getIngredientFreshnessAction({
        ingredientName: trimmedName,
        expiryDate: expiryDate || undefined,
      }).catch(() => null)
    ]).then(([saveResult, imageUrl, freshnessResult]) => {
      // Update with database ID and API results
      setIngredients(prev => prev.map(ing => {
        if (ing.id === tempId) {
          const updated: Ingredient = {
            ...ing,
            id: saveResult?.ingredient?.id || tempId, // Use database ID if available
            imageUrl: imageUrl || ing.imageUrl,
            imageLoading: false,
          };
          
          // Defer database updates to avoid render issues
          setTimeout(() => {
            // Update status if API returned a result
            if (freshnessResult && !expiryDate && saveResult?.ingredient?.id) {
              updateIngredientAction(saveResult.ingredient.id, {
                status: freshnessResult.status,
                daysUntilExpiry: freshnessResult.daysUntilExpiry,
                imageUrl: imageUrl || undefined,
              }).catch(() => {});
            } else if (imageUrl && saveResult?.ingredient?.id) {
              // Update image URL in database
              updateIngredientAction(saveResult.ingredient.id, {
                imageUrl: imageUrl,
              }).catch(() => {});
            }
          }, 0);
          
          // Update status if API returned a result (for UI)
          if (freshnessResult && !expiryDate) {
            updated.status = freshnessResult.status;
            updated.daysUntilExpiry = freshnessResult.daysUntilExpiry;
          }
          
          return updated;
        }
        return ing;
      }));
    }).catch(() => {
      // Mark image loading as complete even if failed
      setIngredients(prev => prev.map(ing => 
        ing.id === tempId ? { ...ing, imageLoading: false } : ing
      ));
    });
  };

  const handleSelectIngredient = useCallback((id: string) => {
    setSelectedIngredients(prev => 
      prev.includes(id) 
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  }, []);

  const handleGenerateRecipes = useCallback(() => {
    preventSpam(async () => {
      if (selectedIngredients.length === 0) {
        alert('Please select at least one ingredient');
        return;
      }

      setIsGenerating(true);
      try {
        const selectedNames = ingredients
          .filter(ing => selectedIngredients.includes(ing.id))
          .map(ing => ing.name);

        const result = await generateRecipesFromSelectedAction({
          ingredients: selectedNames,
        });

        if (result && result.recipes && result.recipes.length > 0) {
          setRecipes(result.recipes);
          setShowRecipes(true);
        } else {
          alert('The recipe service is temporarily unavailable. Please try again in a moment, or the API may be overloaded.');
        }
      } catch (error) {
        console.error('Error generating recipes:', error);
        alert('Failed to generate recipes. The service may be temporarily unavailable. Please try again later.');
      } finally {
        setIsGenerating(false);
      }
    });
  }, [selectedIngredients, ingredients, preventSpam]);

  const handleGenerateExpiringRecipes = () => {
    const expiringItems = ingredients.filter(ing => 
      ing.status === 'soon' || ing.status === 'expired'
    );

    if (expiringItems.length === 0) {
      alert('No expiring ingredients found');
      return;
    }

    // Navigate to recipes page with data in URL params (fast, no API call needed)
    // Pass ALL available ingredients (not just expiring ones) so recipes only use what's available
    const expiringData = encodeURIComponent(JSON.stringify(
      expiringItems.map(ing => ({
        name: ing.name,
        daysUntilExpiry: ing.daysUntilExpiry || 0,
      }))
    ));
    
    // Pass ALL ingredients as available ingredients - this ensures recipes only use what's in the pantry
    const availableData = encodeURIComponent(JSON.stringify(
      ingredients.map(ing => ing.name.toLowerCase().trim())
    ));

    router.push(`/dashboard/pantry/expiring-recipes?ingredients=${expiringData}&available=${availableData}`);
  };

  const handleEdit = (ingredient: Ingredient) => {
    setEditingIngredient(ingredient);
    setIsEditDialogOpen(true);
  };

  const handleUpdateIngredient = async () => {
    if (!editingIngredient) return;

    const ingredientId = editingIngredient.id;
    
    // INSTANT UPDATE: Update immediately with fallback status
    const expiryInfo = editingIngredient.expiryDate 
      ? getExpiryStatus(editingIngredient.expiryDate)
      : getSmartFreshnessStatus(editingIngredient.name, editingIngredient.expiryDate);

    const updatedIngredient = { 
      ...editingIngredient, 
      status: expiryInfo.status, 
      daysUntilExpiry: expiryInfo.daysUntilExpiry 
    };

    setIngredients(ingredients.map(ing =>
      ing.id === ingredientId ? updatedIngredient : ing
    ));
    setIsEditDialogOpen(false);
    setEditingIngredient(null);

    // Save to database (only if not a temp ID) - defer to avoid render issues
    if (!ingredientId.startsWith('temp-')) {
      setTimeout(() => {
        updateIngredientAction(ingredientId, {
          name: updatedIngredient.name,
          quantity: updatedIngredient.quantity,
          expiryDate: updatedIngredient.expiryDate,
          status: updatedIngredient.status,
          daysUntilExpiry: updatedIngredient.daysUntilExpiry,
        }).catch(error => {
          console.error('Error updating ingredient in database:', error);
        });
      }, 0);
    }

    // Try to enhance with API result in background (non-blocking)
    if (!editingIngredient.expiryDate) {
      getIngredientFreshnessAction({
        ingredientName: editingIngredient.name,
        expiryDate: editingIngredient.expiryDate || undefined,
      }).then(freshnessResult => {
        if (freshnessResult) {
          setIngredients(prev => prev.map(ing =>
            ing.id === ingredientId
              ? { ...ing, status: freshnessResult.status, daysUntilExpiry: freshnessResult.daysUntilExpiry }
              : ing
          ));
          // Update in database if not temp ID - defer to avoid render issues
          if (!ingredientId.startsWith('temp-')) {
            setTimeout(() => {
              updateIngredientAction(ingredientId, {
                status: freshnessResult.status,
                daysUntilExpiry: freshnessResult.daysUntilExpiry,
              }).catch(() => {});
            }, 0);
          }
        }
      }).catch(() => {
        // Silently fail - already have fallback status
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this ingredient?')) {
      // Optimistic update - remove from UI immediately
      setIngredients(ingredients.filter(ing => ing.id !== id));
      setSelectedIngredients(selectedIngredients.filter(sid => sid !== id));
      
      // Delete from database (only if not a temp ID)
      if (!id.startsWith('temp-')) {
        deleteIngredientAction(id).catch(error => {
          console.error('Error deleting ingredient from database:', error);
          // Reload ingredients if delete failed
          listIngredientsAction().then(savedIngredients => {
            if (savedIngredients && savedIngredients.length > 0) {
              const formattedIngredients: Ingredient[] = savedIngredients.map(ing => ({
                id: ing.id,
                name: ing.name,
                quantity: ing.quantity,
                expiryDate: ing.expiryDate,
                status: ing.status as 'fresh' | 'soon' | 'expired',
                daysUntilExpiry: ing.daysUntilExpiry,
                imageUrl: ing.imageUrl,
              }));
              setIngredients(formattedIngredients);
            }
          });
        });
      }
    }
  };

  // Memoize computed values
  const expiringItems = useMemo(() => 
    ingredients.filter(ing => ing.status === 'soon' || ing.status === 'expired'),
    [ingredients]
  );

  if (loading || isLoadingIngredients) {
    return (
      <div className="bg-muted/40 min-h-screen">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="text-center sm:text-left">
              <div className="h-12 w-64 bg-muted animate-pulse rounded mb-3" />
              <div className="h-6 w-96 bg-muted animate-pulse rounded" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => (
                <div key={i} className="h-[140px] w-full bg-muted animate-pulse rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="bg-muted/40 min-h-screen">
      <LoadingOverlay isLoading={isGenerating} message="Generating delicious recipes..." />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <header className="text-center sm:text-left">
            <h1 className="text-4xl sm:text-5xl font-bold mb-3 bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent">
              My Kitchen
            </h1>
            <p className="text-muted-foreground text-lg">Manage your ingredients and reduce food waste</p>
          </header>

          {/* Expiry Alerts Section */}
          {expiringItems.length > 0 && (
            <Alert className="bg-yellow-50 border-yellow-200">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertTitle className="text-yellow-800">Soon-to-Expire Ingredients</AlertTitle>
              <AlertDescription className="text-yellow-700">
                You have {expiringItems.length} ingredient(s) that are expiring soon or have expired.
                <Button 
                  onClick={handleGenerateExpiringRecipes}
                  disabled={isGenerating}
                  className="mt-2"
                  variant="outline"
                >
                  <ChefHat className="mr-2 h-4 w-4" />
                  Show Recipes to Use Them Before They Expire
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Add Ingredient Section */}
          <Card className="border-2 shadow-lg bg-gradient-to-br from-background to-muted/50">
            <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-t-lg">
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
                Add Ingredient
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ingredient-name" className="font-semibold">Ingredient Name</Label>
                  <Input
                    id="ingredient-name"
                    value={ingredientName}
                    onChange={(e) => setIngredientName(e.target.value)}
                    placeholder="e.g., Garlic"
                    className="h-11 border-2 focus:border-primary"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddIngredient()}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quantity" className="font-semibold">Quantity</Label>
                  <Input
                    id="quantity"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g., 3 pcs"
                    className="h-11 border-2 focus:border-primary"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddIngredient()}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="expiry-date" className="font-semibold">Expiry Date (Optional)</Label>
                  <Input
                    id="expiry-date"
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="h-11 border-2 focus:border-primary"
                  />
                </div>
                <div className="flex items-end">
                  <Button 
                    onClick={handleAddIngredient} 
                    disabled={isAdding}
                    className="w-full h-11 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg hover:shadow-xl transition-all duration-300 font-semibold"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    {isAdding ? 'Adding...' : 'ADD'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Selected Ingredients Actions */}
          {selectedIngredients.length > 0 && (
            <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 border-2 border-primary/20 shadow-lg">
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <p className="text-sm font-semibold text-primary">
                    ✨ {selectedIngredients.length} ingredient(s) selected
                  </p>
                  <Button 
                    onClick={handleGenerateRecipes}
                    disabled={isGenerating}
                    className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg hover:shadow-xl transition-all duration-300 font-semibold"
                  >
                    <ChefHat className="mr-2 h-4 w-4" />
                    {isGenerating ? 'Generating...' : 'Find Recipes Using Selected Ingredients'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Ingredient Cubes Grid */}
          <div>
            <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              Your Ingredients
            </h2>
            {ingredients.length === 0 ? (
              <Card className="border-2 border-dashed shadow-lg">
                <CardContent className="py-16 text-center">
                  <div className="flex flex-col items-center gap-4">
                    <div className="p-4 bg-muted rounded-full">
                      <ShoppingBag className="h-12 w-12 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-muted-foreground mb-2">
                        No ingredients added yet
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Add your first ingredient above to get started!
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {ingredients.map((ingredient) => {
                  const isSelected = selectedIngredients.includes(ingredient.id);
                  const hasImage = !!ingredient.imageUrl;
                  
                  return (
                    <Card
                      key={ingredient.id}
                      className={`group relative cursor-pointer transition-all duration-300 h-[140px] w-full min-w-[140px] max-w-[160px] overflow-hidden border-2 ${getStatusColorClass(ingredient.status)} ${
                        isSelected ? 'ring-4 ring-blue-500 ring-offset-2 scale-105 shadow-xl' : 'hover:scale-105 hover:shadow-lg'
                      } shadow-md rounded-xl`}
                      onClick={() => handleSelectIngredient(ingredient.id)}
                    >
                      {/* Background Image */}
                      {hasImage && (
                        <div 
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                          style={{ 
                            backgroundImage: `url(${ingredient.imageUrl})`,
                          }}
                        >
                          <div className={`absolute inset-0 ${getStatusOverlayClass(ingredient.status)}`} />
                        </div>
                      )}
                      
                      {/* Gradient Background (if no image) */}
                      {!hasImage && (
                        <div className={`absolute inset-0 bg-gradient-to-br ${getStatusGradientClass(ingredient.status)}`} />
                      )}

                      {/* Content Overlay */}
                      <div className="relative z-10 h-full flex flex-col justify-between p-3">
                        {isSelected && (
                          <div className="absolute top-2 right-2 bg-blue-500 rounded-full p-1.5 shadow-lg animate-in zoom-in-50">
                            <Check className="h-3.5 w-3.5 text-white" />
                          </div>
                        )}
                        
                        <div className="flex-1">
                          <h3 className="font-bold text-sm mb-1 text-white drop-shadow-lg leading-tight">
                            {ingredient.name}
                          </h3>
                          <p className="text-xs text-white/90 drop-shadow-md font-medium">Qty: {ingredient.quantity}</p>
                          {ingredient.expiryDate && (
                            <p className="text-xs text-white/90 drop-shadow-md font-medium">
                              Expiry: {format(new Date(ingredient.expiryDate), 'dd/MM/yy')}
                            </p>
                          )}
                        </div>
                        
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/20">
                          <span className="text-xs font-bold text-white drop-shadow-lg px-2 py-0.5 rounded-full bg-black/20 backdrop-blur-sm">
                            {getStatusText(ingredient.status)}
                          </span>
                          <div className="flex gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEdit(ingredient);
                              }}
                              className="p-1.5 hover:bg-white/30 rounded-lg backdrop-blur-sm transition-colors bg-white/20"
                              title="Edit"
                            >
                              <Edit className="h-3 w-3 text-white" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(ingredient.id);
                              }}
                              className="p-1.5 hover:bg-red-500/50 rounded-lg backdrop-blur-sm transition-colors bg-red-500/30"
                              title="Delete"
                            >
                              <Trash2 className="h-3 w-3 text-white" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recipes Dialog */}
          <Dialog open={showRecipes} onOpenChange={setShowRecipes}>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Recipes Using Selected Ingredients</DialogTitle>
                <DialogDescription>
                  Here are recipes you can make with your selected ingredients
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6 mt-4">
                {recipes.map((recipe, idx) => (
                  <Card key={idx}>
                    <CardHeader>
                      <CardTitle>{recipe.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="font-semibold mb-2">Ingredients:</h4>
                        <ul className="list-disc list-inside text-sm space-y-1">
                          {recipe.ingredients.map((ing, i) => (
                            <li key={i}>{ing}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2">Steps:</h4>
                        <ol className="list-decimal list-inside text-sm space-y-1">
                          {recipe.steps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </div>
                      <div className="bg-muted p-3 rounded">
                        <h4 className="font-semibold mb-2">Nutrition:</h4>
                        <p className="text-sm">
                          Calories: {recipe.nutrition.calories} | Protein: {recipe.nutrition.protein} | 
                          Carbs: {recipe.nutrition.carbs} | Fat: {recipe.nutrition.fat}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </DialogContent>
          </Dialog>


          {/* Edit Ingredient Dialog */}
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Ingredient</DialogTitle>
              </DialogHeader>
              {editingIngredient && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="edit-name">Ingredient Name</Label>
                    <Input
                      id="edit-name"
                      value={editingIngredient.name}
                      onChange={(e) => setEditingIngredient({ ...editingIngredient, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-quantity">Quantity</Label>
                    <Input
                      id="edit-quantity"
                      value={editingIngredient.quantity}
                      onChange={(e) => setEditingIngredient({ ...editingIngredient, quantity: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-expiry">Expiry Date</Label>
                    <Input
                      id="edit-expiry"
                      type="date"
                      value={editingIngredient.expiryDate || ''}
                      onChange={(e) => setEditingIngredient({ ...editingIngredient, expiryDate: e.target.value || undefined })}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleUpdateIngredient}>
                      Save Changes
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  );
}

