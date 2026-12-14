#!/usr/bin/env bash
# Automated PostgreSQL backup to Cloudflare R2 (S3-compatible)
# Usage:
#   DATABASE_URL="postgresql://..." \
#   R2_ENDPOINT="https://<ACCOUNT_ID>.r2.cloudflarestorage.com" \
#   R2_BUCKET="property-hub-backups" \
#   AWS_ACCESS_KEY_ID="..." \
#   AWS_SECRET_ACCESS_KEY="..." \
#   ./scripts/backup-to-r2.sh

set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${R2_ENDPOINT:?R2_ENDPOINT is required}"
: "${R2_BUCKET:?R2_BUCKET is required}"
: "${AWS_ACCESS_KEY_ID:?AWS_ACCESS_KEY_ID is required}"
: "${AWS_SECRET_ACCESS_KEY:?AWS_SECRET_ACCESS_KEY is required}"

TIMESTAMP=$(date -u +"%Y-%m-%d_%H-%M-%S")
TMP_FILE="/tmp/property-hub-${TIMESTAMP}.dump"
R2_KEY="backups/property-hub-${TIMESTAMP}.dump"

cleanup() {
  rm -f "${TMP_FILE}"
}
trap cleanup EXIT

echo "[$(date -u)] Starting PostgreSQL dump..."
pg_dump "${DATABASE_URL}" --format=custom --compress=9 --no-owner --no-acl -f "${TMP_FILE}"

echo "[$(date -u)] Uploading to Cloudflare R2 (${R2_BUCKET}/${R2_KEY})..."
AWS_DEFAULT_REGION=auto aws s3 cp "${TMP_FILE}" "s3://${R2_BUCKET}/${R2_KEY}" \
  --endpoint-url "${R2_ENDPOINT}" \
  --only-show-errors

echo "[$(date -u)] Backup uploaded successfully: ${R2_KEY}"
