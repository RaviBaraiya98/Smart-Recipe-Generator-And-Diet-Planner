import mongoose, { Schema } from 'mongoose';

const contactSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'users' },
    name: { type: String, required: true },
    email: { type: String, required: true },
    message: { type: String, required: true },
  },
  { timestamps: true }
);

const Contact = mongoose.models.contacts || mongoose.model('contacts', contactSchema);
export default Contact;


