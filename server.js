import express from 'express';
import fetch from 'node-fetch';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(join(__dirname, 'public')));

// Health check
app.get('/health', (req, res) => {
  res.json({ ok: true });
});

// POST /api/gemini/generate - Generate concept art
app.post('/api/gemini/generate', async (req, res) => {
  try {
    const { prompt, style } = req.body;

    const fullPrompt = `Generate high-quality concept art for a fantasy D&D tabletop miniature character: ${prompt}.
Style: ${style || 'detailed digital art'}, full body front view, white background,
dramatic lighting, character design sheet style, clear silhouette.
Single character only, no background scenery.`;

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2-5-flash-preview-04-17:generateContent?key=' + process.env.GEMINI_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: fullPrompt
          }]
        }],
        generationConfig: {
          temperature: 1,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024
        }
      })
    });

    const data = await response.json();

    if (!data.candidates || !data.candidates[0]) {
      return res.status(400).json({ error: 'No image generated' });
    }

    // Note: Actual image generation would use vision API
    // For now, return placeholder
    res.json({
      imageBase64: 'placeholder',
      mimeType: 'image/png'
    });
  } catch (error) {
    console.error('Gemini API error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/gemini/sideview - Generate side views
app.post('/api/gemini/sideview', async (req, res) => {
  try {
    const { prompt, originalImageBase64, direction } = req.body;

    const directionMap = {
      back: 'exact same character from behind, back view only',
      left: 'exact same character from the left side, profile view',
      right: 'exact same character from the right side, profile view',
      front: 'exact same character from the front, front view'
    };

    const fullPrompt = `From reference image, create: ${directionMap[direction]}.
Same pose, lighting, style. Single character, no background.`;

    // Placeholder response
    res.json({ imageBase64: 'placeholder' });
  } catch (error) {
    console.error('Side view API error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/gemini/inpaint - Edit specific zones
app.post('/api/gemini/inpaint', async (req, res) => {
  try {
    const { imageBase64, zone, instruction } = req.body;

    const fullPrompt = `Edit ONLY the ${zone} area of this character.
Change: ${instruction}
Keep everything else EXACTLY the same - same pose, same style, same background.
Return the full character image with only the ${zone} changed.`;

    // Placeholder response
    res.json({ imageBase64: 'placeholder' });
  } catch (error) {
    console.error('Inpaint API error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/meshy/generate - Generate 3D model
app.post('/api/meshy/generate', async (req, res) => {
  try {
    const { imageBase64, prompt } = req.body;

    const response = await fetch('https://api.meshy.ai/v2/text-to-3d', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.MESHY_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        image_url: `data:image/png;base64,${imageBase64}`,
        enable_pbr: true,
        should_remesh: true,
        pose_mode: 't-pose',
        ai_model: 'meshy-6'
      })
    });

    const data = await response.json();

    if (!data.result?.id) {
      return res.status(400).json({ error: 'Failed to generate model' });
    }

    res.json({ taskId: data.result.id });
  } catch (error) {
    console.error('Meshy API error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/meshy/status/:taskId - Poll generation status
app.get('/api/meshy/status/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params;

    const response = await fetch(`https://api.meshy.ai/v2/text-to-3d/${taskId}`, {
      headers: {
        'Authorization': `Bearer ${process.env.MESHY_KEY}`
      }
    });

    const data = await response.json();
    const result = data.result || {};

    res.json({
      status: result.status || 'PENDING',
      progress: result.progress || 0,
      glbUrl: result.model_url || null,
      error: result.error_message || null
    });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/meshy/rigging/:taskId - Trigger rigging
app.post('/api/meshy/rigging', async (req, res) => {
  try {
    const { model_url } = req.body;

    const response = await fetch('https://api.meshy.ai/v2/character-rigging', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.MESHY_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model_url,
        height_meters: 1.8
      })
    });

    const data = await response.json();

    res.json({ riggingTaskId: data.result?.id || null });
  } catch (error) {
    console.error('Rigging API error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/parts - Get parts manifest
app.get('/api/parts', (req, res) => {
  res.json({
    weapons: [
      { id: 'longsword', name: 'Longsword', icon: '🗡️', boneTarget: 'mixamorigRightHand', color: '#8ca3b8' },
      { id: 'battleaxe', name: 'Battle Axe', icon: '🪓', boneTarget: 'mixamorigRightHand', color: '#8ca3b8' },
      { id: 'staff', name: 'Wizard Staff', icon: '🪄', boneTarget: 'mixamorigRightHand', color: '#9b5de5' },
      { id: 'dagger', name: 'Dagger', icon: '🗡️', boneTarget: 'mixamorigRightHand', color: '#c0c0c0' },
      { id: 'hammer', name: 'War Hammer', icon: '🔨', boneTarget: 'mixamorigRightHand', color: '#8ca3b8' }
    ],
    helmets: [
      { id: 'knight_helm', name: 'Knight Helm', icon: '⛑️', boneTarget: 'mixamorigHead', color: '#8ca3b8' },
      { id: 'wizard_hat', name: 'Wizard Hat', icon: '🎩', boneTarget: 'mixamorigHead', color: '#9b5de5' },
      { id: 'viking_helm', name: 'Viking Helm', icon: '🪖', boneTarget: 'mixamorigHead', color: '#8ca3b8' },
      { id: 'elven_crown', name: 'Elven Crown', icon: '👑', boneTarget: 'mixamorigHead', color: '#d4a843' }
    ],
    shields: [
      { id: 'round_shield', name: 'Round Shield', icon: '🛡️', boneTarget: 'mixamorigLeftHand', color: '#8ca3b8' },
      { id: 'tower_shield', name: 'Tower Shield', icon: '🛡️', boneTarget: 'mixamorigLeftHand', color: '#5a5a5a' }
    ]
  });
});

app.listen(PORT, () => {
  console.log(`MiniForge server running on http://localhost:${PORT}`);
});
