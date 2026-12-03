#!/usr/bin/env bash
# Run on the operator's trusted machine. Does not read/store secrets in Git.
set -euo pipefail
umask 077
for tool in pg_dump age realpath sha256sum; do command -v "$tool" >/dev/null || { echo "Missing tool: $tool" >&2; exit 1; }; done
: "${PGHOST:?Set the dedicated pilot DB host in your secure environment}"
: "${PGUSER:?Set the DB user in your secure environment}"
: "${PGDATABASE:?Set PGDATABASE}"
: "${AGE_RECIPIENT:?Set an approved age public recipient (not a private key)}"
: "${BACKUP_DIR:?Set an encrypted/offsite vault directory outside this repository}"
# The shared pooler host is NOT project-specific: bind it to the exact project user.
export PGPORT="${PGPORT:-5432}"
[[ "$PGPORT" == '5432' ]] || { echo 'Only direct/session port 5432 allowed; transaction pooling refused.' >&2; exit 1; }
case "$PGHOST:$PGUSER" in
 'db.brgxbnpndnlsenfesliy.supabase.co:postgres'| 'aws-1-ap-southeast-1.pooler.supabase.com:postgres.brgxbnpndnlsenfesliy') ;;
 *) echo 'Wrong project host/user pair; refusing backup.' >&2; exit 1;;
esac
[[ "$PGDATABASE" == 'postgres' ]] || { echo 'Unexpected database; refusing backup.' >&2; exit 1; }
export PGSSLMODE=verify-full
export PGSSLROOTCERT="${PGSSLROOTCERT:-system}"
mkdir -p "$BACKUP_DIR"
repo="$(realpath "$(dirname "$0")/..")"
vault="$(realpath "$BACKUP_DIR")"
case "$vault/" in "$repo/"*) echo 'Backups must not be stored inside the repository.' >&2; exit 1;; esac
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
file="$vault/bestari-pilot-$stamp.dump.age"
[[ ! -e "$file" && ! -e "$file.partial" ]] || { echo 'Backup name exists; refusing overwrite.' >&2; exit 1; }
trap 'rm -f -- "$file.partial"' EXIT
# Scope: application + Auth + migration history, NOT a full Supabase/PITR backup.
# Include ACLs: restored privacy must not depend on broad default grants.
pg_dump --format=custom --no-owner --schema=public --schema=auth --schema=supabase_migrations \
 | age --encrypt --recipient "$AGE_RECIPIENT" --output "$file.partial"
[[ -s "$file.partial" ]] || { echo 'Empty backup' >&2; exit 1; }
mv -- "$file.partial" "$file"
sha256sum "$file" > "$file.sha256"
echo 'Encrypted backup created. Verify decryption/TOC in a secure environment and copy offsite.'
echo 'A successful dump is not a successful restore drill. See docs/pilot-operations.md.'
