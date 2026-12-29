// SPDX-License-Identifier: GPL-2.0-or-later
.pragma library

// QML's JavaScript has no object spread
function only(parts) {
    return Object.assign({ snow: 0, rain: 0, hail: 0, fog: 0, clouds: 0, ice: 0, clear: 0, lightning: false }, parts);
}

// Plasma's weather widget shows the current conditions as a themed icon, for example
// "weather-snow-scattered-night". Returns how much of everything that means (0 = none, 1 = normal);
// for clouds it is the part of the sky they take, clear is how well the sun or the stars can be seen.
function fromIcon(icon) {
    if (icon.startsWith("code-")) {
        return fromCode(parseInt(icon.slice(5)));
    }
    const has = word => icon.includes(word);
    const strength = has("scattered") ? 0.5 : 1;
    const lightning = has("storm");
    if (has("snow-rain")) {
        return only({ snow: 0.6, rain: 0.6, lightning });
    }
    if (has("snow")) {
        return only({ snow: strength, lightning });
    }
    if (has("hail")) {
        return only({ hail: 1.5 * strength, rain: 0.4, lightning });
    }
    if (lightning) {
        return only({ rain: 1.6, lightning });
    }
    if (has("freezing")) {
        return only({ rain: 0.5, ice: 1 });
    }
    if (has("showers") || has("rain")) {
        return only({ rain: strength });
    }
    if (has("fog") || has("mist")) {
        return only({ fog: has("mist") ? 0.6 : 1 });
    }
    if (has("overcast") || has("many-clouds")) {
        return only({ clouds: 0.7 });
    }
    if (has("clouds")) {
        return has("few-clouds") ? only({ clouds: 0.2, clear: 0.8 }) : only({ clouds: 0.4, clear: 0.5 });
    }
    if (has("clear")) {
        return only({ clear: 1 });
    }
    return only({});
}

// Whether it says that it is night; main.qml adds that to a code too
function isNight(conditions) {
    return conditions.includes("night");
}

// The same for a WMO 4677 code (0 to 99), which other weather widgets use. It also says how heavy
// the rain or snow is.
function fromCode(code) {
    const heaviness = tens => [0.5, 0.5, 1, 1, 1.6, 1.6][code - tens];
    if (!(code >= 0 && code <= 99)) {
        return only({});
    }
    if (code <= 3) {
        return only({ clouds: [0, 0.2, 0.4, 0.7][code], clear: [1, 0.8, 0.5, 0][code] });
    }
    // Smoke, haze, dust and mist
    if (code <= 12) {
        return only({ fog: 0.6 });
    }
    // Lightning without rain, a funnel cloud
    if (code === 13 || code === 17 || code === 19) {
        return only({ clouds: 0.7, lightning: true });
    }
    // Rain in the distance, squalls, or something that is over already
    if (code <= 29) {
        return code === 28 ? only({ fog: 0.6 }) : only({ clouds: code === 18 ? 0.4 : 0.7 });
    }
    if (code <= 35) {
        return only({ fog: 0.6 });
    }
    // Snow blown by the wind
    if (code <= 39) {
        return only({ snow: 0.6 });
    }
    if (code <= 49) {
        return only({ fog: code <= 41 ? 0.6 : 1 });
    }
    // Rain or drizzle that freezes on the ground
    if (code === 56 || code === 57 || code === 66 || code === 67) {
        return only({ rain: code === 56 ? 0.3 : code === 67 ? 1 : 0.5, ice: 1 });
    }
    // Drizzle
    if (code <= 59) {
        return only({ rain: code <= 51 ? 0.3 : 0.5 });
    }
    if (code <= 67) {
        return only({ rain: heaviness(60) });
    }
    if (code <= 69 || code === 83 || code === 84) {
        return only({ snow: 0.6, rain: 0.6 });
    }
    if (code <= 75) {
        return only({ snow: heaviness(70) });
    }
    // Ice crystals and snow grains, then ice pellets
    if (code <= 79) {
        return code === 79 ? only({ hail: 0.8 }) : only({ snow: 0.4 });
    }
    if (code <= 82) {
        return only({ rain: [0.5, 1, 1.6][code - 80] });
    }
    if (code <= 86) {
        return only({ snow: code === 85 ? 0.5 : 1.6 });
    }
    if (code <= 90) {
        return only({ hail: 1.5, rain: 0.4 });
    }
    // Thunderstorms, some with hail
    return code === 96 || code === 99 ? only({ hail: 1.5, rain: 0.4, lightning: true })
        : only({ rain: 1.6, lightning: true });
}

// The choices in the settings; "by the weather" (2) is not here
function fromMode(mode) {
    switch (mode) {
    case 1:
        return only({ rain: 1 });
    case 3:
        return only({ hail: 1.5, rain: 0.4 });
    case 4:
        return only({ rain: 1.6, lightning: true });
    case 5:
        return only({ fog: 1 });
    case 6:
        return only({ clouds: 0.4 });
    case 7:
        return only({ ice: 1 });
    case 8:
    case 9:
        return only({ clear: 1 });
    default:
        return only({ snow: 1 });
    }
}

// °C from a number of KUnitConversion's units; NaN when it is not known
function celsius(value, unit) {
    const number = parseFloat(value);
    return unit === 6001 ? number : unit === 6002 ? (number - 32) / 1.8 : unit === 6000 ? number - 273.15 : NaN;
}

// Sideways wind in km/h, positive to the right. A map has east on the right, so a west wind blows
// to the right; one straight from the north or south is drawn to the right too.
// The unit is a number from KUnitConversion, the direction a compass point ("WSW") or degrees.
function wind(speed, unit, direction) {
    const toKmh = { 9000: 3.6, 9001: 1, 9002: 1.609, 9003: 1.097, 9005: 1.852 };
    let kmh = parseFloat(speed);
    if (!(kmh > 0)) {
        return 0;
    }
    // Beaufort
    kmh = unit === 9008 ? 3.01 * Math.pow(kmh, 1.5) : kmh * (toKmh[unit] ?? 1);
    const degrees = parseFloat(direction);
    const fromEast = isNaN(degrees)
        ? /^[NS]*E/i.test(String(direction ?? "").replace(/north|south/gi, "N"))
        : Math.sin(degrees * Math.PI / 180) > 0.01;
    return Math.round(fromEast ? -kmh : kmh);
}
