#!/bin/bash

set -e

# Colors for output
YELLOW='\033[1;33m'
NC='\033[0m'

warn() { echo -e "${YELLOW}[WARN] $1${NC}"; }

REPO_HOST=github.com
REPO_PATH=arduino/app-bricks-examples
REPO_URL="https://${REPO_HOST}/${REPO_PATH}"

SUB_DIR=learn-docs
BRANCH=main
ROOT=$(git rev-parse --show-toplevel)
DEST=$ROOT/standalone-apps/app-lab-desktop/internal/learn/assets

if [[ -d "$DEST" ]]; then
    exit 0
fi

echo "🔄 Downloading learn assets"

TMP_DIR=$(mktemp -d)
trap 'rm -rf "$TMP_DIR"' EXIT

git -C "$TMP_DIR" init -q
git -C "$TMP_DIR" remote add origin "$REPO_URL"
git -C "$TMP_DIR" sparse-checkout init --cone
git -C "$TMP_DIR" sparse-checkout set "$SUB_DIR"
git -C "$TMP_DIR" pull origin "$BRANCH" -q

add_lastmod() {
    BASEPATH="$1"
    if [ -z "$BASEPATH" ]; then
        warn "Usage: $0 <BASEPATH>"
        exit 1
    fi

    # Find all .md files inside BASEPATH (depth 0 = BASEPATH, depth 1 = its subfolders)
    find $BASEPATH -maxdepth 2 -type f -name "*.md" | while read -r FILE; do
    LASTMOD=$(git -C "$BASEPATH" log -1 --date=short --format="%cd" -- "$FILE" 2>/dev/null || true)
    if [ -z "$LASTMOD" ]; then
        continue
    fi

    printf '%s\n' "$LASTMOD" > "$FILE.lastmod"
    done
}

add_lastmod $TMP_DIR/$SUB_DIR

rm -rf $DEST
mkdir -p $DEST
mv $TMP_DIR/learn-docs/* $DEST
