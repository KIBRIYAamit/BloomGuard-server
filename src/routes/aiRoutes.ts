import { Router } from 'express';
import { identifyPlantAndHealth, generateCarePlan, chatWithAI, chatWithAIStream } from '../controllers/aiController';
import { authenticateToken, optionalAuthenticateToken } from '../middleware/auth';

const router = Router();

// Allow identification and chat for both guests and authenticated users
router.post('/identify', identifyPlantAndHealth);
router.post('/care-plan', authenticateToken, generateCarePlan);
router.post('/chat', optionalAuthenticateToken, chatWithAI);
router.post('/chat/stream', optionalAuthenticateToken, chatWithAIStream);

export default router;
