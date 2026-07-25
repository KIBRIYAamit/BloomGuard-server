import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Plant } from '../models/Plant';

dotenv.config();

const samplePlants = [
  {
    name: 'Monstera Deliciosa',
    scientificName: 'Monstera deliciosa',
    category: 'Foliage',
    difficulty: 'Easy',
    light: 'Indirect',
    water: 'Water when top 2 inches of soil feel dry',
    wateringFrequencyDays: 7,
    humidity: 'High',
    temperature: '18°C - 30°C',
    description: 'Iconic tropical indoor plant famous for its glossy, fenestrated leaves. Extremely resilient and adds dramatic green aesthetic to any living space.',
    images: [
      'https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=800&q=80',
    ],
    tags: ['Popular', 'Air Purifying', 'Statement Plant', 'Tropical'],
    petFriendly: false,
    commonIssues: [
      { issue: 'Yellowing Leaves', solution: 'Check for overwatering or poor soil drainage.' },
      { issue: 'Brown Dry Leaf Tips', solution: 'Increase room humidity with a mist bottle or humidifier.' },
    ],
    popularity: 98,
  },
  {
    name: 'Snake Plant (Sansevieria)',
    scientificName: 'Dracaena trifasciata',
    category: 'Foliage',
    difficulty: 'Easy',
    light: 'Low',
    water: 'Allow soil to dry out completely between waterings',
    wateringFrequencyDays: 14,
    humidity: 'Low',
    temperature: '15°C - 29°C',
    description: 'Virtually indestructible succulent plant with architectural upright leaves. Converts CO2 into oxygen during the night, making it ideal for bedrooms.',
    images: [
      'https://images.unsplash.com/photo-1593482892290-f54927ae1bf6?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1509423350716-97f9360b4e09?auto=format&fit=crop&w=800&q=80',
    ],
    tags: ['Low Light', 'Bedroom Friendly', 'Drought Tolerant', 'Beginner'],
    petFriendly: false,
    commonIssues: [
      { issue: 'Mushy Leaves', solution: 'Stop watering immediately! Remove soft leaves and check roots for rot.' },
    ],
    popularity: 95,
  },
  {
    name: 'Fiddle Leaf Fig',
    scientificName: 'Ficus lyrata',
    category: 'Foliage',
    difficulty: 'Hard',
    light: 'Bright',
    water: 'Water when top 1 inch of soil is dry',
    wateringFrequencyDays: 7,
    humidity: 'High',
    temperature: '18°C - 26°C',
    description: 'Designer favorite with massive violin-shaped glossy leaves. Requires consistent lighting and moisture conditions to thrive.',
    images: [
      'https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=800&q=80',
    ],
    tags: ['Tree-like', 'Interior Designer Favorite', 'Bright Light'],
    petFriendly: false,
    commonIssues: [
      { issue: 'Leaf Drop', solution: 'Avoid cold drafts or moving the plant frequently.' },
      { issue: 'Red Spots on New Leaves', solution: 'Edema from irregular watering schedules. Maintain even moisture.' },
    ],
    popularity: 92,
  },
  {
    name: 'Peace Lily',
    scientificName: 'Spathiphyllum',
    category: 'Flowering',
    difficulty: 'Easy',
    light: 'Indirect',
    water: 'Keep soil consistently moist, water when plant starts to droop slightly',
    wateringFrequencyDays: 5,
    humidity: 'High',
    temperature: '18°C - 27°C',
    description: 'Graceful shade-loving plant with dark green foliage and elegant white blooms. Excellent air filter and clear visual feedback when thirsty.',
    images: [
      'https://images.unsplash.com/photo-1593691509543-c55fb32e7355?auto=format&fit=crop&w=800&q=80',
    ],
    tags: ['Air Purifying', 'Flowering', 'Shade Tolerant'],
    petFriendly: false,
    commonIssues: [
      { issue: 'Drooping Stems', solution: 'Give it a thorough watering; it usually revives within 2 hours.' },
    ],
    popularity: 88,
  },
  {
    name: 'Boston Fern',
    scientificName: 'Nephrolepis exaltata',
    category: 'Fern',
    difficulty: 'Medium',
    light: 'Indirect',
    water: 'Keep soil evenly moist, never dry out',
    wateringFrequencyDays: 4,
    humidity: 'High',
    temperature: '16°C - 24°C',
    description: 'Feathery lush fern that creates dramatic hanging baskets or pedestal displays. Loves bathroom humidity.',
    images: [
      'https://images.unsplash.com/photo-1512428559087-560fa5ceab42?auto=format&fit=crop&w=800&q=80',
    ],
    tags: ['Pet Friendly', 'Hanging Plant', 'High Humidity'],
    petFriendly: true,
    commonIssues: [
      { issue: 'Crispy Leaves Shedding', solution: 'Mist daily and move away from air conditioning vents.' },
    ],
    popularity: 85,
  },
  {
    name: 'Echeveria Elegans',
    scientificName: 'Echeveria elegans',
    category: 'Succulent',
    difficulty: 'Easy',
    light: 'Direct Sun',
    water: 'Soak soil thoroughly then dry completely',
    wateringFrequencyDays: 14,
    humidity: 'Low',
    temperature: '15°C - 28°C',
    description: 'Charming rosette-forming succulent with powdery pale blue leaves. Perfect for sunny windowsills and desert terrariums.',
    images: [
      'https://images.unsplash.com/photo-1520302638595-32bd3327762a?auto=format&fit=crop&w=800&q=80',
    ],
    tags: ['Pet Friendly', 'Succulent', 'Windowsill', 'Compact'],
    petFriendly: true,
    commonIssues: [
      { issue: 'Stretched Tall Stems', solution: 'Etiolation caused by insufficient light. Move to a south-facing window.' },
    ],
    popularity: 90,
  },
];

const seedPlants = async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://localhost:27017/bloomguard';
    await mongoose.connect(connStr);
    console.log('[Seed] Connected to MongoDB');

    await Plant.deleteMany({});
    console.log('[Seed] Cleared existing plant collection');

    await Plant.insertMany(samplePlants);
    console.log(`[Seed] Successfully seeded ${samplePlants.length} plants into database!`);

    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]', error);
    process.exit(1);
  }
};

seedPlants();
