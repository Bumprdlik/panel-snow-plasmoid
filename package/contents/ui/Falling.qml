/*
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import QtQuick

// Only draws; it takes no mouse input, so the panel underneath stays clickable
ShaderEffect {
    id: falling

    // "snow", "rain", "hail", "fog" or "clouds"
    property string kind: "snow"
    property bool paused: false
    // Half as many frames, on battery
    property bool slow: false

    property real amount: 0.4
    property real flakeScale: 1
    property real speed: 1
    // Sideways wind in km/h, positive to the right
    property real wind: 0
    // Pixels to the side for each pixel down; snow is light, so the wind carries it further
    property real slant: kind === "snow" ? Math.max(-0.9, Math.min(0.9, wind / 40))
        : Math.max(-0.7, Math.min(0.7, wind / 80))
    // Whether the rain splashes at the bottom, 0 to 1
    property real splash: 1
    property real time: 0
    property vector2d size: Qt.vector2d(width, height)
    property color flakeColor: kind === "rain" ? "#c8dcff" : "white"

    fragmentShader: Qt.resolvedUrl("../shaders/" + kind + ".frag.qsb")

    // The shader counts in grid cells, which grow with the flakes, so the time is divided by their
    // scale to keep the speed in pixels.
    // About 30 frames per second are enough, and a third of that for the slow clouds.
    // The shader repeats after 2048 seconds.
    readonly property real pace: speed / flakeScale * (kind === "fog" ? 1 + Math.min(4, Math.abs(wind) / 15)
        : kind === "clouds" ? 1 + Math.min(2, Math.abs(wind) / 30) : 1)
    Timer {
        property double last: 0
        interval: (falling.kind === "clouds" ? 100 : 33) * (falling.slow ? 2 : 1)
        repeat: true
        running: falling.visible && !falling.paused
        onRunningChanged: last = 0
        onTriggered: {
            const now = Date.now();
            if (last > 0) {
                falling.time = (falling.time + Math.min(400, now - last) / 1000 * falling.pace) % 2048;
            }
            last = now;
        }
    }
}
