#version 440
// SPDX-License-Identifier: GPL-2.0-or-later
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float amount;
    float time;
    vec2 size;
    vec4 sun;       // the middle, the radius and nothing
    vec4 glowColor;
};

// Rays around the sun that slowly change. They turn a whole number of times in 2048 seconds, so
// nothing jumps when the time starts again.
float rays(float angle)
{
    float t = 6.2831853 * time / 2048.0;
    float a = sin(angle * 5.0 + t * 31.0) + sin(angle * 8.0 - t * 43.0 + 1.3)
        + 0.8 * sin(angle * 13.0 + t * 59.0 + 4.1) + 0.6 * sin(angle * 21.0 - t * 71.0 + 2.2);
    return smoothstep(-1.6, 3.2, a);
}

void main()
{
    vec2 p = qt_TexCoord0 * size - sun.xy;
    float d = length(p) / sun.z;
    float core = exp(-d * d * 1.1);
    float glow = 0.5 * exp(-d * 0.55) + 0.16 * exp(-d * 0.16);
    float beams = 0.36 * rays(atan(p.y, p.x)) * exp(-d * 0.2) * smoothstep(0.3, 2.0, d);
    float light = clamp(core * (0.45 + 0.55 * amount) + (1.0 - core) * (glow + beams) * amount, 0.0, 1.0);
    // A little noise, or the slow change of the glow would show steps
    light += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
    light = max(light, 0.0);
    vec3 color = mix(glowColor.rgb, vec3(1.0, 0.98, 0.9), core * 0.8);
    fragColor = vec4(color, 1.0) * light * qt_Opacity;
}
