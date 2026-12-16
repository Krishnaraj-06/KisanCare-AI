# KisanCare AI

**AI-Powered Farmer Advisory, Crop Disease Vision, and Mandi Intelligence Platform**

KisanCare AI combines a React + Vite farmer dashboard, a Flask API backend with SQLite authentication, live Open-Meteo weather and `data.gov.in` Mandi price integrations, and a hybrid PyTorch + FAISS RAG crop disease diagnostic pipeline (`ConvNeXt + Swin -> Temperature Scaling -> Grad-CAM -> RAG -> Llama 3.3`).

---

## 1. Problem Statement & Overview

Smallholder farmers often lack timely, localized agronomic guidance across crop disease identification, weather stress, and mandi pricing. Relying solely on unconstrained LLM chat can produce generic or ungrounded advice. KisanCare AI addresses this by combining a dedicated PyTorch computer-vision + FAISS RAG pipeline with live Open-Meteo weather and `data.gov.in` market data behind a React + Flask web application.

---

## 2. Key Features

- **Crop Health & Disease Diagnosis (`ml/` + `/ml/analyze` + `/image`)**:
  - Image quality gating, ConvNeXt + Swin ensemble classification, temperature-scaled uncertainty estimation, Grad-CAM visual attribution, and FAISS + `SentenceTransformer` agricultural RAG grounding.
  - Falls back cleanly to Vision LLMs (Gemini / Groq Llama Scout) when local model weights are absent.
- **Weather & Field Decision Support (`/weather`, `/decision-support`)**: Live Open-Meteo weather integration and crop-stage irrigation, fertilizer, and pest-risk advisories.
- **Mandi Price Intelligence (`/mandi`, `/mandi/insights`)**: Fetches live market records from `data.gov.in` (with curated fallback prices), computes 7-day trends + 4-day momentum forecasts, and generates `SELL` / `WAIT` recommendations.
- **Farm Tracker & Multilingual Chat (`/chat`)**: Interactive farmer advisory chatbot and Leaflet field mapping.
- **Persistent Auth (`backend/db.py`)**: SQLite-backed user storage with `werkzeug.security` password hashing and `itsdangerous` signed session tokens.

---

## 2. Architecture

### System Architecture

```mermaid
flowchart LR
    UI["React + Vite Frontend<br/>(src/pages/*)"] -->|REST API| Flask["Flask Backend<br/>(backend/app.py)"]
    Flask --> AuthDB[("SQLite Users DB<br/>(backend/db.py)")]
    Flask -->|Weather| OpenMeteo["Open-Meteo API"]
    Flask -->|Market Prices| DataGov["data.gov.in Mandi API"]
    Flask -->|Chat & Vision| LLM["Groq / Gemini / OpenAI"]
    Flask -->|/ml/analyze| MLPipeline["ML & RAG Pipeline<br/>(ml/inference_engine.py, ml/rag/)"]
```

### Crop Disease & RAG Diagnostic Pipeline (`/ml/analyze`)

```mermaid
flowchart TD
    Img["Uploaded Crop Image"] --> QG["Quality Gate<br/>(ml/preprocessing/quality_gate.py)"]
    QG --> Ens["ConvNeXt + Swin Ensemble<br/>(ml/ensemble/ensemble.py)"]
    Ens --> Cal["Temperature Scaling & Uncertainty Check<br/>(ml/uncertainty/calibration.py)"]
    Ens --> GC["Grad-CAM Heatmap<br/>(ml/explainability/gradcam.py)"]
    Cal --> RAG["FAISS + SentenceTransformer Retrieval<br/>(ml/rag/retriever.py)"]
    RAG --> LLM["Llama 3.3 Grounded Advisory"]
    LLM --> Resp["Structured JSON Response"]
```

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router, Leaflet / React-Leaflet, Lucide Icons |
| **Backend** | Python 3.10+, Flask 3, Flask-CORS, SQLite (`backend/db.py`), `itsdangerous` |
| **ML & RAG (`ml/`)** | PyTorch, `timm` (ConvNeXt, Swin), FAISS, `sentence-transformers`, PyYAML |
| **External APIs** | Groq, Google Gemini, OpenAI, Open-Meteo, `data.gov.in` |
| **Testing & CI** | `pytest` (`backend/tests/`), Vite production build (`npm run build`), GitHub Actions |

---

## 4. Repository Structure

