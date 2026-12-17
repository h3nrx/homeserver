#!/bin/bash
# Change the password locally, preserving two-factor authentication.
set -euo pipefail
cd "$(dirname "$0")"

IFS= read -rsp "New admin password (12 to 256 characters): " first; echo
IFS= read -rsp "Once more to check: " second; echo
if [ "$first" != "$second" ]; then echo "ERROR: The passwords don't match."; exit 1; fi
if [ "${#first}" -lt 12 ]; then echo "ERROR: At least 12 characters."; exit 1; fi

# Use the same unprivileged user as the panel, even when invoked via sudo.
mkdir -p panel-data
if [ "$(id -u)" -eq 0 ]; then
  chown 1000:1000 panel-data
  chmod 700 panel-data
fi
printf '%s' "$first" | docker run --rm -i --network none --user 1000:1000 --read-only \
  -v "$PWD/panel:/app:ro" -v "$PWD/panel-data:/data" node:22-alpine node /app/hash.js
unset first second
echo PASSWORD-SET
