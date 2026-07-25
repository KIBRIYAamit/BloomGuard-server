import { Router } from 'express';
import {
  getUserGarden,
  addPlantToGarden,
  logCareAction,
  updateUserPlant,
  deleteUserPlant,
} from '../controllers/gardenController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', getUserGarden);
router.post('/', addPlantToGarden);
router.patch('/:id', updateUserPlant);
router.delete('/:id', deleteUserPlant);
router.post('/:id/care', logCareAction);

export default router;
