
import mongoose, { Schema } from 'mongoose';

const savedRecipeSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'users',
    required: true,
  },
  recipeName: {
    type: String,
    required: true,
  },
  ingredients: {
    type: String,
    required: true,
  },
  instructions: {
    type: String,
    required: true,
  },
  prepTime: String,
  cookTime: String,
  nutritionalInformation: String,
  imageHint: String,
}, { timestamps: true });

// Create a compound index to prevent a user from saving the same recipe multiple times
savedRecipeSchema.index({ userId: 1, recipeName: 1 }, { unique: true });

const SavedRecipe = mongoose.models.saved_recipes || mongoose.model('saved_recipes', savedRecipeSchema);

export default SavedRecipe;
