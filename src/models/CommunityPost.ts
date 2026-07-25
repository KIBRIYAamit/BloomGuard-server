import mongoose, { Schema, Document } from 'mongoose';

export interface ICommunityPost extends Document {
  _id: mongoose.Types.ObjectId;
  authorId?: mongoose.Types.ObjectId;
  authorName: string;
  authorAvatar?: string;
  authorRole?: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  image?: string;
  tags: string[];
  likes: number;
  views: number;
  likedBy: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const CommunityPostSchema = new Schema<ICommunityPost>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'User' },
    authorName: { type: String, required: true, default: 'Botanical Explorer' },
    authorAvatar: { type: String, default: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80' },
    authorRole: { type: String, default: 'Plant Parent' },
    title: { type: String, required: true, trim: true },
    excerpt: { type: String, required: true, trim: true },
    content: { type: String, default: '' },
    category: { type: String, default: 'Care Guides' },
    image: { type: String, default: 'https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&w=800&q=80' },
    tags: [{ type: String }],
    likes: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    likedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export const CommunityPost = mongoose.model<ICommunityPost>('CommunityPost', CommunityPostSchema);
