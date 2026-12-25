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

float random(vec2 cell)
{
    vec3 p = fract(cell.xyx * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
}

// Smooth noise that repeats after 256 cells
float noise(vec2 p)
{
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec4 x = mod(vec4(cell.x, cell.x + 1.0, cell.y, cell.y + 1.0), 256.0);
    return mix(mix(random(x.xz), random(x.yz), f.x), mix(random(x.xw), random(x.yw), f.x), f.y);
}

// Three sizes of patches, each drifting at its own speed, so the shapes slowly change. The speeds
// are multiples of 1/8 cell per second, so nothing jumps when the time starts again after 2048 s.
void main()
{
    vec2 pos = qt_TexCoord0 * size;
    if (slant < 0.0) {
        pos.x = size.x - pos.x;
    }
    vec2 p = pos / (vec2(150.0, 80.0) * flakeScale);
    float n = 0.55 * noise(p - vec2(time / 8.0, 0.0));
    // The finer ones are tilted, otherwise the grid of the noise would show
    vec2 q = vec2(1.7 * p.x + 1.1 * p.y, 1.9 * p.y - 1.0 * p.x);
    n += 0.30 * noise(q + vec2(-time * 3.0 / 8.0, 40.0));
    q = vec2(2.9 * p.x - 2.7 * p.y, 3.3 * p.y + 2.4 * p.x);
    n += 0.15 * noise(q + vec2(-time * 5.0 / 8.0, 90.0));
    float fog = amount * (0.06 + 0.34 * smoothstep(0.2, 0.85, n));
    fragColor = vec4(flakeColor.rgb, 1.0) * flakeColor.a * fog * qt_Opacity;
}
