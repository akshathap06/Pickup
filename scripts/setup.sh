#!/bin/bash

# pickUp - Expo React Native Setup Script
echo "🚀 Setting up pickUp Expo React Native app..."

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Make sure you're in the project root."
    exit 1
fi

# Install Expo CLI if not already installed
if ! command -v expo &> /dev/null; then
    echo "📦 Installing Expo CLI..."
    npm install -g @expo/cli
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Install iOS dependencies
echo "🍎 Installing iOS dependencies..."
cd ios && pod install && cd ..

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "⚠️  Please update .env with your actual API keys"
fi

echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env with your API keys"
echo "2. Configure app.json with your bundle identifier"
echo "3. Run 'expo start' to start the development server"
echo "4. Press 'i' to open iOS simulator"
