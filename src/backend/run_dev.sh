#!/usr/bin/env bash
# Quick-start for local dev. Run from src/backend/
set -e

echo "🐘  Starting PostgreSQL..."
cd ../..
docker compose up -d db
sleep 3   # wait for healthcheck

echo "📦  Installing dependencies..."
cd src/backend
pip install -r requirements.txt -q

echo "🌱  Seeding database..."
python seed.py

echo "🚀  Starting FastAPI..."
uvicorn app.main:app --reload --port 8000
