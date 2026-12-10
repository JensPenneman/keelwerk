#!/usr/bin/env bash
# Prints the section of a version from the CHANGELOG.md of a commit, heading included, without
# trailing blank lines. The changelog is written to a file first: awk leaves at the next heading,
# and a pipe from `git show` that its reader closes early ends the writer with SIGPIPE (exit 141
# under pipefail) once the changelog is larger than the pipe buffer.
#
# Usage: scripts/changelog-section.sh <commit> <version>
set -euo pipefail

commit=${1:?usage: changelog-section.sh <commit> <version>}
version=${2:?usage: changelog-section.sh <commit> <version>}

changelog=$(mktemp "${TMPDIR:-/tmp}/keelwerk-changelog.XXXXXX")
trap 'rm -f "$changelog"' EXIT
git show "$commit:CHANGELOG.md" >"$changelog"
awk -v version="$version" '
  /^## / {
    if (found) exit
    if (index($0, "## [" version "]") == 1 || index($0, "## " version " ") == 1) found = 1
  }
  !found { next }
  /^[[:space:]]*$/ { blanks++; next }
  { for (; blanks > 0; blanks--) print ""; print }
' "$changelog"
