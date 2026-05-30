# AI_Training - InvenTrack

InvenTrack is a modern, high-performance, fullstack inventory management system. It features a robust FastAPI backend connected to a Supabase database, and a highly interactive, responsive React + Vite + TypeScript frontend.

## 🚀 Architecture Overview

*   **Frontend**: React, Vite, TypeScript, TailwindCSS (deployed on **Vercel**).
*   **Backend**: FastAPI, SQLAlchemy, Pydantic (containerized with **Docker**, deployed on **Render**).
*   **Database**: Supabase PostgreSQL (IPv6 enabled).

---

## 🛠️ Folder Structure

```
├── backend/            # FastAPI Python backend (Docker containerized)
├── frontend/           # React + Vite + TypeScript frontend
├── tests/              # Pytest automated backend suite
├── .gitignore          # Root-level git ignore rules
└── README.md           # Project documentation
```

---

## 🔧 Configurations & Deployment

### 1. Frontend (Vercel)
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Rewrites (`vercel.json`)**: Configured to serve `index.html` for all client-side routes.
- **Environment Variables**:
  - `VITE_API_URL`: The URL of your deployed Render backend (e.g. `https://your-backend.onrender.com/api`).

### 2. Backend (Render via Docker)
- **Deployment Mode**: Docker
- **Docker Network**: Host network mode (`--network host`) to support native IPv6 address resolution for Supabase PostgreSQL databases.
- **Environment Variables**:
  - `DATABASE_URL`: Your Supabase connection string.
  - `JWT_SECRET`: Random string for JWT verification.

---

## 🧪 Testing and Quality Control

The backend includes a comprehensive suite of 17 automated tests verifying Authentication, Inventories, and Items workflows. 

To run backend tests locally:
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest
```
