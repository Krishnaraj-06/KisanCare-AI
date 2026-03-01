# KisanCare AI - Smart Farming Assistant

AI-powered agricultural platform for Indian farmers with real-time weather, crop health analysis, and intelligent farming advice.

## Features

### 🌤️ Weather Forecast
- Real-time weather data for any location
- 7-day detailed forecast
- Hourly predictions
- Weather alerts for farming
- Farming advisories based on conditions

### 🌱 Crop Health Analysis
- AI-powered disease detection
- Upload crop images for instant diagnosis
- Treatment recommendations
- Prevention tips
- Cost estimates

### 💬 AI Chatbot
- Ask farming questions
- Get instant expert advice
- Image analysis support
- Multi-language support

### 📍 Location-Based Insights
- Interactive map
- GPS location detection
- Regional farming recommendations
- Soil and weather analysis

## Tech Stack

**Frontend:**
- React 18
- React Router
- Leaflet Maps
- Lucide Icons
- Vite

**Backend:**
- Flask (Python)
- Gemini AI (Google)
- Groq API (Llama 3.3)
- Open-Meteo Weather API

## Installation

### Prerequisites
- Node.js (v16+)
- Python (v3.8+)
- npm or yarn

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
python app.py
```

Backend runs on `http://localhost:5001`

### Frontend Setup
```bash
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`

## Environment Variables

Create `backend/.env` file:
```
GROQ_API_KEY=your_groq_api_key
GOOGLE_API_KEY=your_google_api_key
```

## Usage

1. **Register/Login** - Create your farmer account
2. **Dashboard** - View farm overview and AI insights
3. **Weather** - Check weather forecasts for your location
4. **Crop Health** - Upload crop images for disease detection
5. **AI Chat** - Ask farming questions anytime

## API Endpoints

- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `GET /weather/detailed?location=city` - Weather data
- `POST /image` - Crop image analysis
- `POST /chat` - AI chatbot
- `POST /decision-support` - Farming recommendations

## Project Structure

```
KisanCare-AI/
├── backend/
│   ├── app.py              # Flask backend
│   ├── .env                # API keys
│   └── requirements.txt    # Python dependencies
├── src/
│   ├── pages/              # React pages
│   ├── components/         # Reusable components
│   ├── context/            # Auth & Translation
│   └── App.jsx             # Main app
├── package.json            # Node dependencies
└── vite.config.js          # Vite config
```

## Features in Detail

### Weather Tab
- Current temperature, humidity, wind
- UV index and visibility
- Hourly forecast (7 hours)
- 5-day forecast
- Weather alerts (high temp, strong wind)
- Farming advisories

### Crop Health Tab
- Take photo or upload image
- AI disease detection
- Severity assessment (Mild/Moderate/Severe)
- Root cause analysis
- Treatment steps
- Prevention measures
- Cost estimation
- Recommended actions

### Dashboard
- Interactive map
- Real-time weather
- AI farming advisory
- Location-based recommendations

## Contributing

This is a farming assistance project. Contributions welcome!

## License

MIT License

## Support

For issues or questions, please create an issue in the repository.

---

**Made with ❤️ for Indian Farmers**
