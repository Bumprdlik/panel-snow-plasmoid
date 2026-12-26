// SPDX-License-Identifier: GPL-2.0-or-later
.pragma library

// QML's JavaScript has no object spread
function only(parts) {
    return Object.assign({ snow: 0, rain: 0, hail: 0, fog: 0, clouds: 0, lightning: false }, parts);
}

// Plasma's weather widget shows the current conditions as a themed icon, for example
// "weather-snow-scattered-night". Returns how much of everything that means (0 = none, 1 = normal);
// for clouds it is the part of the sky they take.
function fromIcon(icon) {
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
    if (has("showers") || has("rain")) {
        return only({ rain: strength });
    }
    if (has("fog") || has("mist")) {
        return only({ fog: has("mist") ? 0.6 : 1 });
    }
    if (has("overcast") || has("many-clouds")) {
        return only({ clouds: 0.6 });
    }
    if (has("clouds")) {
        return only({ clouds: has("few-clouds") ? 0.15 : 0.32 });
    }
    return only({});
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
        return only({ clouds: 0.32 });
    default:
        return only({ snow: 1 });
    }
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
