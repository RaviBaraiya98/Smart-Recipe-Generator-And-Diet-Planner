import mongoose, { Schema } from 'mongoose';

const mealEntrySchema = new Schema({
  date: { type: Date, required: true },
  mealType: { type: String, enum: ['breakfast', 'lunch', 'dinner'], required: true },
  itemName: { type: String, required: true },
  calories: { type: Number, required: false },
  done: { type: Boolean, default: false },
});

const mealPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'users', required: true },
    title: { type: String },
    startDate: { type: Date, required: true },
    duration: { type: Number, required: true },
    recommendedCalories: { type: Number, required: true },
    entries: { type: [mealEntrySchema], default: [] },
  },
  { timestamps: true }
);

mealPlanSchema.index({ userId: 1, createdAt: -1 });

const MealPlan =
  mongoose.models.meal_plans || mongoose.model('meal_plans', mealPlanSchema);

export default MealPlan;

