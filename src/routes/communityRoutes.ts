import { Router } from 'express';
import { getCommunityPosts, createCommunityPost, likeCommunityPost } from '../controllers/communityController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/', getCommunityPosts);
router.post('/', authenticateToken, createCommunityPost);
router.post('/:id/like', authenticateToken, likeCommunityPost);

export default router;
