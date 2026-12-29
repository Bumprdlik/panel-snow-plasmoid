#!/usr/bin/env bash
# Compiles the shaders; needs qsb from qt6-shadertools.
# The file format of Qt 6.4, so that older versions than the one here can read it too
cd "$(dirname "$0")" || exit 1
for name in snow rain hail fog clouds stars sun ground; do
    /usr/lib/qt6/bin/qsb --qsbversion 64 --glsl "100 es,120,150" --hlsl 50 --msl 12 -o "package/contents/shaders/$name.frag.qsb" "shaders/$name.frag" || exit 1
done
