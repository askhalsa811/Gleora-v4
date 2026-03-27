# MiniForge — Claude Code Build Prompt
> Paste this entire file as your first message to Claude Code. It contains everything needed to build a working prototype from scratch.

---

## WHAT YOU ARE BUILDING

A web app called **MiniForge** where a user can:
1. Type a text description of a D&D character
2. See AI-generated concept art (real Gemini API call)
3. See 4 side views of the character (front/back/left/right)
4. Edit body zones by zone (head, torso, arms, etc.) with inpainting
5. Generate a real 3D model from the concept (real Meshy API call)
6. View and rotate the 3D model in a Three.js viewer
7. Swap weapons/helmets from a small pre-built library (instant)
8. See a print preview + dummy checkout page

This is a **working prototype** — real API calls, real 3D model, real viewer. The checkout/payment is a dummy button (no Stripe yet).

---

## TECH STACK

```
miniforge/
├── server.js          ← Node.js + Express proxy server
├── .env               ← API keys (you will create this)
├── package.json
└── public/
    ├── index.html     ← Single page app
    ├── css/
    │   └── style.css
    └── js/
        ├── app.js     ← Main app logic + step routing
        ├── gemini.js  ← Gemini API calls
        ├── meshy.js   ← Meshy API calls + polling
        ├── viewer.js  ← Three.js scene + GLB loading
        └── parts.js   ← Bone parenting + part swaps
```

**Server:** Node.js + Express (holds API keys, proxies all external API calls)
**Frontend:** Vanilla JS + Three.js (NO React, NO build step — just open index.html)
**3D Viewer:** Three.js r160+ loaded from CDN
**Styling:** Custom CSS, dark forge aesthetic (dark background, orange/gold accents)

---

## ENVIRONMENT SETUP

### Step 1 — Create package.json
```json
{
  "name": "miniforge",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node server.js",
    "dev": "node --watch server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "node-fetch": "^3.3.2",
    "dotenv": "^16.3.1",
    "cors": "^2.8.5",
    "@aws-sdk/client-s3": "^3.400.0"
  }
}
```

### Step 2 — Create .env template
```
GEMINI_KEY=your_gemini_key_here
MESHY_KEY=your_meshy_key_here

# Optional - for permanent GLB storage (skip for prototype)
R2_ACCOUNT_ID=
R2_ACCESS_KEY=
R2_SECRET_KEY=
R2_BUCKET=miniforge-assets

PORT=3000
```

---

## SERVER — server.js

Build a Node.js Express server with these exact routes:

### POST /api/gemini/generate
- Accepts: `{ prompt: string, style: string }`
- Calls: Gemini API `gemini-2.5-flash-preview-04-17` model
- Returns: `{ imageBase64: string, mimeType: string }`
- Prompt template to use:
```
Generate high-quality concept art for a fantasy D&D tabletop miniature character: ${prompt}.
Style: ${style || 'detailed digital art'}, full body front view, white background, 
dramatic lighting, character design sheet style, clear silhouette.
Single character only, no background scenery.
```

### POST /api/gemini/sideview
- Accepts: `{ prompt: string, originalImageBase64: string, direction: 'back'|'left'|'right'|'front' }`
- Calls: Gemini API with original image + direction in prompt
- Returns: `{ imageBase64: string }`
- Direction prompt additions:
  - back: "exact same character from behind, back view only"
  - left: "exact same character from the left side, profile view"
  - right: "exact same character from the right side, profile view"

### POST /api/gemini/inpaint
- Accepts: `{ imageBase64: string, zone: string, instruction: string }`
- Calls: Gemini with original image + instruction to edit only the zone
- Zone options: head, face, torso, cloak, arms, legs, weapon_right, weapon_left, accessories
- Returns: `{ imageBase64: string }`
- Prompt template:
```
Edit ONLY the ${zone} area of this character.
Change: ${instruction}
Keep everything else EXACTLY the same - same pose, same style, same background.
Return the full character image with only the ${zone} changed.
```

### POST /api/meshy/generate
- Accepts: `{ imageBase64: string, prompt: string }`
- Calls: Meshy image-to-3D API
- Body to send to Meshy:
```json
{
  "image_url": "data:image/png;base64,{imageBase64}",
  "enable_pbr": true,
  "should_remesh": true,
  "pose_mode": "t-pose",
  "ai_model": "meshy-6"
}
```
- Returns immediately: `{ taskId: string }`

