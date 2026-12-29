#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required" >&2
  exit 2
fi

# Outside the repository: a dump holds every customer's details.
output_dir="${BACKUP_DIR:-$HOME/fancy-backups}"
umask 077
mkdir -p "$output_dir"
file="$output_dir/fancy-$(date +%F-%H%M%S).dump"
pg_dump --format=custom --no-owner --file="$file" "$DATABASE_URL"
echo "Wrote $file"
