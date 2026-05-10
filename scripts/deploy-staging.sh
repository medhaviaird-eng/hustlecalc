#!/bin/bash
# Deploy to staging environment

echo "Deploying to staging environment..."

# Check if Vercel is logged in
if ! vercel whoami > /dev/null 2>&1; then
    echo "Error: Not logged in to Vercel. Run 'vercel login' first."
    exit 1
fi

# Deploy to staging
vercel --environment=staging --yes

echo "Staging deployment complete!"
echo "Check https://staging.hustlecalc.com (or your staging URL)"