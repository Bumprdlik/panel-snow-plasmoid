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

// Like in snow.frag, but the cells are narrow and tall, and each column is shifted by a random
// length so that the drops do not form rows.
float layer(vec2 pos, float index, vec2 cellSize, float rate, float dropLength, float halfWidth)
{
    cellSize *= flakeScale;
    vec2 p = pos / cellSize;
    p.y += 64.0 * random(vec2(floor(p.x), 7.0), index).x - time * rate;
    vec2 cell = floor(p);
    vec3 r = random(vec2(cell.x, mod(cell.y, 512.0)), index);
    if (r.x > amount) {
        return 0.0;
    }
    vec2 f = fract(p) * cellSize;
    float x = abs(f.x - cellSize.x * (0.3 + 0.4 * r.y));
    float drop = dropLength * flakeScale * (0.7 + 0.3 * r.z);
    float along = (f.y - 0.1 * cellSize.y) / drop; // 0 = upper end, 1 = lower end
    if (along < 0.0 || along > 1.0) {
        return 0.0;
    }
    float width = halfWidth * flakeScale;
    return along * (1.0 - smoothstep(width - 0.4, width + 0.6, x));
}

void main()
{
    vec2 pos = qt_TexCoord0 * size;
    pos.x -= slant * pos.y;
    float drops = 0.4 * layer(pos, 1.0, vec2(7.0, 44.0), 7.0, 14.0, 0.3);
    drops = max(drops, 0.6 * layer(pos, 2.0, vec2(11.0, 58.0), 7.0, 20.0, 0.5));
    drops = max(drops, 0.85 * layer(pos, 3.0, vec2(17.0, 74.0), 7.0, 27.0, 0.7));
    fragColor = vec4(flakeColor.rgb, 1.0) * flakeColor.a * drops * qt_Opacity;
}
