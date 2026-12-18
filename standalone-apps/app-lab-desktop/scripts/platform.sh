#!/bin/bash

# Sourced by the resource download scripts. Defines functions only: sourcing
# this file must not create files or set variables.

# Prints this machine's platform folder name (e.g. "linux_amd64"), or
# "unknown_<os>[_<arch>]" when the platform is not supported.
get_current_platform_folder() {
    local os=$(uname -s | tr '[:upper:]' '[:lower:]')
    local arch=$(uname -m)

    case "$os" in
        linux)
            case "$arch" in
                x86_64) echo "linux_amd64" ;;
                aarch64|arm64) echo "linux_arm64" ;;
                *) echo "unknown_linux_$arch" ;;
            esac
            ;;
        darwin)
            case "$arch" in
                x86_64) echo "darwin_amd64" ;;
                arm64) echo "darwin_arm64" ;;
                *) echo "unknown_darwin_$arch" ;;
            esac
            ;;
        msys*|mingw*|cygwin*)
            case "$arch" in
                x86_64) echo "windows_amd64" ;;
                aarch64|arm64) echo "windows_arm64" ;;
                *) echo "unknown_windows_$arch" ;;
            esac
            ;;
        *)
            echo "unknown_$os"
            ;;
    esac
}

# Prints the platform folder a download script should fetch, or "" for all
# platforms. An explicit $1 wins. Otherwise a local run gets only this
# machine's platform, and CI gets all of them, because the release workflow
# builds every platform from one download. Fails on an unsupported machine:
# no platform folder matches it, so the caller must name one.
resolve_target_arch() {
    local requested="${1:-}"
    if [ -n "$requested" ]; then
        echo "$requested"
        return
    fi
    if [ "$GITHUB_ACTIONS" == "true" ] || [ "$CI" == "true" ]; then
        echo ""
        return
    fi
    local current
    current="$(get_current_platform_folder)"
    if [[ "$current" == unknown_* ]]; then
        echo "Unsupported platform '${current#unknown_}'. Set TARGET_ARCH (e.g. linux_amd64) to choose the resources to download." >&2
        return 1
    fi
    echo "$current"
}
