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

// Balls like in snow.frag, but fast and without swaying; each column is shifted like in rain.frag
float layer(vec2 pos, float index, float cellSize, float rate, float radius)
{
    cellSize *= flakeScale;
    vec2 p = pos / cellSize;
    p.y += 64.0 * random(vec2(floor(p.x), 7.0), index).x - time * rate;
    vec2 cell = floor(p);
    vec3 r = random(vec2(cell.x, mod(cell.y, 512.0)), index);
    if (r.x > amount) {
        return 0.0;
    }
    vec2 d = (fract(p) - vec2(0.25 + 0.5 * r.y, 0.25 + 0.5 * r.z)) * cellSize;
    d.x += slant * d.y;
    float size = radius * flakeScale * (0.8 + 0.4 * fract(r.y * 7.0));
    float ball = 1.0 - smoothstep(size - 0.7, size + 0.7, length(d));
    // A darker lower right side makes it look like a ball
    return ball * (1.0 - 0.35 * smoothstep(-0.2, 1.0, (d.x + d.y) / (1.4 * size)));
}

void main()
{
    vec2 pos = qt_TexCoord0 * size;
    pos.x -= slant * pos.y;
    float balls = 0.55 * layer(pos, 1.0, 24.0, 14.0, 1.2);
    balls = max(balls, 0.8 * layer(pos, 2.0, 34.0, 13.0, 1.9));
    balls = max(balls, layer(pos, 3.0, 48.0, 12.0, 2.7));
    fragColor = vec4(flakeColor.rgb, 1.0) * flakeColor.a * balls * qt_Opacity;
}
