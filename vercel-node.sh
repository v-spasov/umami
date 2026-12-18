#!/usr/bin/env bash
set -euo pipefail

# Vercel's build image can lag behind its Functions runtime (CVE-2026-143945).
patched() {
  node -e 'const [major, minor, patch] = process.versions.node.split(".").map(Number);
    process.exit(major === 26 && (minor > 15 || (minor === 15 && patch >= 1)) ? 0 : 1)'
}

if ! patched; then
  case "$(uname -m)" in
    x86_64) arch=x64; sha=1866b4e5a0116e006cdffd40c32980429760613406df18fa5e8900efd0a662cd ;;
    aarch64) arch=arm64; sha=445cbe20f8dd106dabd470c81bcb0f7758684dac81dc2b68dffcb8af6de927b5 ;;
    *) echo 'Unsupported build architecture' >&2; exit 1 ;;
  esac
  dir=$(mktemp -d)
  curl -fsSL --retry 3 "https://nodejs.org/dist/v26.15.1/node-v26.15.1-linux-$arch.tar.gz" -o "$dir/node.tgz"
  echo "$sha  $dir/node.tgz" | sha256sum -c -
  tar -xzf "$dir/node.tgz" -C "$dir" --strip-components=1
  export PATH="$dir/bin:$PATH"
  patched
fi
echo "Vercel command runtime $(node --version)"
exec "$@"
