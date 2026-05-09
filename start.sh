#!/bin/bash
set -e

echo "=== GencosIMS 팀 협업 앱 시작 ==="

# Start backend
echo "[1/2] 백엔드 시작 (포트 8000)..."
cd "$(dirname "$0")/backend"
pip install -r requirements.txt -q
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

# Start frontend
echo "[2/2] 프론트엔드 시작 (포트 3000)..."
cd "$(dirname "$0")/frontend"
npm install --silent
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ 앱이 시작되었습니다!"
echo "   프론트엔드: http://localhost:3000"
echo "   백엔드 API: http://localhost:8000"
echo "   API 문서:   http://localhost:8000/docs"
echo ""
echo "종료하려면 Ctrl+C를 누르세요."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait
