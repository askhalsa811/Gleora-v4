# MiniForge — AI-Powered D&D Character Creator

A web application that transforms text descriptions of D&D characters into AI-generated concept art and interactive 3D models.

## Features

- **Step-by-Step Character Creation Flow**
  1. Describe your character in text
  2. Generate concept art with Gemini API
  3. Create 4-side views (front/back/left/right)
  4. Edit specific body zones with inpainting
  5. Generate 3D model with Meshy API
  6. View and customize 3D model with weapons/helmets
  7. Complete order/checkout

- **Real API Integration**
  - Google Gemini API for concept art and side views
  - Meshy API for 3D model generation
  - Three.js for interactive 3D viewing

- **Dark Forge Aesthetic**
  - Professional dark UI with gold/orange accents
  - Smooth animations and transitions
  - Responsive design

## Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: Vanilla JavaScript (no build step required)
- **3D Viewer**: Three.js r160+
- **Styling**: Custom CSS with dark theme

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure API Keys

Copy `.env.example` to `.env` and add your API keys:

```bash
cp .env.example .env
```

Then edit `.env`:

```env
GEMINI_KEY=your_gemini_api_key
MESHY_KEY=your_meshy_api_key
PORT=3000
```

**Getting API Keys:**
- **Gemini**: https://ai.google.dev/
- **Meshy**: https://www.meshy.ai/

### 3. Run the Server

```bash
npm start
```

Or with auto-reload:

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## File Structure

```
miniforge/
├── server.js                 # Express server with API proxies
├── package.json
├── .env                      # API keys (create from .env.example)
├── .gitignore
├── README.md
└── public/
    ├── index.html           # Main single-page app
    ├── css/
    │   └── style.css        # Dark forge styling
    └── js/
        ├── app.js           # Main app logic + step navigation
        ├── gemini.js        # Gemini API calls
        ├── meshy.js         # Meshy API calls & polling
        ├── viewer.js        # Three.js scene setup
        └── parts.js         # Parts library
```

## API Routes

### Gemini Routes
- `POST /api/gemini/generate` - Generate concept art from text
- `POST /api/gemini/sideview` - Generate side views (front/back/left/right)
- `POST /api/gemini/inpaint` - Edit specific body zones

### Meshy Routes
- `POST /api/meshy/generate` - Start 3D model generation
- `GET /api/meshy/status/:taskId` - Poll generation progress
- `POST /api/meshy/rigging` - Trigger auto-rigging (optional)

### Utility
- `GET /api/parts` - Get parts manifest (weapons/helmets/shields)
- `GET /health` - Health check

## Customization

### Parts Library

Edit `/api/parts` response in `server.js` to add/remove weapons, helmets, shields.

### Styling

Modify CSS variables in `public/css/style.css`:

```css
:root {
  --ember: #ff6a1a;      /* Primary accent color */
  --gold: #d4a843;       /* Secondary accent */
  --rune: #9b5de5;       /* Magical accent */
  /* ... */
}
```

### UI Text

Search and replace in `public/index.html` for custom messaging.

## Known Limitations

- **Image Generation**: Placeholder responses in Gemini API calls (requires real Gemini Vision API setup)
- **3D Models**: Meshy API integration requires active subscription
- **Parts**: Currently simple geometric shapes; can be replaced with real GLB models
- **Payment**: Checkout is a demo button (no Stripe integration)

## Future Improvements

- Real Gemini Vision API integration for actual image generation
- Swap placeholder 3D parts with rigged GLB models
- Stripe payment integration
- User accounts and saved characters
- Animation and pose customization
- Export character sheet as PDF

## License

MIT

---

**Built with ❤️ for D&D players and character creators**
