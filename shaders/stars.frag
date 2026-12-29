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
    float lit;   // -1 = new moon, 0 = a half, 1 = full moon
    vec2 size;
    vec4 moon;   // the middle, the radius and how much it can be seen
    vec4 turn;   // which way the sun and the north are from the moon
};

vec3 random(vec2 cell, float layer)
{
    vec3 p = fract(vec3(cell.xyx + layer * 37.0) * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yzz) * p.zyx);
}

// At most one star in each cell of a grid. They twinkle a whole number of times in 2048 seconds, so
// nothing jumps when the time starts again.
vec3 layer(vec2 pos, float index, float cellSize, float radius, float brightness)
{
    cellSize *= flakeScale;
    vec2 p = pos / cellSize;
    vec2 cell = floor(p);
    vec3 r = random(cell, index);
    if (r.x > amount) {
        return vec3(0.0);
    }
    vec3 s = random(cell + 100.0, index);
    float d = length((fract(p) - 0.2 - 0.6 * r.yz) * cellSize);
    float size = radius * mix(1.0, flakeScale, 0.5) * (0.75 + 0.5 * s.x);
    float twinkle = 0.78 + 0.22 * sin(6.2831853 * (time * floor(500.0 + 1300.0 * s.y) / 2048.0 + s.z));
    float light = 1.0 - smoothstep(size - 0.6, size + 0.6, d);
    // A little glow around the big ones
    light += 0.16 * step(1.2, radius) * exp(-d * d / (size * size * 5.0));
    // From bluish to yellowish
    vec3 tint = mix(vec3(0.78, 0.87, 1.0), vec3(1.0, 0.9, 0.76), smoothstep(0.35, 1.0, s.z));
    return tint * light * twinkle * brightness * (0.55 + 0.45 * s.x);
}

// Soft, so that the neighbours flow together
float spot(vec2 p, vec2 middle, float radius)
{
    vec2 d = (p - middle) / radius;
    return exp(-dot(d, d));
}

void main()
{
    vec2 pos = qt_TexCoord0 * size;
    vec3 sky = layer(pos, 1.0, 13.0, 0.5, 0.5);
    sky = max(sky, layer(pos + 5.0, 2.0, 23.0, 0.8, 0.8));
    sky = max(sky, layer(pos + 11.0, 3.0, 47.0, 1.25, 1.0));
    float alpha = max(sky.r, max(sky.g, sky.b));

    float radius = moon.z;
    vec2 p = (pos - moon.xy) / radius;
    float d = length(p);
    if (moon.w > 0.0 && d < 5.0) {
        float soft = 0.8 / radius;
        float disc = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, d);
        // The edge of the shadow is half of an ellipse, seen with the sun to the right
        vec2 q = vec2(dot(p, turn.xy), dot(p, vec2(-turn.y, turn.x)));
        float edge = -lit * sqrt(max(0.0, 1.0 - q.y * q.y));
        float day = smoothstep(edge - 0.06 - soft, edge + 0.06 + soft, q.x);
        // The dark seas as they are seen with the north up
        vec2 m = vec2(dot(p, vec2(-turn.w, turn.z)), -dot(p, turn.zw));
        float seas = spot(m, vec2(-0.32, -0.42), 0.34)      // Imbrium
            + spot(m, vec2(0.22, -0.42), 0.21)              // Serenitatis
            + spot(m, vec2(0.42, -0.12), 0.25)              // Tranquillitatis
            + 0.9 * spot(m, vec2(0.76, -0.30), 0.13)        // Crisium
            + 0.8 * spot(m, vec2(0.68, 0.10), 0.17)         // Fecunditatis
            + 0.9 * spot(m, vec2(-0.66, -0.06), 0.33)       // Procellarum
            + 0.8 * spot(m, vec2(-0.24, 0.32), 0.24)        // Nubium
            + 0.7 * spot(m, vec2(-0.56, 0.38), 0.14);       // Humorum
        seas = smoothstep(0.15, 1.0, seas);
        vec3 ground = vec3(0.97, 0.95, 0.88) * (1.0 - 0.34 * seas) * (1.0 - 0.12 * d * d);
        // The dark side is faintly lit by the Earth
        float shine = mix(0.13, 0.95, day);
        float full = 0.5 + 0.5 * lit;
        float halo = (1.0 - disc) * full * (0.3 * exp(-2.2 * (d - 1.0)) + 0.1 * exp(-0.9 * (d - 1.0))) * smoothstep(5.0, 3.0, d);
        // No star shines through the moon
        sky = mix(sky, ground * shine, disc * moon.w);
        alpha = mix(alpha, mix(0.5, 0.97, day), disc * moon.w);
        sky += vec3(0.9, 0.93, 1.0) * halo * moon.w * (1.0 - alpha);
        alpha += halo * moon.w * (1.0 - alpha);
    }
    fragColor = vec4(sky, alpha) * qt_Opacity;
}