### GET /api/meshy/status/:taskId
- Polls Meshy for task status
- Returns: `{ status: 'PENDING'|'IN_PROGRESS'|'SUCCEEDED'|'FAILED', progress: number, glbUrl: string|null, error: string|null }`

### GET /api/meshy/rigging/:taskId
- Accepts a succeeded model URL, triggers Meshy rigging
- Body: `{ model_url: string, height_meters: 1.8 }`
- Returns: `{ riggingTaskId: string }`

### GET /api/parts
- Returns the static parts manifest JSON (list of pre-built parts)
- Parts are stored in `/public/parts/manifest.json`

### GET /health
- Returns `{ ok: true }`

---

## PARTS LIBRARY — /public/parts/manifest.json

Create this file with these dummy parts. For the prototype, use simple geometric shapes as stand-in GLBs since we don't have real Mixamo-rigged parts yet. The GLB urls can point to Three.js built-in geometry that you generate programmatically.

```json
{
  "weapons": [
    { "id": "longsword", "name": "Longsword", "icon": "🗡️", "boneTarget": "mixamorigRightHand", "color": "#8ca3b8" },
    { "id": "battleaxe", "name": "Battle Axe", "icon": "🪓", "boneTarget": "mixamorigRightHand", "color": "#8ca3b8" },
    { "id": "staff", "name": "Wizard Staff", "icon": "🪄", "boneTarget": "mixamorigRightHand", "color": "#9b5de5" },
    { "id": "dagger", "name": "Dagger", "icon": "🗡️", "boneTarget": "mixamorigRightHand", "color": "#c0c0c0" },
    { "id": "hammer", "name": "War Hammer", "icon": "🔨", "boneTarget": "mixamorigRightHand", "color": "#8ca3b8" }
  ],
  "helmets": [
    { "id": "knight_helm", "name": "Knight Helm", "icon": "⛑️", "boneTarget": "mixamorigHead", "color": "#8ca3b8" },
    { "id": "wizard_hat", "name": "Wizard Hat", "icon": "🎩", "boneTarget": "mixamorigHead", "color": "#9b5de5" },
    { "id": "viking_helm", "name": "Viking Helm", "icon": "🪖", "boneTarget": "mixamorigHead", "color": "#8ca3b8" },
    { "id": "elven_crown", "name": "Elven Crown", "icon": "👑", "boneTarget": "mixamorigHead", "color": "#d4a843" }
  ],
  "shields": [
    { "id": "round_shield", "name": "Round Shield", "icon": "🛡️", "boneTarget": "mixamorigLeftHand", "color": "#8ca3b8" },
    { "id": "tower_shield", "name": "Tower Shield", "icon": "🛡️", "boneTarget": "mixamorigLeftHand", "color": "#5a5a5a" }
  ]
}
```

For the prototype, represent each part as a Three.js procedurally generated mesh attached to the appropriate bone:
- Weapons: BoxGeometry tall and thin (sword-like)
- Helmets: SphereGeometry (head-like)  
- Shields: BoxGeometry flat and wide

---

## FRONTEND — index.html

Single HTML page. Load Three.js and its addons from CDN:
```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"
  }
}
</script>
```

The page has 6 steps shown as sections. Show only the active step, hide others. Navigation between steps is handled by JS.

---

## STEP 1 — INPUT (index.html + app.js)

HTML:
- Dark themed page, title "MiniForge" in top left
- Step indicator showing steps 1-6 at top
- Large textarea for character description
- Placeholder: "A dark elf rogue with violet eyes, obsidian leather armor with silver runes, dual curved daggers..."
- Style chips row: [Fantasy], [Gritty], [Heroic], [Painterly], [Dark]
- File upload zone for reference image (optional)
- Big "⚡ Generate Concept Art" button
- Loading state: spinning indicator + "Asking Gemini to imagine your character..."

JS behavior:
- Clicking style chips toggles them (only one active at a time)
- Clicking Generate calls POST /api/gemini/generate
- On success: store imageBase64 in app state, show concept result below, scroll to it
- Show the generated image + Approve / Regenerate / Refine buttons

---

## STEP 2 — 4-SIDE VIEWS (index.html + app.js + gemini.js)

After approving Step 1 concept:
- Show 4 panels: Front / Back / Left / Right
- Front panel already has the image from Step 1
- Automatically trigger Gemini calls for Back, Left, Right in parallel (Promise.all)
- Each panel shows a loading spinner while generating
- Each panel has a ↺ re-roll button to regenerate just that side
- Loading state per panel: spinner overlay with "Generating back view..."

