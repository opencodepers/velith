#!/bin/sh
# Install the Velith compiler from a release archive into ~/.velith/bin.
# Linux and macOS only. Windows users: see docs/start.html for manual steps.
# Usage: sh scripts/install.sh [version]
# Set VELITH_ARCHIVE to install from a local archive instead of downloading.

set -eu

VERSION="${VELITH_VERSION:-0.44.0}"
if [ "$#" -gt 0 ]; then
  VERSION="$1"
fi

case "$(uname -s)" in
  Linux|Darwin) ;;
  *)
    echo "error: install.sh supports Linux and macOS only." >&2
    echo "Windows manual steps: https://opencodepers.github.io/velith/start.html" >&2
    exit 1
    ;;
esac

if ! command -v node >/dev/null 2>&1; then
  echo "error: Velith needs Node.js 24 or newer. Install it from https://nodejs.org/ and run this again." >&2
  exit 1
fi
NODE_MAJOR=$(node -p 'parseInt(process.versions.node.split(".")[0], 10)')
if [ "$NODE_MAJOR" -lt 24 ]; then
  echo "error: Velith needs Node.js 24 or newer (found $(node --version)). Install a newer Node.js from https://nodejs.org/." >&2
  exit 1
fi

HOME_DIR="${HOME:?HOME is not set}"
BIN_DIR="$HOME_DIR/.velith/bin"
SHARE_DIR="$HOME_DIR/.velith/share/velith-$VERSION"

TMP=$(mktemp -d)
cleanup() {
  rm -rf "$TMP"
}
trap cleanup EXIT INT TERM

ARCHIVE="${VELITH_ARCHIVE:-}"
if [ -z "$ARCHIVE" ]; then
  URL="https://github.com/opencodepers/velith/releases/download/v$VERSION/velith-v$VERSION.tar.gz"
  ARCHIVE="$TMP/velith-v$VERSION.tar.gz"
  echo "Downloading Velith v$VERSION..."
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$URL" -o "$ARCHIVE"
  elif command -v wget >/dev/null 2>&1; then
    wget -qO "$ARCHIVE" "$URL"
  else
    echo "error: need curl or wget to download Velith." >&2
    exit 1
  fi
else
  echo "Using local archive $ARCHIVE..."
fi

mkdir -p "$TMP/extract"
tar -xzf "$ARCHIVE" -C "$TMP/extract"
SRC="$TMP/extract/velith-v$VERSION"
if [ ! -f "$SRC/compiler/src/cli.ts" ]; then
  echo "error: archive does not contain velith-v$VERSION/compiler/src/cli.ts" >&2
  exit 1
fi

mkdir -p "$BIN_DIR" "$(dirname "$SHARE_DIR")"
rm -rf "$SHARE_DIR"
mv "$SRC" "$SHARE_DIR"

cat > "$BIN_DIR/velith" <<EOF
#!/bin/sh
exec node "\$HOME/.velith/share/velith-$VERSION/compiler/src/cli.ts" "\$@"
EOF
chmod 755 "$BIN_DIR/velith"

INSTALLED=$(node "$SHARE_DIR/compiler/src/cli.ts" --version)
printf 'Installed %s to %s\n' "$INSTALLED" "$BIN_DIR/velith"

if [ -z "${CC:-}" ] && ! command -v clang >/dev/null 2>&1 && ! command -v gcc >/dev/null 2>&1 && ! command -v cc >/dev/null 2>&1; then
  printf 'warning: no C compiler found (clang or gcc). Native builds need one; web builds work without it.\n' >&2
fi

printf '\nAdd this line to your shell profile (~/.bashrc or ~/.zshrc):\n'
printf '  export PATH="$HOME/.velith/bin:$PATH"\n'
printf '\nThen run:\n'
printf '  velith --version\n'
