import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { UserPlant } from '../models/UserPlant';

// ── LLM Client Setup ──────────────────────────────────────────────────────────
// Dynamically uses OpenAI if OPENAI_API_KEY is set, otherwise falls back to
// smart rule-based responses so the app works without any API keys.
let openai: any = null;
if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here') {
  try {
    // Dynamic import to avoid crash when package isn't installed
    const { OpenAI } = require('openai');
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    console.log('[AI] OpenAI GPT-4o-mini connected');
  } catch (e) {
    console.log('[AI] openai package not found — using smart fallback mode');
  }
}

// ── Helper: Call OpenAI or return null ────────────────────────────────────────
async function callOpenAI(messages: { role: string; content: any }[], maxTokens = 800): Promise<string | null> {
  if (!openai) return null;
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      max_tokens: maxTokens,
      temperature: 0.7,
    });
    return completion.choices[0]?.message?.content || null;
  } catch (e: any) {
    console.error('[AI] OpenAI API error:', e.message);
    return null;
  }
}

// ── Feature A: AI Plant Identifier + Health Analyzer ─────────────────────────
export const identifyPlantAndHealth = async (req: AuthRequest, res: Response) => {
  try {
    const { imageUrl } = req.body;

    if (!imageUrl) {
      return res.status(400).json({ message: 'Image URL is required for AI identification.' });
    }

    // Try real OpenAI Vision analysis
    const prompt = [
      {
        role: 'system',
        content:
          'You are an expert botanist and plant health diagnostician. Analyze plant images with precision. Always respond with valid JSON only. No markdown, no code blocks — raw JSON.',
      },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Analyze this plant image and return a JSON object with this exact structure:
{
  "identification": {
    "commonName": "string",
    "scientificName": "string",
    "confidence": number (0-100),
    "category": "Foliage|Succulent|Flowering|Fern|Palm|Cacti|Herb",
    "description": "1-2 sentence plant overview"
  },
  "healthAssessment": {
    "healthScore": number (0-100),
    "status": "string",
    "detectedIssues": [
      { "issue": "string", "severity": "Low|Medium|High", "cause": "string", "solution": "string" }
    ],
    "careRecommendations": ["string", "string", "string"]
  }
}`,
          },
          { type: 'image_url', image_url: { url: imageUrl, detail: 'low' } },
        ],
      },
    ];

    const llmResponse = await callOpenAI(prompt as any, 600);

    if (llmResponse) {
      try {
        const analysis = JSON.parse(llmResponse.trim());
        return res.json({ success: true, analysis, source: 'gpt-4o-mini' });
      } catch {
        console.log('[AI] LLM returned non-JSON, using smart fallback');
      }
    }

    // Smart fallback — varied responses based on URL hints
    const urlLower = imageUrl.toLowerCase();
    let aiAnalysis;

    if (urlLower.includes('cactus') || urlLower.includes('succulent')) {
      aiAnalysis = {
        identification: {
          commonName: 'Barrel Cactus',
          scientificName: 'Ferocactus cylindraceus',
          confidence: 91,
          category: 'Cacti',
          description: 'A resilient desert native with iconic ribbed columns. Stores water efficiently and thrives in dry, sunny conditions.',
        },
        healthAssessment: {
          healthScore: 92,
          status: 'Excellent — thriving in current conditions',
          detectedIssues: [],
          careRecommendations: [
            'Water deeply once every 2–3 weeks in summer only.',
            'Ensure full direct sun for at least 6 hours daily.',
            'Use cactus-specific well-draining mix to prevent root rot.',
          ],
        },
      };
    } else if (urlLower.includes('fern') || urlLower.includes('boston')) {
      aiAnalysis = {
        identification: {
          commonName: 'Boston Fern',
          scientificName: 'Nephrolepis exaltata',
          confidence: 94,
          category: 'Fern',
          description: 'A classic humidity-loving fern with graceful arching fronds. Popular in bathrooms and shaded indoor spaces.',
        },
        healthAssessment: {
          healthScore: 74,
          status: 'Moderate — showing signs of humidity deficiency',
          detectedIssues: [
            {
              issue: 'Browning Frond Tips',
              severity: 'Medium',
              cause: 'Low ambient humidity below 50% threshold',
              solution: 'Mist fronds twice daily or place near a humidifier. Group with other plants to create a humid micro-climate.',
            },
          ],
          careRecommendations: [
            'Keep soil consistently moist but never waterlogged.',
            'Maintain humidity above 60% — bathrooms work best.',
            'Avoid drafts and air conditioning vents directly above.',
          ],
        },
      };
    } else {
      // Default high-confidence tropical foliage response
      aiAnalysis = {
        identification: {
          commonName: 'Monstera Deliciosa',
          scientificName: 'Monstera deliciosa',
          confidence: 96.5,
          category: 'Foliage',
          description: 'Popular tropical plant known for its dramatic natural leaf splits (fenestrations). Native to Central American rainforest understory.',
        },
        healthAssessment: {
          healthScore: 88,
          status: 'Healthy with minor light stress indicators',
          detectedIssues: [
            {
              issue: 'Mild Browning Leaf Edges',
              severity: 'Low',
              cause: 'Low ambient humidity or dry tap water mineral buildup',
              solution: 'Mist leaves every 2 days or switch to filtered water. Consider a pebble tray with water beneath the pot.',
            },
          ],
          careRecommendations: [
            'Place in bright, indirect light near an east or north-facing window.',
            'Water every 7–10 days when top 2 inches of soil feel dry.',
            'Wipe dust off leaves monthly to maximize photosynthesis efficiency.',
          ],
        },
      };
    }

    res.json({ success: true, analysis: aiAnalysis, source: 'smart-fallback' });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error processing AI plant identification.' });
  }
};

// ── Feature B: AI Personalized Care Planner (Agentic) ────────────────────────
export const generateCarePlan = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { environment } = req.body; // { lightLevel, humidity, season, homeType }
    const userPlants = await UserPlant.find({ userId }).populate('plantId').lean();

    const totalPlants = userPlants.length;
    const healthyCount = userPlants.filter((p) => p.healthStatus === 'Healthy').length;
    const criticalCount = userPlants.filter((p) => p.healthStatus === 'Critical').length;

    // Build garden context string
    const plantContext = userPlants
      .map((p) => `${p.customName} (${p.category}, ${p.healthStatus}, watered every ${p.wateringFrequencyDays}d, location: ${p.location || 'indoor'})`)
      .join('; ');

    const envContext = environment
      ? `Light: ${environment.lightLevel}, Humidity: ${environment.humidity}%, Season: ${environment.season}, Home: ${environment.homeType}`
      : 'Standard indoor environment';

    // Try real LLM care planning
    const systemPrompt = `You are an expert botanical AI assistant and indoor garden care planner. 
Generate personalized, actionable plant care schedules based on the user's actual garden composition and home environment.
Always respond with valid JSON only. No markdown, no code blocks.`;

    const userPrompt = `Generate a comprehensive weekly care plan for this indoor garden:

Plants: ${plantContext || 'No plants added yet — generate a general beginner plan'}
Environment: ${envContext}

Return this exact JSON structure:
{
  "summary": { "totalPlants": number, "healthyCount": number, "attentionNeededCount": number, "criticalCount": number },
  "weeklySchedule": [
    { "day": "Monday", "tasks": ["task1", "task2"], "priority": "high|medium|low" },
    { "day": "Tuesday", "tasks": ["task1"], "priority": "medium" },
    { "day": "Wednesday", "tasks": ["task1", "task2"], "priority": "high" },
    { "day": "Thursday", "tasks": ["task1"], "priority": "low" },
    { "day": "Friday", "tasks": ["task1", "task2"], "priority": "medium" },
    { "day": "Saturday", "tasks": ["task1", "task2"], "priority": "medium" },
    { "day": "Sunday", "tasks": ["task1"], "priority": "low" }
  ],
  "proactiveAlerts": [
    { "plantName": "string", "type": "string", "severity": "warning|info|critical", "message": "string" }
  ],
  "companionSuggestions": [
    { "name": "string", "reason": "string", "benefit": "string" }
  ],
  "weeklyTip": "string"
}`;

    const llmResponse = await callOpenAI([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ], 1000);

    if (llmResponse) {
      try {
        const plan = JSON.parse(llmResponse.trim());
        return res.json({ success: true, ...plan, source: 'gpt-4o-mini' });
      } catch {
        console.log('[AI] LLM care plan returned non-JSON, using smart fallback');
      }
    }

    // Smart context-aware fallback
    const plantNames = userPlants.map((p) => p.customName);
    const hasSucculents = userPlants.some((p) => ['Succulent', 'Cacti'].includes(p.category));
    const hasTropicals = userPlants.some((p) => ['Foliage', 'Fern', 'Palm'].includes(p.category));

    const weeklySchedule = [
      {
        day: 'Monday',
        tasks: hasTropicals
          ? [`Water tropical foliage plants if soil is dry`, 'Mist fern fronds and humidity-loving species']
          : ['Check soil moisture levels across all pots', 'Inspect for new growth or yellowing'],
        priority: 'high',
      },
      {
        day: 'Tuesday',
        tasks: ['Inspect all plants for pest activity (check leaf undersides)', 'Remove any dead or yellowing leaves'],
        priority: 'medium',
      },
      {
        day: 'Wednesday',
        tasks: [
          criticalCount > 0 ? `Prioritize care for critical-status plants` : 'Apply diluted liquid fertilizer to fast-growing plants',
          'Clean dusty leaves with a damp soft cloth',
        ],
        priority: criticalCount > 0 ? 'high' : 'medium',
      },
      {
        day: 'Thursday',
        tasks: ['Rotate all plants 90° for even light exposure', 'Check drainage holes for blockages'],
        priority: 'low',
      },
      {
        day: 'Friday',
        tasks: hasSucculents
          ? [`Water succulents and cacti only if completely dry`, 'Check for etiolation (stretching) due to insufficient light']
          : ['Deep water any plants that have been waiting', 'Check window humidity levels'],
        priority: 'medium',
      },
      {
        day: 'Saturday',
        tasks: ['Weekly health photo documentation for each plant', 'Repot any root-bound specimens if needed'],
        priority: 'medium',
      },
      {
        day: 'Sunday',
        tasks: ['Rest and enjoy your thriving indoor garden! 🌿', 'Plan any new additions or rearrangements'],
        priority: 'low',
      },
    ];

    const proactiveAlerts = [];
    if (criticalCount > 0) {
      proactiveAlerts.push({
        plantName: plantNames[0] || 'A plant',
        type: 'Critical Health Alert',
        severity: 'critical',
        message: `${criticalCount} plant(s) in critical condition require immediate attention. Check for root rot, severe pest infestation, or extreme dehydration.`,
      });
    }
    if (hasTropicals && (!environment || environment.humidity < 50)) {
      proactiveAlerts.push({
        plantName: 'Tropical Plants',
        type: 'Humidity Warning',
        severity: 'warning',
        message: 'Indoor humidity may drop below the 50–60% ideal range for tropical species. Consider grouping plants or using a humidifier.',
      });
    }
    proactiveAlerts.push({
      plantName: 'All Plants',
      type: 'Seasonal Care Tip',
      severity: 'info',
      message: 'As seasons change, adjust watering frequency — plants need less water in cooler months and more in peak summer growth periods.',
    });

    const companionSuggestions = [
      { name: 'Peace Lily', reason: 'Excellent humidity indicator and natural air purifier', benefit: 'Droops visibly when water is needed — acts as a natural reminder for nearby plants' },
      { name: 'Spider Plant', reason: 'Thrives alongside almost any indoor plant', benefit: 'Produces natural ethylene which can promote flowering in nearby plants' },
      { name: 'Snake Plant', reason: 'Low-maintenance anchor plant for any collection', benefit: 'Releases oxygen at night, improving air quality for the entire indoor garden' },
    ];

    res.json({
      success: true,
      summary: { totalPlants, healthyCount, attentionNeededCount: totalPlants - healthyCount, criticalCount },
      weeklySchedule,
      proactiveAlerts,
      companionSuggestions,
      weeklyTip: 'Consistency is the secret to thriving indoor plants. Small daily observations prevent 90% of plant problems before they escalate!',
      source: 'smart-fallback',
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error generating AI care plan.' });
  }
};

// ── Feature C: AI Chat Assistant (Context-Aware with User's Garden) ────────────
export const chatWithAI = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ message: 'Message is required.' });
    }

    const userPlants = await UserPlant.find({ userId }).lean();
    const plantSummary = userPlants.length > 0
      ? userPlants.map((p) => `${p.customName} (${p.category}, ${p.healthStatus}, location: ${p.location || 'indoor'})`).join(', ')
      : 'No plants added yet';

    // Build conversation history for multi-turn chat
    const conversationHistory = Array.isArray(history) ? history.slice(-6) : [];

    const systemPrompt = `You are BloomGuard's expert botanical AI assistant — a friendly, knowledgeable plant care specialist.

User's current garden: ${plantSummary}

Your role:
- Answer plant care questions with specific, actionable advice
- Reference the user's specific plants when relevant
- Be encouraging, warm, and educational
- Keep responses concise (2-4 sentences) but informative
- Use occasional plant emojis for a friendly tone 🌿
- If asked about plants not in their garden, still provide helpful general advice

Never mention being an AI unless specifically asked.`;

    // Try real LLM chat
    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      { role: 'user', content: message },
    ];

    const llmResponse = await callOpenAI(messages as any, 300);

    if (llmResponse) {
      return res.json({ success: true, reply: llmResponse.trim(), source: 'gpt-4o-mini' });
    }

    // Smart keyword-based fallback
    const lowerMsg = message.toLowerCase();
    let reply = '';

    if (lowerMsg.includes('water') || lowerMsg.includes('drench') || lowerMsg.includes('mist')) {
      reply = `For most indoor plants in your collection, the golden rule is to water when the top 1–2 inches of soil feel dry to the touch 💧. Succulents and cacti prefer to dry out completely between waterings, while tropical foliage like Monstera prefers consistently moist (not wet) soil.`;
    } else if (lowerMsg.includes('yellow') || lowerMsg.includes('leaf')) {
      reply = `Yellow leaves are most commonly caused by overwatering — the #1 issue for indoor plants! 🌿 Check if the pot has proper drainage and feel the soil moisture level. If soil is soggy, let it dry out completely before watering again. Direct harsh sunlight can also cause yellowing on tropical species.`;
    } else if (lowerMsg.includes('light') || lowerMsg.includes('sun') || lowerMsg.includes('window')) {
      reply = `Bright, indirect light near an east or north-facing window is the sweet spot for 80% of indoor tropical plants ☀️. Direct afternoon sun through south or west windows can scorch delicate leaves. If you notice your plant leaning toward the window, rotate it 90° each week for even growth!`;
    } else if (lowerMsg.includes('fertilize') || lowerMsg.includes('feed') || lowerMsg.includes('nutrient')) {
      reply = `Feed your plants with a balanced liquid fertilizer (10-10-10 NPK) diluted to half strength during the active growing season (spring and summer) 🌱. Most indoor plants need zero fertilization in fall and winter when they enter a natural rest period. Over-fertilizing causes more damage than under-fertilizing!`;
    } else if (lowerMsg.includes('pest') || lowerMsg.includes('bug') || lowerMsg.includes('spider mite') || lowerMsg.includes('aphid')) {
      reply = `Common indoor plant pests include spider mites (tiny dots on leaves), fungus gnats (tiny flying insects), and mealybugs (white cottony clusters) 🔍. For most pests, wiping leaves with neem oil spray works excellently. Make sure to treat both the top and undersides of all leaves and repeat weekly for 3–4 weeks.`;
    } else if (lowerMsg.includes('repot') || lowerMsg.includes('pot') || lowerMsg.includes('soil')) {
      reply = `A plant needs repotting when you see roots growing through drainage holes or the soil dries out within 1–2 days of watering 🪴. Spring is the ideal time to repot — choose a pot only 1–2 inches larger than the current one. Fresh, well-draining potting mix gives roots the oxygen they need to thrive.`;
    } else if (lowerMsg.includes('hello') || lowerMsg.includes('hi') || lowerMsg.includes('hey')) {
      const gardenGreeting = userPlants.length > 0
        ? `I can see you have ${userPlants.length} beautiful plant(s) in your garden — ${plantSummary.split(',')[0]} and more!`
        : `I see you're just getting started — let me help you build an amazing indoor garden!`;
      reply = `Hello! 🌿 I'm your BloomGuard botanical assistant, here to help your plants thrive. ${gardenGreeting} What plant care question can I help you with today?`;
    } else {
      reply = `Great question! 🌱 Plant care is all about observing the details — leaf color, soil moisture, and new growth patterns tell you everything you need to know. ${userPlants.length > 0 ? `For your specific collection (${plantSummary.split(',')[0]} etc.), ` : ''}consistency in your care routine makes a huge difference. What specific concern can I help you troubleshoot today?`;
    }

    res.json({ success: true, reply, source: 'smart-fallback' });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error processing AI chat message.' });
  }
};
