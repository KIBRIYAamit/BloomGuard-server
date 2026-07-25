import { Router } from 'express';
import { getPlants, getPlantById } from '../controllers/plantController';

const router = Router();

router.get('/', getPlants);
router.get('/:id', getPlantById);

export default router;
