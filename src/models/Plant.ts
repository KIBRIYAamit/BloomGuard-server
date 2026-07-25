import mongoose, { Schema, Document } from 'mongoose';

export interface IPlant extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  scientificName: string;
  category: 'Succulent' | 'Foliage' | 'Flowering' | 'Fern' | 'Palm' | 'Cactus' | 'Herb';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  light: 'Low' | 'Indirect' | 'Bright' | 'Direct Sun';
  water: string;
  wateringFrequencyDays: number;
  humidity: 'Low' | 'Medium' | 'High';
  temperature: string;
  description: string;
  images: string[];
  tags: string[];
  petFriendly: boolean;
  commonIssues: { issue: string; solution: string }[];
  popularity: number;
  createdAt: Date;
  updatedAt: Date;
}

const PlantSchema = new Schema<IPlant>(
  {
    name: { type: String, required: true, trim: true },
    scientificName: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ['Succulent', 'Foliage', 'Flowering', 'Fern', 'Palm', 'Cactus', 'Cacti', 'Herb', 'Herbs'],
    },
    difficulty: { type: String, required: true, enum: ['Easy', 'Medium', 'Hard'] },
    light: { type: String, required: true, enum: ['Low', 'Indirect', 'Medium', 'Bright', 'Direct Sun'] },
    water: { type: String, required: true },
    wateringFrequencyDays: { type: Number, required: true, default: 7 },
    humidity: { type: String, required: true, enum: ['Low', 'Medium', 'High'] },
    temperature: { type: String, required: true },
    description: { type: String, required: true },
    images: [{ type: String, required: true }],
    tags: [{ type: String }],
    petFriendly: { type: Boolean, default: false },
    commonIssues: [
      {
        issue: { type: String, required: true },
        solution: { type: String, required: true },
      },
    ],
    popularity: { type: Number, default: 0 },
  },
  { timestamps: true }
);

PlantSchema.index({ name: 'text', scientificName: 'text', description: 'text', tags: 'text' });

export const Plant = mongoose.model<IPlant>('Plant', PlantSchema);
