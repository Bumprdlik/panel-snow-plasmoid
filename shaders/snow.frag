#version 440
// SPDX-License-Identifier: GPL-2.0-or-later
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float amount;
    float time;
    float flakeScale;
    float slant;
    vec2 size;
    vec4 flakeColor;
};

vec3 random(vec2 cell, float layer)
{
    vec3 p = fract(vec3(cell.xyx + layer * 37.0) * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yzz) * p.zyx);
}

// One layer: a grid moving down with at most one flake in each cell. The rate (cells per second)
// times 2048 is a multiple of 512, so nothing jumps when the time starts again.
float layer(vec2 pos, float index, float cellSize, float rate, float radius)
{
    cellSize *= flakeScale;
    vec2 p = pos / cellSize;
    p.y -= time * rate;
    vec2 cell = floor(p);
    vec3 r = random(vec2(cell.x, mod(cell.y, 512.0)), index);
    if (r.x > amount) {
        return 0.0;
    }
    float swayTurns = floor(200.0 + 400.0 * r.z);
    float sway = 0.14 * sin(6.2831853 * (time * swayTurns / 2048.0 + r.y));
    vec2 center = vec2(0.3 + 0.4 * r.y + sway, 0.25 + 0.5 * r.z);
    vec2 d = (fract(p) - center) * cellSize;
    d.x += slant * d.y; // keeps the slanted flakes round
    float size = radius * flakeScale * (0.7 + 0.6 * fract(r.y * 7.0));
    return 1.0 - smoothstep(size - 0.8, size + 0.8, length(d));
}

void main()
{
    vec2 pos = qt_TexCoord0 * size;
    pos.x -= slant * pos.y;
    float flakes = 0.45 * layer(pos, 1.0, 16.0, 1.0, 1.0);
    flakes = max(flakes, 0.7 * layer(pos + 5.0, 2.0, 22.0, 1.25, 1.5));
    flakes = max(flakes, 0.95 * layer(pos + 11.0, 3.0, 32.0, 1.5, 2.2));
    fragColor = vec4(flakeColor.rgb, 1.0) * flakeColor.a * flakes * qt_Opacity;
}
