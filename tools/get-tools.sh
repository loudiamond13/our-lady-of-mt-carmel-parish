#!/usr/bin/env bash
# Installs the named scanners into tools/bin.
# Usage: bash tools/get-tools.sh betterleaks [gitleaks actionlint zizmor]
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
releases='https://github.com'

# name platform version sha256 release-file
table="
betterleaks windows-x64 1.10.1 53d4b37635a999992fb8e1d79f8215279315cbb3b4139314289b69407e79143d betterleaks/betterleaks/releases/download/v1.10.1/betterleaks_1.10.1_windows_x64.zip
betterleaks linux-x64 1.10.1 c174b42d7aa60caf58c0c3e555c0e4bed01fe6b0d99a412bce777b5af4ce913e betterleaks/betterleaks/releases/download/v1.10.1/betterleaks_1.10.1_linux_x64.tar.gz
gitleaks linux-x64 8.30.1 551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz
actionlint linux-x64 1.7.12 8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8 rhysd/actionlint/releases/download/v1.7.12/actionlint_1.7.12_linux_amd64.tar.gz
zizmor linux-x64 1.33.1 3e6a301c7a820a2501915f5a9de8c0486da82bdec7965f068477538a98743d43 zizmorcore/zizmor/releases/download/v1.33.1/zizmor-x86_64-unknown-linux-gnu.tar.gz
"

fail() {
  echo "get-tools: $*" >&2
  exit 1
}

case "$(uname -s)-$(uname -m)" in
  MINGW*-x86_64 | MSYS*-x86_64) platform=windows-x64 ext=.exe ;;
  Linux-x86_64) platform=linux-x64 ext= ;;
  *) fail "unknown platform: $(uname -s) $(uname -m)" ;;
esac

[ "$#" -gt 0 ] || fail 'name at least one tool'

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

for name in "$@"; do
  row="$(awk -v n="$name" -v p="$platform" '$1 == n && $2 == p' <<<"$table")"
  [ -n "$row" ] || fail "no $name build for $platform in this script"
  read -r _ _ version sha path <<<"$row"

  dir="$(mktemp -d "$work/XXXXXX")"
  curl --fail --silent --show-error --location --proto '=https' --max-time 300 \
    --output "$dir/archive" "$releases/$path"

  actual="$(sha256sum "$dir/archive" | cut -d' ' -f1)"
  [ "$actual" = "$sha" ] || fail "wrong SHA-256 for $name $version, nothing installed"

  mkdir "$dir/out"
  case "$path" in
    # The tar of Windows reads zip files. GitHub's Windows machine has no unzip.
    *.zip) "$(cygpath -u "$SYSTEMROOT")/System32/tar.exe" -xf "$(cygpath -w "$dir/archive")" -C "$(cygpath -w "$dir/out")" ;;
    *) tar -xzf "$dir/archive" -C "$dir/out" ;;
  esac

  program="$(find "$dir/out" -type f -name "$name$ext" -print -quit)"
  [ -n "$program" ] || fail "no $name$ext inside the $name download"

  mkdir -p "$here/bin"
  cp "$program" "$here/bin/$name$ext"
  chmod +x "$here/bin/$name$ext"
  echo "installed $name $version in tools/bin"
done
