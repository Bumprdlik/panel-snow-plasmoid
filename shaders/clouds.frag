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

// Distance to a union of two shapes with the crease between them filled in
float blend(float a, float b)
{
    float h = max(7.0 - abs(a - b), 0.0) / 7.0;
    return min(a, b) - h * h * 1.75;
}

// How dense a cloud is at a point, relative to the middle of its base: a flat base with four puffs
// on it, of random widths and heights. It is at most 45 to each side, 35 up and 10 down.
float cloud(vec2 f, vec2 cell, float index)
{
    vec3 s = random(cell + 100.0, index);
    float halfWidth = 18.0 + 16.0 * s.x;
    vec2 base = vec2(max(abs(f.x) - halfWidth, 0.0), f.y - 2.0);
    float d = length(base) - 6.0;
    float top = 1.6 * s.y - 0.8; // where along the base the cloud is the highest
    for (int i = 0; i < 4; ++i) {
        vec3 r = random(cell + 200.0 + 50.0 * float(i), index);
        float along = (float(i) + r.x) / 2.0 - 1.0;
        float radius = (8.0 + 9.0 * r.y) * (1.0 - 0.3 * abs(along - top)) * (0.7 + 0.3 * s.x);
        d = blend(d, length(f - vec2(along * halfWidth, 6.0 - radius * (1.0 + 0.35 * r.z))) - radius);
    }
    // Soft edge, and thinner towards the bottom
    return smoothstep(3.0, -7.0, d) * (1.0 - 0.45 * smoothstep(-22.0, 9.0, f.y));
}

// One cloud at most for each cell of a grid. It can be anywhere in the cell and reach over its edges,
// so the cells around are searched too. Every row starts elsewhere and has one of two speeds, so the
// grid does not show. The speeds are multiples of 1/128 cell per second and a row repeats after
// 16 cells, so nothing jumps when the time starts again after 2048 s.
float layer(vec2 pos, float index, float scale)
{
    const vec2 cellSize = vec2(150.0, 66.0);
    // A thin horizontal panel gets smaller clouds, in one row in its middle
    float rows = size.y / (cellSize.y * scale * flakeScale);
    bool thin = rows < 1.5;
    scale *= min(1.0, size.y / cellSize.y);
    vec2 p = pos / (cellSize * scale * flakeScale);
    p.y = thin ? pos.y / size.y : p.y + 0.37 * index;
    vec2 jitter = vec2(1.0, thin ? 0.25 : 1.0);
    float result = 0.0;
    for (float y = -1.0; y <= 1.0; ++y) {
        float row = floor(p.y) + y;
        if (thin && y != 0.0) {
            continue;
        }
        vec3 rowRandom = random(vec2(row, 7.0), index);
        float x = p.x + 16.0 * rowRandom.x - time * (rowRandom.y < 0.5 ? 2.0 : 3.0) / 128.0;
        for (float i = -1.0; i <= 1.0; ++i) {
            float column = floor(x) + i;
            vec2 cell = vec2(mod(column, 16.0), row);
            vec3 r = random(cell, index);
            if (r.x > amount) {
                continue;
            }
            vec3 look = random(cell + 300.0, index);
            vec2 middle = vec2(column, row) + 0.5 + jitter * (r.yz - 0.5);
            vec2 f = (vec2(x, p.y) - middle) * cellSize;
            f.y -= 10.0;
            float grown = thin ? 0.8 + 0.3 * look.x : 0.6 + 0.7 * look.x;
            result = max(result, (0.65 + 0.35 * look.y) * cloud(f / grown, cell, index));
        }
    }
    return result;
}

void main()
{
    vec2 pos = qt_TexCoord0 * size;
    if (slant < 0.0) {
        pos.x = size.x - pos.x;
    }
    // The far ones are smaller, fainter and slower. In a vertical panel the near ones may be wider
    // than the panel.
    float far = 0.22 * layer(pos, 1.0, 1.1);
    float near = 0.45 * layer(pos, 2.0, 1.8);
    float both = near + far * (1.0 - near);
    fragColor = vec4(flakeColor.rgb, 1.0) * flakeColor.a * both * qt_Opacity;
}
