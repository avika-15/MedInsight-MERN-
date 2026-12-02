# MedInsight MERN 🩺

> **Educational research prototype.** NOT for clinical or diagnostic use.

The MERN-stack version of [MedInsight](../README.md) — same chest X-ray AI classifier (COVID-19 / Normal / Viral Pneumonia), rebuilt with **MongoDB, Express, React, Node.js** instead of FastAPI + Python.

---

## What's Different from the Original

| Feature | Original (FastAPI) | This (MERN) |
|---|---|---|
| Backend language | Python / FastAPI | Node.js / Express |
| ML runtime | TensorFlow in-process | Python subprocess (ML bridge) |
| Database | None | **MongoDB** — prediction history |
| Frontend routing | Single page | React Router (History page) |
| API prefix | `/predict` | `/api/predict` |
| Extra page | — | `/history` — full prediction log |

The ML model, dataset, and training are **identical** — only the web stack changes.

---

## Dataset

Same dataset as the original project:

| Property | Value |
|---|---|
| **Name** | COVID-19 Radiography Database |
| **Source** | [Kaggle — tawsifurrahman](https://www.kaggle.com/datasets/tawsifurrahman/covid19-radiography-database) |
| **License** | CC BY 4.0 |
| **Classes** | COVID (3,616) · Normal (10,192) · Viral_Pneumonia (1,345) |
| **Total** | **15,153 images** (Lung_Opacity excluded) |
| **Split** | 70% train / 15% val / 15% test, stratified |
| **Format** | PNG, 299×299 → resized to 224×224 for training |

> Rahman, T. et al. *Computers in Biology and Medicine*, 132, 2021. [DOI](https://doi.org/10.1016/j.compbiomed.2021.104319)

---

## Architecture

```
User (browser)
    │  HTTPS
    ▼
React + Vite (Render Static Site)
  Navbar · Hero · Upload · Results · Charts · History
    │  POST /api/predict   GET /api/health   GET /api/history
    ▼
Express + Node.js (Render Web Service)
  multer upload → Python ML bridge → MongoDB save → JSON response
    │  child_process.spawn
    ▼
Python ML script  (server/ml/predict.py)
  PIL decode → preprocess → Keras model.predict → JSON stdout
    │  hf_hub_download (once per cold start)
    ▼
Hugging Face Hub  (model.keras + model_config.json)
    │
MongoDB Atlas  ← prediction history (async, non-blocking)
```

---

## Project Structure

```
medinsightmern/
├── server/                        # Express + Node.js backend
│   ├── src/
│   │   ├── index.js               # Entry point — connect DB, start server
│   │   ├── app.js                 # Express app, CORS, routes
│   │   ├── routes/
│   │   │   ├── health.js          # GET /api/health
│   │   │   ├── predict.js         # POST /api/predict
│   │   │   ├── history.js         # GET/DELETE /api/history
│   │   │   └── modelInfo.js       # GET /api/model-info
│   │   ├── models/
│   │   │   └── Prediction.js      # Mongoose schema
│   │   ├── middleware/
│   │   │   └── errorHandler.js    # Global error handler
│   │   └── utils/
│   │       └── mlRunner.js        # Node → Python ML bridge
│   ├── ml/
│   │   └── predict.py             # Python inference script
│   ├── package.json
│   └── .env.example
│
├── client/                        # React + Vite frontend
│   ├── src/
│   │   ├── main.jsx               # Entry point
│   │   ├── App.jsx                # Routes + backend polling
│   │   ├── api.js                 # Axios client
│   │   ├── index.css              # Tailwind base
│   │   └── components/
│   │       ├── Navbar.jsx
│   │       ├── Hero.jsx
│   │       ├── UploadSection.jsx
│   │       ├── ResultSection.jsx  # Bar + radar charts
│   │       ├── ModelDashboard.jsx
│   │       ├── AboutSection.jsx
│   │       ├── Disclaimer.jsx
│   │       └── HistoryPage.jsx    # NEW — MongoDB prediction history
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── .env.example
│
├── package.json                   # Root workspace scripts
├── render.yaml                    # Render Blueprint
├── .gitignore
└── README.md
```

---

## Local Development

### Prerequisites
- Node.js 18+
- Python 3.11+ with pip
- MongoDB running locally **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- The parent MedInsight repo (for the stub model at `../models/stub/`)

### 1 — Generate the stub model (one-time)

```bash
# From the parent MedInsight root (not medinsightmern/)
cd c:\Users\Dell\MedInsight
python scripts/create_stub_model.py
```

This creates `models/stub/model.keras` and `models/stub/model_config.json`.

### 2 — Install Python ML dependencies

```bash
# From the parent MedInsight root
pip install tensorflow pillow huggingface_hub
# Or activate the existing .venv
.venv\Scripts\activate
```

### 3 — Install Node dependencies

```bash
cd medinsightmern
npm run install:all
# Equivalent to:
#   npm install --prefix server
#   npm install --prefix client
```

### 4 — Configure the server

```bash
copy server\.env.example server\.env
```

Edit `server/.env`:
```env
MONGODB_URI=mongodb://localhost:27017/medinsight
PORT=5000
FRONTEND_URL=http://localhost:5173
HF_MODEL_REPO=__stub__
```

### 5 — Start the backend

```bash
npm run dev:server
# → http://localhost:5000/api/health
```

### 6 — Start the frontend (new terminal)

```bash
npm run dev:client
# → http://localhost:5173
```

The Vite proxy automatically forwards `/api/*` requests to `localhost:5000`.

---

## API Reference

All endpoints are prefixed with `/api/`.

### `GET /api/health`

```json
{
  "status": "ok",
  "model_loaded": true,
  "version": "1.0.0",
  "db": "connected",
  "stack": "MERN"
}
```

### `GET /api/model-info`

```json
{
  "model_architecture": "densenet121",
  "num_classes": 3,
  "classes": ["COVID", "Normal", "Viral_Pneumonia"],
  "input_size": [224, 224],
  "hf_repo": "your-username/medinsight-chest-xray",
  "status": "ready"
}
```

### `POST /api/predict`

**Request:** `multipart/form-data`, field `file` — PNG or JPEG, max 10 MB.

```json
{
  "predicted_class": "COVID",
  "confidence": 0.9312,
  "probabilities": [
    { "class_name": "COVID",           "probability": 0.9312 },
    { "class_name": "Normal",          "probability": 0.0523 },
    { "class_name": "Viral_Pneumonia", "probability": 0.0165 }
  ],
  "model_architecture": "densenet121",
  "disclaimer": "..."
}
```

### `GET /api/history?limit=20&page=1`

```json
{
  "total": 42,
  "page": 1,
  "limit": 20,
  "items": [ ... ]
}
```

### `DELETE /api/history/:id`

Deletes a single prediction record.

### `DELETE /api/history`

Clears all prediction history.

---

## Deployment (Render)

### Step 1 — MongoDB Atlas

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a database user and get the connection string:
   `mongodb+srv://<user>:<pass>@cluster.mongodb.net/medinsight`
3. Whitelist `0.0.0.0/0` in Network Access (Render IPs change)

### Step 2 — Train the model (optional — skip to use stub)

Follow the training instructions in the parent [MedInsight README](../README.md#10-training-instructions-google-colab), then upload to Hugging Face Hub.

### Step 3 — Deploy on Render

The `render.yaml` in this directory defines both services.

1. Push `medinsightmern/` to a GitHub repo
2. In Render dashboard → **New** → **Blueprint** → connect your repo
3. Set these environment variables in the Render dashboard:

**Backend (`medinsight-mern-backend`):**

| Variable | Value |
|---|---|
| `MONGODB_URI` | Your Atlas connection string |
| `HF_MODEL_REPO` | `your-username/medinsight-chest-xray` (or `__stub__` for dev) |
| `FRONTEND_URL` | Your frontend Render URL (set after first deploy) |

**Frontend (`medinsight-mern-frontend`):**

| Variable | Value |
|---|---|
| `VITE_API_URL` | Your backend Render URL, e.g. `https://medinsight-mern-backend.onrender.com` |

### Step 4 — Python on Render

The backend Node service needs Python to run the ML bridge. Add a `requirements.txt` in the `server/` directory and a build command that installs it:

Render **Build Command** for the backend:
```
npm install && pip install tensorflow-cpu pillow huggingface_hub
```

This installs both Node packages and the Python ML dependencies.

### Cold start note

Render free tier sleeps after 15 min inactivity. First request takes 30–90 s while Python loads TensorFlow and downloads the model. The frontend shows a "warming up" banner during this time.

---

## Memory budget (Render free tier: 512 MB)

| Component | Memory |
|---|---|
| Node.js + Express | ~60 MB |
| Python + TF imports (subprocess) | ~200 MB |
| DenseNet121 inference | ~220 MB |
| **Total** | **~480 MB** ✅ |

Use DenseNet121 or EfficientNetB0 — VGG16 (~550 MB inference) exceeds the free tier.
