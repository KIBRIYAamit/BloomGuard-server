import { Request, Response } from 'express';
import { Plant } from '../models/Plant';

// Get all plants with filtering, search, sorting, & pagination
export const getPlants = async (req: Request, res: Response) => {
  try {
    const { search, category, difficulty, light, petFriendly, sort, page = 1, limit = 12 } = req.query;

    const query: any = {};

    if (search) {
      query.$or = [
        { name: { $regex: search as string, $options: 'i' } },
        { scientificName: { $regex: search as string, $options: 'i' } },
        { description: { $regex: search as string, $options: 'i' } },
      ];
    }

    if (category) {
      query.category = category;
    }

    if (difficulty) {
      query.difficulty = difficulty;
    }

    if (light) {
      query.light = light;
    }

    if (petFriendly === 'true') {
      query.petFriendly = true;
    }

    let sortOptions: any = { createdAt: -1 };
    if (sort === 'popularity') {
      sortOptions = { popularity: -1 };
    } else if (sort === 'a-z') {
      sortOptions = { name: 1 };
    } else if (sort === 'z-a') {
      sortOptions = { name: -1 };
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const plants = await Plant.find(query).sort(sortOptions).skip(skip).limit(limitNum);
    const total = await Plant.countDocuments(query);

    res.json({
      plants,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error fetching plants.' });
  }
};

import mongoose from 'mongoose';

// Get single plant details by ID or slug name
export const getPlantById = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    let plant = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      plant = await Plant.findById(id);
    }

    if (!plant) {
      const nameQuery = id.replace(/-/g, ' ');
      plant = await Plant.findOne({ name: { $regex: new RegExp(`^${nameQuery}$`, 'i') } });
    }

    if (!plant) {
      plant = await Plant.findOne({ name: { $regex: new RegExp(id.replace(/-/g, ' '), 'i') } });
    }

    if (!plant) {
      return res.status(404).json({ message: 'Plant not found.' });
    }

    // Get related plants in the same category
    let relatedPlants = await Plant.find({
      _id: { $ne: plant._id },
      category: plant.category,
    }).limit(3);

    // Fallback if not enough category matches
    if (relatedPlants.length < 3) {
      const existingIds = relatedPlants.map((p) => p._id);
      existingIds.push(plant._id);
      const additional = await Plant.find({
        _id: { $nin: existingIds },
      }).limit(3 - relatedPlants.length);
      relatedPlants = [...relatedPlants, ...additional];
    }

    res.json({ plant, relatedPlants });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error fetching plant details.' });
  }
};
