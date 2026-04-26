#!/bin/bash
# Quick admin grant script
# Usage: ./grant-subscription.sh redacted@example.invalid pro "2025-05-26"

EMAIL=$1
PLAN=${2:-"pro"}
EXPIRES=${3:-""}

if [ -z "$EMAIL" ]; then
  echo "Usage: $0 <email> [plan] [expiry-date]"
  echo "Example: $0 redacted@example.invalid pro 2025-05-26"
  exit 1
fi

EXPIRES_ISO=""
if [ -n "$EXPIRES" ]; then
  # Convert YYYY-MM-DD to ISO timestamp
  EXPIRES_ISO=$(date -d "$EXPIRES" -u +"%Y-%m-%dT00:00:00Z" 2>/dev/null || echo "")
fi

# Try to detect the correct host
HOST=${CHARMIQ_HOST:-"http://localhost:3000"}

echo "Granting $PLAN to $EMAIL"
if [ -n "$EXPIRES_ISO" ]; then
  echo "Expires: $EXPIRES_ISO"
fi

curl -s -X POST "$HOST/api/admin/grant-by-email" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$EMAIL\",
    \"plan\": \"$PLAN\",
    \"expiresAt\": $([ -n "$EXPIRES_ISO" ] && echo "\"$EXPIRES_ISO\"" || echo "null")
  }" | jq .

echo ""
echo "✅ Done!"
