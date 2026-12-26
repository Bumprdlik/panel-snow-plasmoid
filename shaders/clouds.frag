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

// One cloud at most in each cell of a grid; every row is shifted by a random length. A cloud is
// three puffs on a flat base and has to fit into its cell, otherwise it would be cut off.
// The rate is a multiple of 1/64 cell per second and the row repeats after 32 cells, so nothing
// jumps when the time starts again after 2048 s.
float layer(vec2 pos, float index, float scale, float rate)
{
    const vec2 cellSize = vec2(150.0, 66.0);
    vec2 p = pos / (cellSize * scale * flakeScale);
    // A thin horizontal panel gets smaller clouds, in one row in its middle
    scale *= min(1.0, size.y / cellSize.y);
    p.y += 0.5 - 0.5 * size.y / (cellSize.y * scale * flakeScale);
    p.x += 64.0 * random(vec2(floor(p.y), 7.0), index).x - time * rate;
    vec2 cell = vec2(mod(floor(p.x), 32.0), floor(p.y));
    vec3 r = random(cell, index);
    if (r.x > amount) {
        return 0.0;
    }
    vec3 s = random(cell + 100.0, index);
    vec2 f = (fract(p) - 0.5) * cellSize - vec2(30.0 * (r.y - 0.5), 8.0 + 14.0 * (r.z - 0.5));
    if (s.z > 0.5) {
        f.x = -f.x;
    }
    float middle = 13.0 + 5.0 * s.x;
    float side = 9.0 + 4.0 * s.y;
    float d = length(f - vec2(-4.0 + 6.0 * s.y, 6.0 - middle)) - middle;
    d = blend(d, length(f - vec2(18.0 + 5.0 * s.x, 7.0 - side)) - side);
    d = blend(d, length(f - vec2(-22.0 - 4.0 * s.y, 0.0)) - 7.0);
    // The base: a flat capsule under the puffs
    vec2 base = vec2(max(abs(f.x) - 30.0 - 5.0 * s.x, 0.0), f.y - 2.0);
    d = blend(d, length(base) - 6.0);
    // Soft edge, and thinner towards the bottom
    return smoothstep(3.0, -7.0, d) * (1.0 - 0.45 * smoothstep(-22.0, 9.0, f.y));
}

void main()
{
    vec2 pos = qt_TexCoord0 * size;
    if (slant < 0.0) {
        pos.x = size.x - pos.x;
    }
    // The far ones are smaller, fainter and slower. In a vertical panel the near ones may be wider
    // than the panel.
    float far = 0.22 * layer(pos, 1.0, 1.1, 1.0 / 64.0);
    float near = 0.42 * layer(pos, 2.0, 1.8, 1.0 / 64.0);
    float cloud = near + far * (1.0 - near);
    fragColor = vec4(flakeColor.rgb, 1.0) * flakeColor.a * cloud * qt_Opacity;
}
