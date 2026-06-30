#!/bin/bash
# FOS Visit Tracker - Quick Start Script
# Runs both backend and frontend together for local development

echo "🚀 Starting FOS Visit Tracker..."

# Start backend
echo "📦 Starting backend server on port 5000..."
cd server
if [ ! -d "node_modules" ]; then
  echo "Installing server dependencies..."
  npm install
fi
npm run dev &
SERVER_PID=$!

cd ../client

# Start frontend
echo "🎨 Starting frontend on port 5173..."
if [ ! -d "node_modules" ]; then
  echo "Installing client dependencies..."
  npm install
fi
npm run dev &
CLIENT_PID=$!

echo ""
echo "✅ FOS Visit Tracker is running!"
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:5000"
echo ""
echo "Press Ctrl+C to stop both servers"

trap "kill $SERVER_PID $CLIENT_PID" EXIT
wait
