import mongoose, { Schema } from 'mongoose';

const ingredientSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'users',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  quantity: {
    type: String,
    required: true,
  },
  expiryDate: {
    type: Date,
    required: false,
  },
  status: {
    type: String,
    enum: ['fresh', 'soon', 'expired'],
    default: 'fresh',
  },
  daysUntilExpiry: {
    type: Number,
    required: false,
  },
  imageUrl: {
    type: String,
    required: false,
  },
}, { timestamps: true });

// Index for faster queries by user
ingredientSchema.index({ userId: 1, createdAt: -1 });

const Ingredient = mongoose.models.ingredients || mongoose.model('ingredients', ingredientSchema);

export default Ingredient;

