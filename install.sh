#!/usr/bin/env bash
# Links the widget from this repo into place, so edits here take effect without reinstalling.
set -euo pipefail
repo=$(cd "$(dirname "$0")" && pwd)
plasmoids="${XDG_DATA_HOME:-$HOME/.local/share}/plasma/plasmoids"
mkdir -p "$plasmoids"
ln -sfn "$repo/package" "$plasmoids/io.github.bumprdlik.panelsnow"
echo "Installed. Right-click a panel → Add or Manage Widgets… → \"Panel Weather Effects\"."
echo "After editing the QML or shaders: systemctl --user restart plasma-plasmashell"