```text
KisanCare-AI/
├── .github/workflows/ci.yml      # Backend pytest + Frontend Vite build CI
├── backend/
│   ├── app.py                    # Flask API routes (auth, weather, chat, mandi, ml)
│   ├── db.py                     # SQLite user persistence & password hashing
│   ├── requirements.txt          # Core Flask API dependencies
│   └── tests/test_api.py         # Automated backend pytest suite
├── ml/                           # PyTorch training, ensemble, Grad-CAM, and FAISS RAG
│   ├── classification/
│   ├── ensemble/
│   ├── evaluation/
│   ├── explainability/
│   ├── preprocessing/
│   ├── rag/
│   └── uncertainty/
├── src/
│   ├── config/api.js             # Environment-aware API_BASE_URL (VITE_API_URL)
│   ├── context/                  # AuthContext & TranslationContext
│   ├── engine/                   # Weather, crop profiles, advisory helpers
│   ├── pages/                    # ModernDashboard, CropHealth, MandiPrices, Weather, FarmTracker
│   └── services/authService.js
├── config.yaml                   # ML & RAG configuration
├── requirements_ml.txt           # Optional heavy ML dependencies (PyTorch, timm, faiss)
├── .env.example
└── package.json
```

---

## 5. Installation & Configuration

### Backend Setup

```bash
git clone https://github.com/Krishnaraj-06/KisanCare-AI.git
cd KisanCare-AI

python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate

pip install -r backend/requirements.txt pyyaml
# Optional: for local PyTorch ConvNeXt/Swin + FAISS RAG inference:
# pip install -r requirements_ml.txt
```

### Frontend Setup

```bash
npm install
cp .env.example .env
```

### Environment Variables

| Variable | Description |
| :--- | :--- |
| `GROQ_API_KEY` | Groq API key for chat, decision support, and vision fallback |
| `GOOGLE_API_KEY` | Optional Google Gemini key for crop image vision fallback |
| `OPENAI_API_KEY` | Optional OpenAI fallback key |
| `DATA_GOV_KEY` | Optional `data.gov.in` key for live Mandi market prices |
| `SECRET_KEY` | Flask signing key for session tokens |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins (default `http://localhost:5173,http://127.0.0.1:5173`) |
| `VITE_API_URL` | Frontend API base URL (default `http://localhost:5001`) |

---

## 6. Execution & Testing

### Run Backend & Frontend

```bash
# Terminal 1: Flask API (port 5001)
python backend/app.py

# Terminal 2: Vite Frontend (port 5173)
npm run dev
```

### Run Tests & Production Build

```bash
pytest backend/tests -v
npm run build
```

---

## 7. API Documentation

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health check |
| `POST` | `/auth/register`, `/auth/login` | SQLite user registration & login (Werkzeug password hashes + signed token) |
| `GET` | `/weather`, `/weather/detailed` | Live Open-Meteo forecasts |
| `POST` | `/chat`, `/decision-support` | Multilingual advisory chat and HTML-escaped crop decision support |
| `POST` | `/image`, `/ml/analyze` | Vision LLM fallback and ConvNeXt/Swin + Grad-CAM + FAISS RAG diagnosis |
| `GET` | `/mandi`, `/mandi/insights` | Live/fallback Mandi records, 7-day trend, 4-day momentum forecast, `SELL`/`WAIT` signal |

---

## 8. Engineering Decisions

- **SQLite Auth & HTML Escaping (`backend/db.py`, `backend/app.py`)**: Replaced in-memory plaintext user storage with persistent SQLite + `werkzeug.security` hashing and escaped LLM output via `html.escape` prior to markdown rendering in `/decision-support`.
- **Two-Tier ML Deployment (`backend/requirements.txt` vs `requirements_ml.txt`)**: Keeps lightweight API dependencies separate from heavy PyTorch/FAISS packages, with graceful fallback in `/ml/analyze` when model weights are unavailable.
- **Environment-Driven Frontend Config (`src/config/api.js`)**: Centralizes `VITE_API_URL` across all React pages for clean local vs. production deployment.

---

## 9. Deployment Readiness & UI Pages

- **Frontend Pages**: `/` (landing), `/dashboard` (`ModernDashboard`), `/crop-health`, `/weather`, `/farm-tracker`, `/mandi`, `/profile`.
- **Frontend Hosting**: Deploy `dist/` (`npm run build`) to Vercel or Netlify with `VITE_API_URL` pointing to the deployed Flask service.
- **Backend Hosting**: Deploy `backend/app.py` via Gunicorn (`gunicorn -w 2 -b 0.0.0.0:5001 backend.app:app`) on Render or Railway with `ALLOWED_ORIGINS`, `SECRET_KEY`, and LLM API keys configured.
- **Database**: Attach a persistent volume for `DB_PATH` (`kisancare.db`) or swap `backend/db.py` to PostgreSQL for multi-worker deployments.

---

## 10. Limitations & Future Improvements

- `AuthContext` includes a client-side `localStorage` fallback alongside `authService.js`; unifying all auth state exclusively around backend JWT/token verification is planned.
- Trained `.pth` checkpoints and FAISS index artifacts are excluded from Git (see `README_ML.md` for dataset preparation and training commands).
- `/mandi/insights` uses deterministic/moving-average estimation when `DATA_GOV_KEY` is unset or returns empty records.
