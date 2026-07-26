import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { CommunityPost } from '../models/CommunityPost';
import { User } from '../models/User';

// Default seed posts if database is empty
const INITIAL_SEED_POSTS = [
  {
    title: 'The Ultimate Monstera Deliciosa Care Guide for 2026',
    excerpt: 'Everything you need to know about growing the most iconic houseplant — from light requirements to propagation techniques and troubleshooting.',
    content: 'Monstera Deliciosa is famous for its natural leaf splits (fenestrations). Ensure bright, indirect sunlight and water when top 2 inches feel dry...',
    category: 'Care Guides',
    authorName: 'Dr. Amara Chen',
    authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    authorRole: 'Botanical AI Lead',
    image: 'https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&w=800&q=80',
    tags: ['Monstera', 'Tropical', 'Beginner Friendly', 'Foliage'],
    likes: 42,
    views: 310,
  },
  {
    title: 'How AI Plant Identification Changed My Urban Garden',
    excerpt: 'I used to struggle with diagnosing yellowing leaves until BloomGuard identified a micro-humidity deficiency on my Fiddle Leaf Fig.',
    content: 'Botanical diagnostics require examining subtle visual indicators. BloomGuard AI spotted early browning tips that I missed...',
    category: 'Community Stories',
    authorName: 'Elena Rostova',
    authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
    authorRole: 'Urban Jungle Creator',
    image: 'https://images.unsplash.com/photo-1593691509543-c55fb32d8de5?auto=format&fit=crop&w=800&q=80',
    tags: ['AI Features', 'Community', 'Success Story'],
    likes: 38,
    views: 245,
  },
  {
    title: '10 Succulents Every Beginner Should Start With',
    excerpt: 'Succulents are forgiving, architectural, and come in extraordinary shapes and colors. Build your plant parent confidence.',
    content: 'Start with Echeveria, Haworthia, or Jade plant. Ensure well-draining cactus mix and full direct sunlight...',
    category: 'Plant Spotlight',
    authorName: 'Marcus Osei',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    authorRole: 'Chief AI Engineer',
    image: 'https://images.unsplash.com/photo-1509423350716-97f9360b4e09?auto=format&fit=crop&w=800&q=80',
    tags: ['Succulents', 'Beginner', 'Top 10'],
    likes: 29,
    views: 198,
  },
];

// Get all community posts — always populate authorId so UI gets live author data from MongoDB
export const getCommunityPosts = async (req: AuthRequest, res: Response) => {
  try {
    let posts = await CommunityPost.find()
      .populate('authorId', 'name avatar role')
      .sort({ createdAt: -1 });

    // Auto-seed if database has no posts yet
    if (posts.length === 0) {
      await CommunityPost.insertMany(INITIAL_SEED_POSTS);
      posts = await CommunityPost.find()
        .populate('authorId', 'name avatar role')
        .sort({ createdAt: -1 });
    }

    // Merge live user data into authorName / authorAvatar so the client
    // always receives the up-to-date identity stored in the User collection.
    const enriched = posts.map((post) => {
      const doc = post.toObject() as any;
      const author = post.authorId as any; // populated User document

      if (author && author.name) {
        doc.authorName   = author.name;
        doc.authorAvatar = author.avatar || doc.authorAvatar;
        doc.authorRole   = author.role   || doc.authorRole;
      }

      return doc;
    });

    res.json({ success: true, count: enriched.length, posts: enriched });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error fetching community posts.' });
  }
};

// Create a new post — look up the real user from DB for guaranteed-fresh identity
export const createCommunityPost = async (req: AuthRequest, res: Response) => {
  try {
    const { title, excerpt, content, category, image, tags } = req.body;

    if (!title || !excerpt) {
      return res.status(400).json({ message: 'Title and short excerpt are required.' });
    }

    // Fetch the real user from MongoDB so we always store the correct name/avatar
    const authorUser = req.user?.id ? await User.findById(req.user.id) : null;

    const authorName   = authorUser?.name   || req.user?.name   || 'Plant Enthusiast';
    const authorAvatar = authorUser?.avatar || req.user?.avatar ||
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80';
    const authorRole   = authorUser?.role   || 'Garden Explorer';

    const newPost = await CommunityPost.create({
      authorId: req.user?.id,
      authorName,
      authorAvatar,
      authorRole,
      title,
      excerpt,
      content: content || excerpt,
      category: category || 'Community Stories',
      image: image || 'https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=800&q=80',
      tags: Array.isArray(tags) ? tags : ['PlantCare', 'Community'],
      likes: 1,
      views: 1,
      likedBy: req.user?.id ? [req.user.id] : [],
    });

    res.status(201).json({ success: true, message: 'Community post published successfully!', post: newPost });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error creating community post.' });
  }
};


// Toggle like on post
export const likeCommunityPost = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const post = await CommunityPost.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const isLiked = userId && post.likedBy.some((uid) => uid.toString() === userId.toString());

    if (isLiked) {
      post.likes = Math.max(0, post.likes - 1);
      post.likedBy = post.likedBy.filter((uid) => uid.toString() !== userId.toString());
    } else {
      post.likes += 1;
      if (userId) post.likedBy.push(userId as any);
    }

    await post.save();

    res.json({ success: true, likes: post.likes, liked: !isLiked });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error liking post.' });
  }
};
