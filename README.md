# KisanCare AI - Smart Farming Solutions

KisanCare AI ek AI-powered farmer advisory system hai jo farmers ko data-driven, real-time aur personalized guidance provide karta hai.

## Features

- 🤖 **AI-Based Crop Advisory** – Crop aur environment ke hisaab se intelligent suggestions
- 🌦 **Weather-Aware Recommendations** – Climate conditions ke according real-time actions
- 🌱 **Soil & Fertilizer Guidance** – Overuse kam, efficiency zyada
- 📊 **Data-Driven Insights Dashboard** – Visual, simple aur farmer-friendly
- 📱 **Easy-to-Use Interface** – Non-technical users ke liye bhi usable

## Tech Stack

- React 18
- Vite
- React Router DOM
- Lucide React (Icons)
- Modern CSS with CSS Variables

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

Application `http://localhost:3000` par start hogi.

## Troubleshooting

Agar browser load nahi ho raha:

1. **Dependencies install karein:**
   ```bash
   npm install
   ```

2. **Dev server start karein:**
   ```bash
   npm run dev
   ```

3. **Browser console check karein** (F12) - koi error hai to batao

4. **Port already in use?** - Port 3000 pe koi aur app chal rahi hai to:
   - Us app ko band karein, ya
   - `vite.config.js` me port change karein

5. **Clear browser cache** - Ctrl+Shift+R (hard refresh)

6. **Check terminal** - koi error message dikh raha hai?

## Build

```bash
npm run build
```

## Project Structure

```
KisanCare-AI/
├── src/
│   ├── components/      # Reusable UI components
│   │   ├── Button.jsx
│   │   ├── Card.jsx
│   │   └── Badge.jsx
│   ├── pages/           # Page components
│   │   ├── Homepage.jsx
│   │   └── Dashboard.jsx
│   ├── App.jsx          # Main app component
│   ├── main.jsx         # Entry point
│   └── index.css        # Global styles
├── index.html
├── package.json
└── vite.config.js
```

## Design Philosophy

- **Premium Aesthetics**: Smooth gradients, soft shadows, rounded cards
- **Farmer-Friendly**: Simple language, clear visual hierarchy
- **Nature-Inspired Colors**: Fresh greens, earth browns, sky blues
- **Micro-Interactions**: Hover effects, smooth transitions
- **Mobile-First**: Responsive design for all devices

## License

MIT
