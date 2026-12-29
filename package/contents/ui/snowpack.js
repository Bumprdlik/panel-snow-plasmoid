// SPDX-License-Identifier: GPL-2.0-or-later
.pragma library

// How much snow lies on the ground, in centimetres, for weather sources that do not say it

const DEEPEST = 60;

// The depth after some hours. Snow and rain are the amounts from weather.js (1 = normal), the
// temperature is in °C or NaN when it is not known.
function after(depth, hours, snow, rain, temperature) {
    const known = !isNaN(temperature);
    if (snow > 0) {
        // Light, normal and heavy snow. Wet snow melts as it falls.
        const falls = snow < 1 ? 0.5 : snow > 1 ? 3 : 1.5;
        const stays = known ? Math.max(0, Math.min(1, (2.5 - temperature) / 2)) : rain > 0 ? 0.3 : 1;
        depth += falls * stays * hours;
    }
    // About 4 cm a day for each degree above zero, more in the rain. Without the temperature it
    // disappears in a day or two.
    const melts = (known ? 0.17 * Math.max(0, temperature) : snow > 0 ? 0 : 0.2) + 0.5 * (snow > 0 ? 0 : rain);
    // In the frost it only settles
    return Math.max(0, Math.min(DEEPEST, depth * Math.exp(-0.004 * hours) - melts * hours));
}

// The snow chosen by hand is quick, so that there is something to see: most of it in a quarter of an hour
function byHand(depth, hours, amount) {
    return Math.min(20, depth + 100 * amount * hours);
}

// How high to draw it, as a part of the highest pile: one centimetre can be seen already and a
// metre still fits
function height(depth) {
    return depth <= 0 ? 0 : 1 - Math.exp(-(depth + 0.4) / 9);
}
