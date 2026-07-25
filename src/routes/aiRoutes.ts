import { Router } from 'express';
import { identifyPlantAndHealth, generateCarePlan, chatWithAI } from '../controllers/aiController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// Allow identification public or protected
router.post('/identify', identifyPlantAndHealth);
router.post('/care-plan', authenticateToken, generateCarePlan);
router.post('/chat', authenticateToken, chatWithAI);

export default router;
