#!/bin/bash
set -e

# Find the latest solution directory
SOLUTIONS_DIR="solutions"

if [ ! -d "$SOLUTIONS_DIR" ]; then
  echo "No solutions directory found"
  exit 1
fi

# Get the most recent solution (sorted by date)
LATEST=$(ls -1 "$SOLUTIONS_DIR" 2>/dev/null | sort -r | head -1)

if [ -z "$LATEST" ]; then
  echo "No solutions found yet"
  # Create a placeholder page
  mkdir -p .vercel-output/static
  cat > .vercel-output/static/index.html << 'EOF'
<!DOCTYPE html>
<html>
<head><title>HN Solver</title></head>
<body style="font-family: sans-serif; text-align: center; padding: 50px;">
  <h1>HN Solver</h1>
  <p>No solutions have been built yet. Check back after the first daily run!</p>
</body>
</html>
EOF
  exit 0
fi

echo "Building latest solution: $LATEST"

cd "$SOLUTIONS_DIR/$LATEST"

# Install dependencies if package.json exists
if [ -f "package.json" ]; then
  npm install

  # Build if it's a Next.js app
  if grep -q '"next"' package.json; then
    npm run build

    # Copy the build output to Vercel's expected location
    mkdir -p ../../.vercel-output
    cp -r .next ../../.vercel-output/
  fi
fi

echo "Build complete for $LATEST"
