#!/bin/bash

# Shared logic and helpers for LSP downloads

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Base directory for resources - relative to the internal/lsp folder
LSP_INTERNAL_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )/.." &> /dev/null && pwd )"
BIN_DIR="${LSP_INTERNAL_DIR}/artifacts/resources"

SCRIPTS_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
VERSIONS_FILE="${SCRIPTS_DIR}/versions.json"

# Ensure the resources directory exists
mkdir -p "${BIN_DIR}"

get_version() {
    local key="$1"
    jq -er --arg k "$key" '.[$k]' "$VERSIONS_FILE" || {
        error "No version pinned for '${key}' in ${VERSIONS_FILE}"
        return 1
    }
}

source "${SCRIPTS_DIR}/../../../scripts/platform.sh"

# TARGET_ARCH is set by `pr-test-and-build.yml` and `build:arduino-app-lab:deb`.
# When it is unset, resolve_target_arch picks the platforms to download.
PLATFORM_FILTER="$(resolve_target_arch "$TARGET_ARCH")" || exit 1

should_download_platform() {
    local folder=$1
    if [ -z "$PLATFORM_FILTER" ] || [ "$folder" == "$PLATFORM_FILTER" ]; then
        return 0
    fi
    return 1
}

# Logging helpers
info() { echo -e "${GREEN}[INFO] $1${NC}"; }
warn() { echo -e "${YELLOW}[WARN] $1${NC}"; }
error() { echo -e "${RED}[ERROR] $1${NC}"; }

# Called instead of announcing a download, so the tools share one line. mkdir
# fails when the directory exists, so only the first of the parallel scripts prints.
mark_work() {
    [ -n "${LSP_WORK_MARKER:-}" ] || return 0
    mkdir "$LSP_WORK_MARKER" 2>/dev/null && echo "🔄 Downloading lsp tools"
    return 0
}

# Helper to check if binary/folder exists and has the correct version
check_version() {
    local folder=$1
    local name=$2
    local version=$3
    
    # Remove trailing slash for basename
    local base_name=$(basename "${name%/}")
    local version_file="${BIN_DIR}/${folder}/${name%/}/${base_name}.version"
    
    if [ -f "$version_file" ]; then
        local current_version=$(cat "$version_file")
        if [ "$current_version" == "$version" ]; then
            return 0
        fi
    fi
    return 1
}

# Helper to save the version
save_version() {
    local folder=$1
    local name=$2
    local version=$3
    
    # Remove trailing slash for basename
    local base_name=$(basename "${name%/}")
    local version_file="${BIN_DIR}/${folder}/${name%/}/${base_name}.version"
    mkdir -p "$(dirname "$version_file")"
    echo "$version" > "$version_file"
}

# Helper to determine the archive extension based on platform/folder name
get_extension() {
    local name="$1"
    if [[ "$name" == *"windows"* ]]; then
        echo "zip"
    else
        echo "tar.gz"
    fi
}

# Check for required tools
check_tool() {
    if ! command -v "$1" &> /dev/null; then
        error "$1 is not installed."
        return 1
    fi
    return 0
}

# Helper to install npm package. Output is captured because --quiet still
# prints npm's "added N packages" summary; a failure prints the full output.
install_node_package() {
    local folder="$1"
    local dest_dir="$2"
    shift 2 # The rest are packages

    mkdir -p "$dest_dir"
    local output
    if ! output=$(npm install "$@" --prefix "$dest_dir" --no-save --no-package-lock --omit=dev --no-audit --no-fund --no-progress 2>&1); then
        error "Failed to install $@ for ${folder}"
        echo "$output" >&2
        return 1
    fi
    return 0
}

# Helper to create a wrapper script for Node.js-based LSPs
create_node_wrapper() {
    local install_dir="$1"
    local bin_name="$2"
    local js_path="$3"
    local relative_node_path="$4"
    local platform_folder="$5"

    if [[ "$platform_folder" == "windows"* ]]; then
        local win_node_path="${relative_node_path//\//\\}"
        local win_js_path="${js_path//\//\\}"
        
        cat > "${install_dir}/${bin_name}.bat" <<EOF
@echo off
set SCRIPT_DIR=%~dp0
"%SCRIPT_DIR%${win_node_path}.exe" "%SCRIPT_DIR%${win_js_path}" %*
EOF
    else
        cat > "${install_dir}/${bin_name}" <<EOF
#!/bin/bash
SCRIPT_DIR="\$( cd "\$( dirname "\${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
"\$SCRIPT_DIR/${relative_node_path}" "\$SCRIPT_DIR/${js_path}" "\$@"
EOF
        chmod +x "${install_dir}/${bin_name}"
    fi
}

# Helper to download an asset
download_asset() {
    local url="$1"
    local dest_dir="$2"
    local archive_filename="$3"

    mkdir -p "$dest_dir"
    local archive_path="${dest_dir}/${archive_filename}"

    local output
    if ! output=$(wget "$url" -O "$archive_path" 2>&1); then
        error "Failed to download $url"
        echo "$output" >&2
        rm -f "$archive_path"
        return 1
    fi
    return 0
}

# Helper to archive a directory. Written outside $dir, then moved in: GNU tar
# warns "file changed as we read it" when its archive lands in the tree it reads.
# mktemp -u, because zip rejects an existing empty file as an invalid archive.
archive_asset() {
    local dir="$1"
    local archive_name="$2"
    local platform_folder="$3"

    local ext
    ext=$(get_extension "$platform_folder")

    local tmp_archive
    tmp_archive="$(mktemp -u)" || return 1

    (
        cd "$dir" || exit 1
        if [[ "$ext" == "zip" ]]; then
            zip -q -r "$tmp_archive" . -x "*.version"
        else
            # COPYFILE_DISABLE stops macOS bsdtar from emitting AppleDouble ("._*")
            # companion entries for files carrying extended attributes. bsdtar hides
            # them when listing, but Go's archive/tar reader (codeclysm/extract, used
            # at runtime) materialises them as real files. Ignored by GNU tar.
            COPYFILE_DISABLE=1 tar -czf "$tmp_archive" --exclude="*.version" .
        fi
    ) && mv "$tmp_archive" "${dir}/${archive_name}.${ext}" && return 0

    rm -f "$tmp_archive"
    error "Failed to archive ${dir} to ${archive_name}.${ext}"
    return 1
}

# Helper to remove original files after archiving
cleanup_asset() {
    local dir="$1"
    local archive_name="$2"
    local platform_folder="$3"

    local ext
    ext=$(get_extension "$platform_folder")

    (
        cd "$dir" || exit 1
        # Remove everything except the archive and version files.
        # -mindepth 1 avoids removing the directory itself; 
        # -depth processes children before parents to avoid races with rm -rf.
        find . -depth -mindepth 1 ! -name "${archive_name}.${ext}" ! -name "*.version" -exec rm -rf {} +
    )
}