3 action buttons at bottom:
1. **✓ Approve All** — stores all 4 images, moves to Step 4 (skip zone edit). Sets `app.state.advancedMode = false`
2. **✏ Advanced Edits** — shows Step 3 zone editing panel inline below. Sets `app.state.advancedMode = true`
3. **↺ Regenerate All** — re-calls all 4 Gemini side views

Horizontal scrollable strip at bottom showing all 4 views as small thumbnails with the currently selected view highlighted.

---

## STEP 3 — ZONE EDITING (index.html + app.js + gemini.js)
**Only shown if Advanced Edits was clicked in Step 2**

Layout: 3 columns
- Left: list of body zone buttons (Head & Hair, Face, Torso & Armor, Cloak, Arms & Hands, Legs & Boots, Weapon R, Weapon L, Accessories)
- Center: shows the currently selected side view image with a dashed highlight box around the selected zone. Zone positions are hardcoded approximate percentages of the image height:
  - Head: top 20%
  - Face: 15-25%
  - Torso: 25-55%
  - Arms: 30-65% (sides)
  - Legs: 55-90%
  - Feet/Boots: 80-100%
- Right: edit options grid + custom text input + "Apply to Zone" button

When "Apply to Zone" is clicked:
- Call POST /api/gemini/inpaint with current image + selected zone + instruction text
- Show loading state
- Replace the image with the inpainted version
- Show "Zone updated — only the [zone] was changed"

At bottom: scrollable 4-side strip (same as Step 2)

Button at bottom: **"✓ Approve Edits — Generate 3D"** → moves to Step 4

---

## STEP 4 — 3D GENERATION (index.html + app.js + meshy.js)

Show:
- Left panel: animated generation progress
  - Spinning ring animation (pure CSS)
  - Percentage counter
  - Step checklist:
    1. ✓ Submitting to Meshy AI
    2. ✓ Building geometry
    3. ⟳ Baking PBR textures (current)
    4. ○ Auto-rigging skeleton
    5. ○ Finalizing GLB
  - Small "▶ Skip to demo model" button for testing (loads a placeholder GLB)
- Right panel: generation details sidebar

JS flow:
1. On mount, immediately call POST /api/meshy/generate with front-view imageBase64
2. Store taskId in app state
3. Start polling GET /api/meshy/status/:taskId every 4 seconds
4. Update progress % from polling response
5. Update the checklist steps as progress increases:
   - 0-20%: step 1 active
   - 20-50%: step 2 active
   - 50-75%: step 3 active
   - 75-90%: step 4 active
   - 90-100%: step 5 active
6. On SUCCEEDED: store glbUrl, show completion state

Completion state shows:
- Gold ring with ⚔️ icon
- "Your Model is Ready"
- TWO different button sets based on `app.state.advancedMode`:
  - **If advancedMode = true:** Show "🔧 Edit 3D Model" + "📦 Preview & Order"
  - **If advancedMode = false:** Show "↩ Back to Edits" + "📦 Preview & Order"
- Step 5 (editor) is ONLY revealed if advancedMode=true AND "Edit 3D Model" is clicked

---

## STEP 5 — 3D EDITOR (index.html + viewer.js + parts.js)
**ONLY shown if Advanced Edits path was taken in Step 2**

Layout: 3 columns
- Left: Parts library panel
  - Tabs: Weapons / Helmets / Shields
  - Grid of part thumbnails (use the icon from manifest.json)
  - Currently equipped part shown with gold border
  - "⚡ 16ms instant swap" label at bottom

