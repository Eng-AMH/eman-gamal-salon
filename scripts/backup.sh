#!/bin/sh
# Backup the salon database (D1) to a dated .sql file.
# Usage: ./scripts/backup.sh <database-name>      (see names with: npx wrangler d1 list)
# The file contains customer names/phones and staff password hashes: keep it private, never commit/share it.
set -e
DB="${1:-$D1_NAME}"
[ -n "$DB" ] || { echo "Usage: $0 <database-name>   (npx wrangler d1 list)"; exit 1; }
mkdir -p backups
OUT="backups/salon-$(date +%Y%m%d-%H%M%S).sql"
npx wrangler d1 export "$DB" --remote --output "$OUT"
chmod 600 "$OUT" 2>/dev/null || true
echo "Saved $OUT"
