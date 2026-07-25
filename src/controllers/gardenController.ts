import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { UserPlant } from '../models/UserPlant';
import { Plant } from '../models/Plant';

// Get all plants in user's personal garden
export const getUserGarden = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const plants = await UserPlant.find({ userId }).populate('plantId').sort({ updatedAt: -1 });

    res.json({ plants });
  } catch (error: any) {
    res.status(500).json({ message: error.message || "Error fetching user's garden." });
  }
};

// Add plant to personal garden
export const addPlantToGarden = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const {
      plantId,
      customName,
      scientificName,
      category,
      images,
      purchaseDate,
      location,
      currentHeightCm,
      notes,
      wateringFrequencyDays,
    } = req.body;

    let defaultFrequency = wateringFrequencyDays || 7;
    let categoryVal = category || 'Foliage';
    let sciName = scientificName || '';

    if (plantId) {
      const globalPlant = await Plant.findById(plantId);
      if (globalPlant) {
        defaultFrequency = globalPlant.wateringFrequencyDays || defaultFrequency;
        categoryVal = globalPlant.category || categoryVal;
        sciName = globalPlant.scientificName || sciName;
      }
    }

    const newUserPlant = await UserPlant.create({
      userId,
      plantId: plantId || undefined,
      customName: customName || 'My Plant',
      scientificName: sciName,
      category: categoryVal,
      images: images && images.length > 0 ? images : ['https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=600&q=80'],
      purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
      location: location || 'Living Room',
      currentHeightCm: currentHeightCm || undefined,
      notes: notes || '',
      healthStatus: 'Healthy',
      lastWatered: new Date(),
      wateringFrequencyDays: defaultFrequency,
      careLogs: [
        {
          action: 'watered',
          date: new Date(),
          notes: 'Added to garden & watered',
        },
      ],
    });

    res.status(201).json({
      message: 'Plant added to your garden!',
      plant: newUserPlant,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error adding plant to garden.' });
  }
};

// Quick care action (watered, fertilized, repotted, pruned)
export const logCareAction = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { action, notes } = req.body; // 'watered' | 'fertilized' | 'repotted' | 'pruned'

    const userPlant = await UserPlant.findOne({ _id: id, userId });
    if (!userPlant) {
      return res.status(404).json({ message: 'Plant not found in your garden.' });
    }

    const now = new Date();
    userPlant.careLogs.unshift({
      action,
      date: now,
      notes: notes || `Marked as ${action}`,
    });

    if (action === 'watered') {
      userPlant.lastWatered = now;
    } else if (action === 'fertilized') {
      userPlant.lastFertilized = now;
    }

    await userPlant.save();

    res.json({
      message: `Care logged: ${action}!`,
      plant: userPlant,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error logging care action.' });
  }
};

// Update user plant details
export const updateUserPlant = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    const userPlant = await UserPlant.findOneAndUpdate(
      { _id: id, userId },
      { $set: req.body },
      { new: true }
    );

    if (!userPlant) {
      return res.status(404).json({ message: 'Plant not found in your garden.' });
    }

    res.json({ message: 'Plant updated!', plant: userPlant });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error updating plant.' });
  }
};

// Delete user plant
export const deleteUserPlant = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    const result = await UserPlant.deleteOne({ _id: id, userId });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Plant not found.' });
    }

    res.json({ message: 'Plant removed from your garden.' });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error deleting plant.' });
  }
};
