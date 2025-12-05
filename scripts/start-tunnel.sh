#!/bin/bash
# Quick setup script for webhook tunnel
# This uses localtunnel without global installation

set -e

echo "🌐 Setting up webhook tunnel..."
echo ""

# Check if we can use npx
if ! command -v npx &> /dev/null; then
    echo "❌ npx not found. Please install Node.js"
    exit 1
fi

echo "📦 Starting localtunnel on port 3000..."
echo "⚠️  Keep this terminal open while testing!"
echo ""

# Run localtunnel
npx localtunnel --port 3000
