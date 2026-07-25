import mongoose, { Schema, Document } from 'mongoose';

export interface ICareLogItem {
  action: 'watered' | 'fertilized' | 'repotted' | 'pruned' | 'cleaned';
  date: Date;
  notes?: string;
}

export interface IUserPlant extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  plantId?: mongoose.Types.ObjectId;
  customName: string;
  scientificName?: string;
  category: string;
  images: string[];
  purchaseDate?: Date;
  location?: string;
  currentHeightCm?: number;
  notes?: string;
  healthStatus: 'Healthy' | 'Needs Attention' | 'Recovering' | 'Critical';
  lastWatered?: Date;
  lastFertilized?: Date;
  wateringFrequencyDays: number;
  careLogs: ICareLogItem[];
  createdAt: Date;
  updatedAt: Date;
}

const CareLogItemSchema = new Schema<ICareLogItem>({
  action: {
    type: String,
    required: true,
    enum: ['watered', 'fertilized', 'repotted', 'pruned', 'cleaned'],
  },
  date: { type: Date, default: Date.now },
  notes: { type: String },
});

const UserPlantSchema = new Schema<IUserPlant>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plantId: { type: Schema.Types.ObjectId, ref: 'Plant' },
    customName: { type: String, required: true, trim: true },
    scientificName: { type: String, trim: true },
    category: { type: String, default: 'Foliage' },
    images: [{ type: String }],
    purchaseDate: { type: Date },
    location: { type: String, default: 'Living Room' },
    currentHeightCm: { type: Number },
    notes: { type: String },
    healthStatus: {
      type: String,
      enum: ['Healthy', 'Needs Attention', 'Recovering', 'Critical'],
      default: 'Healthy',
    },
    lastWatered: { type: Date, default: Date.now },
    lastFertilized: { type: Date },
    wateringFrequencyDays: { type: Number, default: 7 },
    careLogs: [CareLogItemSchema],
  },
  { timestamps: true }
);

export const UserPlant = mongoose.model<IUserPlant>('UserPlant', UserPlantSchema);