- Center: Three.js viewport
  - Load the GLB from Meshy using GLTFLoader
  - OrbitControls for rotate/zoom
  - Ambient + directional lighting
  - Dark background (#0d1117)
  - Viewport controls bar at bottom: Reset / Front / Zoom+ / Zoom- / Wireframe toggle
  - "DRAG TO ROTATE" hint text

- Right: Controls panel
  - Equipped items list (Weapon R, Helmet, Shield, Cloak)
  - Offset sliders for active part (X, Y, Z position)
  - Rotation slider
  - Scale slider
  - Custom Forge textarea + "⚡ Forge (~90s)" button (dummy for now — show "coming soon" toast)
  - Export GLB button (downloads current scene)
  - Proceed to Order button

### THREE.JS VIEWER SETUP (viewer.js)

```javascript
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class MiniViewer {
  constructor(container) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1117);
    
    this.camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.01, 100);
    this.camera.position.set(0, 1, 3);
    
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);
    
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.target.set(0, 0.8, 0);
    
    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(2, 4, 3);
    const rimLight = new THREE.DirectionalLight(0xff6a1a, 0.3);
    rimLight.position.set(-3, 1, -2);
    this.scene.add(ambient, dirLight, rimLight);
    
    // Grid floor
    const grid = new THREE.GridHelper(4, 20, 0x1e2535, 0x1e2535);
    this.scene.add(grid);
    
    this.characterGroup = new THREE.Group();
    this.scene.add(this.characterGroup);
    
    this.skeleton = null;
    this.equippedParts = {};
    
    this.animate();
  }
  
  async loadGLB(url) {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url);
    
    // Clear previous character
    this.characterGroup.clear();
    this.skeleton = null;
    
    this.characterGroup.add(gltf.scene);
    
    // Find skeleton
    gltf.scene.traverse(obj => {
      if (obj.isSkinnedMesh && !this.skeleton) {
        this.skeleton = obj.skeleton;
      }
    });
    
    // Auto-fit camera to model
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    this.controls.target.copy(center);
    this.camera.position.set(center.x, center.y + size.y * 0.3, size.z * 2.5);
    this.controls.update();
    
    return gltf;
  }
  
  // For prototype: generate procedural parts since we don't have real GLBs
  createProceduralPart(partId, category) {
    let geometry, material;
    const color = 0x8ca3b8;
    
    if (category === 'weapons') {
      // Sword-like shape
      geometry = new THREE.BoxGeometry(0.04, 0.6, 0.02);
      material = new THREE.MeshStandardMaterial({ color, metalness: 0.8, roughness: 0.2 });
    } else if (category === 'helmets') {
      geometry = new THREE.SphereGeometry(0.12, 16, 16);
      material = new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.3 });
    } else {
      // Shield
      geometry = new THREE.BoxGeometry(0.25, 0.35, 0.04);
      material = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.4 });
    }
    
    return new THREE.Mesh(geometry, material);
  }
  
  equipPart(partId, category, boneTarget) {
    if (!this.skeleton) {
      console.warn('No skeleton loaded — cannot equip parts');
      return;
    }
    
    // Remove existing part in this slot
    const slotKey = boneTarget;
    if (this.equippedParts[slotKey]) {
      const bone = this.skeleton.getBoneByName(boneTarget) 
                || this.skeleton.getBoneByName(boneTarget.replace('mixamorig', ''));
      if (bone) bone.remove(this.equippedParts[slotKey]);
    }
    
    // Create procedural part mesh
    const partMesh = this.createProceduralPart(partId, category);
    
    // Find bone - check both naming conventions
    const bone = this.skeleton.getBoneByName(boneTarget)
              || this.skeleton.getBoneByName(boneTarget.replace('mixamorig', ''));
    
    if (bone) {
      // Position offsets per bone type
      if (boneTarget.includes('Hand')) {
        partMesh.position.set(0, -0.3, 0);
        partMesh.rotation.set(0, 0, 0);
      } else if (boneTarget.includes('Head')) {
        partMesh.position.set(0, 0.12, 0);
      }
      bone.add(partMesh);
      this.equippedParts[slotKey] = partMesh;
    } else {
      // Fallback: attach to character root
      this.characterGroup.add(partMesh);
      this.equippedParts[slotKey] = partMesh;
    }
  }
  
  animate() {
    requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
  
  dispose() {
    this.renderer.dispose();
    this.controls.dispose();
  }
}
```

---

## STEP 5b — PREVIEW & ORDER (index.html)
**Shows when "Preview & Order" clicked from Step 4, regardless of path**

Layout: 2 columns
- Left: Three.js viewer (same viewer instance, read-only, auto-rotate enabled)
- Right: compact checkout panel
  - Character name display
  - Scale selector: 22mm / 32mm / 38mm / 45mm (pills, 32mm selected by default)
  - Material selector: 8K Standard $14.99 / 8K Premium $24.99
  - Quantity stepper
  - Validation checklist (all green for prototype):
    - ✓ Mesh watertight
    - ✓ Wall thickness ≥ 0.6mm
    - ✓ Base attached (25mm)
    - ⚠ Sword tip auto-thickened
  - Total price calculation
  - "🔒 Pay & Send to JLCPCB" button → shows a toast "Coming soon — payment integration in next phase"
  - "✏ Go back — Edit 3D Model" link

---

## STEP 6 — Full Print Page (reached from checkout)
Same as preview but with full scale/material/shipping detail. Dummy checkout button.

---

## APP STATE (app.js)

Maintain a single state object:
```javascript
const app = {
  state: {
    // Step 1
    prompt: '',
    style: 'Fantasy',
    
    // Step 2  
    conceptImage: null,        // base64 string
    sideViews: {               // base64 strings
      front: null,
      back: null,
      left: null,
      right: null
    },
    advancedMode: false,       // KEY: controls which buttons show in step 4
    
    // Step 3
    activeZone: 'head',
    editedImage: null,
    
    // Step 4
    meshyTaskId: null,
    glbUrl: null,
    generationProgress: 0,
    
    // Step 5
    equippedParts: {},
    
    // Step 5b
    selectedScale: '32mm',
    selectedMaterial: 'standard',
    quantity: 1
  },
  
  viewer: null,    // MiniViewer instance
  
  // Step navigation
  currentStep: 1,
  
  goToStep(n) {
    document.querySelectorAll('.step-section').forEach(s => s.classList.add('hidden'));
    document.getElementById(`step-${n}`).classList.remove('hidden');
    document.querySelectorAll('.nav-step').forEach((s, i) => {
      s.classList.remove('active', 'done');
      if (i + 1 < n) s.classList.add('done');
      if (i + 1 === n) s.classList.add('active');
    });
    this.currentStep = n;
  }
};
```

---

## GEMINI API CALLS (gemini.js)

```javascript
export async function generateConcept(prompt, style) {
  const res = await fetch('/api/gemini/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, style })
  });
  if (!res.ok) throw new Error(`Gemini error: ${res.status}`);
  return res.json(); // { imageBase64, mimeType }
}

export async function generateSideView(prompt, originalImageBase64, direction) {
  const res = await fetch('/api/gemini/sideview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, originalImageBase64, direction })
  });
  if (!res.ok) throw new Error(`Gemini sideview error: ${res.status}`);
  return res.json();
}

export async function inpaintZone(imageBase64, zone, instruction) {
  const res = await fetch('/api/gemini/inpaint', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64, zone, instruction })
  });
  if (!res.ok) throw new Error(`Gemini inpaint error: ${res.status}`);
  return res.json();
}
```

---

## MESHY API CALLS (meshy.js)

```javascript
export async function startGeneration(imageBase64) {
  const res = await fetch('/api/meshy/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64 })
  });
  if (!res.ok) throw new Error(`Meshy error: ${res.status}`);
  return res.json(); // { taskId }
}

export async function pollStatus(taskId) {
  const res = await fetch(`/api/meshy/status/${taskId}`);
  if (!res.ok) throw new Error(`Poll error: ${res.status}`);
  return res.json(); // { status, progress, glbUrl, error }
}

export async function waitForCompletion(taskId, onProgress) {
  while (true) {
    await new Promise(r => setTimeout(r, 4000));
    const data = await pollStatus(taskId);
    
    if (onProgress) onProgress(data.progress);
    
    if (data.status === 'SUCCEEDED') return data.glbUrl;
    if (data.status === 'FAILED') throw new Error(data.error || 'Generation failed');
  }
}
```

---

## CSS DESIGN (style.css)

Use this color palette:
```css
:root {
  --bg: #080608;
  --surface: #0e0b0f;
  --card: #1e1521;
  --border: #2e1f35;
  --ember: #ff6a1a;
  --gold: #d4a843;
  --rune: #9b5de5;
  --steel: #8ca3b8;
  --text: #e8dff2;
  --dim: #8a7a9b;
}
```

Fonts: Load from Google Fonts:
- `Cinzel Decorative` for logo/titles
- `Crimson Pro` for body text

Key UI patterns:
- Buttons use `clip-path: polygon(8px 0%, 100% 0%, calc(100%-8px) 100%, 0% 100%)` for angled corners
- Active states use box-shadow with rgba of the accent color
- Step indicator in top nav: numbered circles, active = ember color
- Loading states: CSS keyframe spinning ring (no library)
- Images displayed in aspect-ratio: 1 / 1 boxes with object-fit: cover

---

## ERROR HANDLING

For every API call, show user-friendly errors:
- Gemini rate limit (429): "Slow down — Gemini needs a moment. Retrying in 10s..."
- Meshy insufficient credits (402): "Meshy credits needed — add credits at meshy.ai"
- Network error: "Connection issue — check your internet and try again"
- Meshy task failed: "3D generation failed — try a different description or image"

Show errors as a toast notification in bottom-right corner that auto-dismisses after 5 seconds.

---

## IMPORTANT IMPLEMENTATION NOTES

1. **Gemini image response parsing:**
```javascript
// Server-side: extract base64 from Gemini response
const candidate = data.candidates[0];
const imagePart = candidate.content.parts.find(p => p.inlineData);
const base64 = imagePart.inlineData.data;
const mimeType = imagePart.inlineData.mimeType;
```

2. **Meshy polling:** Poll every 4000ms (4 seconds), not faster. Too frequent = rate limit.

3. **Meshy test key:** For testing without spending credits, use:
`msy_dummy_api_key_for_test_mode_12345678`
This returns fake task data that succeeds after a few polls. GLB URL will be a placeholder.

4. **GLB loading fallback:** If Meshy GLB URL fails to load in Three.js (CORS issue with Meshy CDN), use this fallback:
```javascript
// Generate a basic humanoid-ish shape as placeholder
const geo = new THREE.CapsuleGeometry(0.2, 1, 8, 16);
const mat = new THREE.MeshStandardMaterial({ color: 0xff6a1a, wireframe: false });
const fallback = new THREE.Mesh(geo, mat);
scene.add(fallback);
```

5. **No Meshy GLB CORS issue workaround:** Route GLB fetching through your server:
```javascript
// Server route to proxy GLB download
app.get('/api/proxy/glb', async (req, res) => {
  const { url } = req.query;
  const response = await fetch(url);
  const buffer = await response.arrayBuffer();
  res.set('Content-Type', 'model/gltf-binary');
  res.send(Buffer.from(buffer));
});
```
Then on client use `/api/proxy/glb?url=${encodeURIComponent(meshyGlbUrl)}`

6. **4 side views parallel generation:**
```javascript
const [back, left, right] = await Promise.all([
  generateSideView(prompt, frontImageBase64, 'back'),
  generateSideView(prompt, frontImageBase64, 'left'),
  generateSideView(prompt, frontImageBase64, 'right')
]);
```

7. **Gemini model to use (2025):**
Use `gemini-2.5-flash-preview-04-17` for image generation.
The `gemini-2.0-flash-exp-image-generation` model mentioned in older docs is deprecated.

8. **Gemini API endpoint:**
```
POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-04-17:generateContent?key={KEY}
```

---

## WHAT TO BUILD FIRST (Priority Order)

1. `package.json` + install dependencies
2. `server.js` with all routes (use dummy responses first to test routing)
3. `public/index.html` basic structure with all 6 steps hidden/shown
4. `public/css/style.css` full styling
5. Step 1 — text input + real Gemini call working
6. Step 2 — 4-side views working
7. Step 4 — Meshy generation + polling working
8. `public/js/viewer.js` — Three.js viewer loading real GLB
9. Step 5 — parts library + bone parenting
10. Step 3 — zone inpainting (most complex, do last)
11. Step 5b/6 — preview + dummy checkout

---

## HOW TO RUN

```bash
# Install dependencies
npm install

# Add your keys to .env
# GEMINI_KEY=your_key
# MESHY_KEY=your_key (or use msy_dummy_api_key_for_test_mode_12345678)

# Start server
npm run dev

# Open browser
# http://localhost:3000
```

---

## WHAT SUCCESS LOOKS LIKE

When complete, a user should be able to:
1. Open http://localhost:3000
2. Type "a dwarf paladin in golden armor with a warhammer"
3. Click Generate — see a real AI image appear within 10 seconds
4. Click Approve All — see 3 more side views generate (back/left/right)
5. Click Preview & Order — see the dummy checkout
6. OR: Click Advanced Edits → select Head zone → type "add a horned helmet" → see only the head change
7. Click Generate 3D — watch real Meshy polling progress
8. See a 3D model load in the Three.js viewer
9. Click weapon thumbnails — see parts attach to the character
10. Click "Proceed to Order" — see the scale/material selector + dummy checkout button

That's the complete working prototype. Everything after that (real payment, print fulfillment, user accounts, community library) is Phase 2.
