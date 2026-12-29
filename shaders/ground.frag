#version 440
// SPDX-License-Identifier: GPL-2.0-or-later
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float level;      // the usual height of the snow in pixels
    float flakeScale;
    float drift;      // -1 to 1, the side where the wind piles it up
    float corner;     // the radius of the panel's corners
    vec2 size;
};

float random(float x)
{
    return fract(sin(x * 12.9898 + 4.1) * 43758.547);
}

float random2(vec2 p)
{
    vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

float wave(float x)
{
    float i = floor(x), f = fract(x);
    return mix(random(i), random(i + 1.0), f * f * (3.0 - 2.0 * f));
}

// The surface: long drifts and small bumps
float surface(float x)
{
    float s = x / flakeScale;
    float bumps = 0.62 * wave(s / 41.0) + 0.28 * wave(s / 15.0 + 9.0) + 0.1 * wave(s / 5.0 + 31.0);
    float side = drift * (x / size.x - 0.5);
    // What is left at last is only here and there
    return level * (0.62 + 0.76 * bumps + 0.7 * side) - 1.6 * (1.0 - bumps) * smoothstep(5.0, 0.5, level);
}

void main()
{
    vec2 pos = qt_TexCoord0 * size;
    float up = size.y - pos.y;
    float top = surface(pos.x);
    float slope = (surface(pos.x + 1.5) - surface(pos.x - 1.5)) / 3.0;
    float deep = (top - up) / sqrt(1.0 + slope * slope);
    float alpha = smoothstep(-0.5, 0.7, deep);
    // Bright at the surface and bluish below, darker where it turns away from the light on the left
    vec3 color = mix(vec3(0.97, 0.985, 1.0), vec3(0.66, 0.76, 0.9), smoothstep(0.0, 1.0, deep / max(top, 6.0)));
    color *= 1.0 - 0.13 * clamp(-slope * 2.0, -0.4, 1.0) * smoothstep(8.0, 0.0, deep);
    // Some crystals shine
    color += 0.14 * step(0.985, random2(floor(pos) + 3.0)) * smoothstep(0.0, 1.5, deep);
    // The round corners of the panel
    vec2 c = vec2(min(pos.x, size.x - pos.x), up);
    if (c.x < corner && c.y < corner) {
        alpha *= 1.0 - smoothstep(corner - 0.7, corner + 0.3, length(corner - c));
    }
    fragColor = vec4(min(color, vec3(1.0)), 1.0) * alpha * 0.96 * qt_Opacity;
}
