#!/bin/bash

echo "🚀 UniRide Setup Script"
echo "======================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

# Check if in monorepo root
if [ ! -d "server" ] || [ ! -d "client-rider" ] || [ ! -d "client-driver" ]; then
    echo "❌ Please run this script from the uniride-monorepo root directory"
    exit 1
fi

echo "📦 Installing dependencies..."
echo ""

# Backend
echo "${BLUE}Installing backend dependencies...${NC}"
cd server
npm install
cd ..

# Rider
echo "${BLUE}Installing rider app dependencies...${NC}"
cd client-rider
npm install

# Create .env for rider
cat > .env << EOF
VITE_API_URL=http://localhost:5000
VITE_MAPBOX_TOKEN=pk.eyJ1IjoibWFycmlhbnNodWwiLCJhIjoiY204engxbjkwMGdkZjJqcG5pMjN1d2Z4MCJ9.EiL8f-TjC6ho92bTCKShtw
EOF

cd ..

# Driver
echo "${BLUE}Installing driver app dependencies...${NC}"
cd client-driver
npm install

# Create .env for driver
cat > .env << EOF
VITE_API_URL=http://localhost:5000
VITE_MAPBOX_TOKEN=pk.eyJ1IjoibWFycmlhbnNodWwiLCJhIjoiY204engxbjkwMGdkZjJqcG5pMjN1d2Z4MCJ9.EiL8f-TjC6ho92bTCKShtw
EOF

cd ..

echo ""
echo "${GREEN}✅ Setup complete!${NC}"
echo ""
echo "📝 Next steps:"
echo "  1. Start MongoDB: sudo systemctl start mongod (or use MongoDB Atlas)"
echo "  2. Terminal 1: cd server && npm run dev"
echo "  3. Terminal 2: cd client-rider && npm run dev"
echo "  4. Terminal 3: cd client-driver && npm run dev"
echo ""
echo "🌐 URLs:"
echo "  - Backend API: http://localhost:5000"
echo "  - Rider App: http://localhost:5173"
echo "  - Driver App: http://localhost:5174"
echo ""
echo "🔑 All API keys are already configured!"
echo ""
