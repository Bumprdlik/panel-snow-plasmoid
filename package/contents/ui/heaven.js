// SPDX-License-Identifier: GPL-2.0-or-later
.pragma library

// Where the sun and the moon are, by the short formulas of the Astronomical Almanac. They are right to
// about 0.01 degree for the sun and 0.3 degree for the moon.

const rad = Math.PI / 180;
const sin = degrees => Math.sin(degrees * rad);
const cos = degrees => Math.cos(degrees * rad);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Days since noon of 1 January 2000
function days(time) {
    return time / 86400000 - 10957.5;
}

// Ecliptic longitude and latitude in degrees
function sunAt(n) {
    const anomaly = 357.528 + 0.9856003 * n;
    return [280.460 + 0.9856474 * n + 1.915 * sin(anomaly) + 0.020 * sin(2 * anomaly), 0];
}

function moonAt(n) {
    const t = n / 36525;
    return [
        218.32 + 481267.881 * t + 6.29 * sin(135.0 + 477198.87 * t) - 1.27 * sin(259.3 - 413335.36 * t)
            + 0.66 * sin(235.7 + 890534.22 * t) + 0.21 * sin(269.9 + 954397.74 * t)
            - 0.19 * sin(357.5 + 35999.05 * t) - 0.11 * sin(186.5 + 966404.03 * t),
        5.13 * sin(93.3 + 483202.02 * t) + 0.28 * sin(228.2 + 960400.89 * t)
            - 0.28 * sin(318.3 + 6003.15 * t) - 0.17 * sin(217.6 - 407332.21 * t)
    ];
}

// The direction as [east, north, up]
function direction(n, ecliptic, latitude, longitude) {
    const [l, b] = ecliptic;
    const tilt = 23.439 - 0.0000004 * n;
    const x = cos(b) * cos(l);
    const y = cos(tilt) * cos(b) * sin(l) - sin(tilt) * sin(b);
    const z = sin(tilt) * cos(b) * sin(l) + cos(tilt) * sin(b);
    // Turned with the Earth: a to the south point of the equator, w to the west
    const turn = 280.46062 + 360.98564737 * n + longitude;
    const a = x * cos(turn) + y * sin(turn);
    const w = x * sin(turn) - y * cos(turn);
    return [-w, z * cos(latitude) - a * sin(latitude), z * sin(latitude) + a * cos(latitude)];
}

function altitude(v) {
    return Math.asin(Math.max(-1, Math.min(1, v[2]))) / rad;
}

// 0 = north, 90 = east
function azimuth(v) {
    return (Math.atan2(v[0], v[1]) / rad + 360) % 360;
}

// Which way something lies when you look at the body at v, on the screen: x to the right, y down
function towards(v, other) {
    const az = azimuth(v), alt = altitude(v);
    const x = dot(other, [cos(az), -sin(az), 0]);
    const y = -dot(other, [-sin(alt) * sin(az), -sin(alt) * cos(az), cos(alt)]);
    const length = Math.hypot(x, y) || 1;
    return [x / length, y / length];
}

// The angle from the sun to the moon in degrees: 0 = new moon, 90 = first quarter, 180 = full moon
function elongation(n) {
    return ((moonAt(n)[0] - sunAt(n)[0]) % 360 + 360) % 360;
}

// Everything the widget draws. The place may be null, then nothing is known about the horizon.
function look(time, place) {
    const n = days(time);
    const phase = elongation(n);
    // The dark side of the moon is seen by the angle in the sky, latitude included
    const lit = -cos(phase) * cos(moonAt(n)[1]);
    if (!place) {
        return { known: false, lit, light: phase < 180 ? [0.94, 0.34] : [-0.94, 0.34], north: [0, -1] };
    }
    const sun = direction(n, sunAt(n), place.latitude, place.longitude);
    const moon = direction(n, moonAt(n), place.latitude, place.longitude);
    const high = altitude(moon);
    return {
        known: true, lit,
        light: towards(moon, sun),
        north: towards(moon, [0, cos(place.latitude), sin(place.latitude)]),
        sunAltitude: altitude(sun), sunAzimuth: azimuth(sun),
        // The moon is so near that it stands up to a degree lower than from the middle of the Earth
        moonAltitude: high - 0.95 * cos(high), moonAzimuth: azimuth(moon)
    };
}

// A place on the panel from 0 to 1, as you see the sky when you look to the south, or to the north
// in the southern hemisphere. The square root leaves more room for what is low, like the sun in winter.
function onPanel(azimuth, altitude, latitude) {
    const middle = latitude >= 0 ? 180 : 0;
    const aside = ((azimuth - middle + 540) % 360) - 180;
    return {
        x: 0.5 + 0.44 * Math.max(-1, Math.min(1, aside / 125)),
        y: 1 - Math.sqrt(Math.max(0, Math.min(1, altitude / 75)))
    };
}
