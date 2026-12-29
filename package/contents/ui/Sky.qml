/*
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import QtQuick
import "heaven.js" as Heaven

// The clear sky: the sun by day, the stars and the moon by night. Only draws, like Falling.
Item {
    id: sky

    // How much of the sky is clear, 0 to 1
    property real clear: 1
    // The weather widget says it is night; used only when the place is not known
    property bool night: false
    // { latitude, longitude }, or null when it is not known or the sky is not the real one
    property var place: null
    // The free part of the panel where the sun and the moon are not hidden behind the icons
    property rect room: Qt.rect(0, 0, width, height)
    property bool paused: false
    // Half as many frames, on battery
    property bool slow: false
    // No twinkling and no moving rays, only the slow way of the sun and the moon
    property bool still: false
    property real amount: 0.4
    property real scaling: 1
    property real speed: 1

    property double now: Date.now()
    readonly property var look: Heaven.look(now, place)
    function between(from, to, value) {
        const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
        return t * t * (3 - 2 * t);
    }
    // At dusk the glow of the sun goes first and then the stars come out
    readonly property real sunlight: look.known ? between(-5, 4, look.sunAltitude) : night ? 0 : 1
    readonly property real darkness: look.known ? between(-3, -11, look.sunAltitude) : night ? 1 : 0

    // The sun and the moon stand on the panel where they are in the sky; without a place somewhere
    // near the top or the left end
    readonly property real thickness: Math.min(width, height)
    readonly property bool upright: height > width
    function spot(azimuth, altitude, radius) {
        const at = look.known ? Heaven.onPanel(azimuth, altitude, place.latitude) : upright ? { x: 0.6, y: 0.14 } : { x: 0.14, y: 0.45 };
        const edge = Math.min(thickness / 2, radius * 1.25);
        return Qt.point(room.x + edge + at.x * (room.width - 2 * edge), room.y + edge + at.y * (room.height - 2 * edge));
    }

    // The sky moves by a degree in four minutes
    Timer {
        interval: 60000
        repeat: true
        running: sky.visible && !sky.paused
        triggeredOnStart: true
        onTriggered: sky.now = Date.now()
    }

    // When the room changes, for example with another window in the task bar
    component Glide: Behavior {
        enabled: sky.time > 1
        PropertyAnimation {
            duration: 1200
            easing.type: Easing.InOutQuad
        }
    }

    property real time: 0
    // Everything here is slow, so ten frames per second are enough. The shaders repeat after 2048 seconds.
    Timer {
        property double last: 0
        interval: sky.slow ? 200 : 100
        repeat: true
        running: sky.visible && !sky.paused && !sky.still && (stars.visible || sun.visible)
        onRunningChanged: last = 0
        onTriggered: {
            const now = Date.now();
            if (last > 0) {
                sky.time = (sky.time + Math.min(400, now - last) / 1000 * sky.speed) % 2048;
            }
            last = now;
        }
    }

    ShaderEffect {
        id: stars
        anchors.fill: parent
        visible: opacity > 0
        opacity: sky.clear * sky.darkness
        property real amount: 0.12 + 0.6 * sky.amount
        property alias time: sky.time
        property real flakeScale: sky.scaling
        property real lit: sky.look.lit
        property vector2d size: Qt.vector2d(width, height)
        readonly property real radius: Math.min(sky.thickness * 0.4, 13 * sky.scaling)
        property point at: sky.spot(sky.look.moonAzimuth, sky.look.moonAltitude, radius)
        Glide on at { }
        property vector4d moon: Qt.vector4d(at.x, at.y, radius, sky.look.known ? sky.between(-1, 3, sky.look.moonAltitude) : 1)
        property vector4d turn: Qt.vector4d(sky.look.light[0], sky.look.light[1], sky.look.north[0], sky.look.north[1])
        fragmentShader: Qt.resolvedUrl("../shaders/stars.frag.qsb")
    }

    ShaderEffect {
        id: sun
        anchors.fill: parent
        visible: opacity > 0
        opacity: sky.clear * sky.sunlight
        property real amount: 0.35 + 0.6 * sky.amount
        property alias time: sky.time
        property vector2d size: Qt.vector2d(width, height)
        readonly property real radius: Math.min(sky.thickness * 0.45, 20 * sky.scaling)
        property point at: sky.spot(sky.look.sunAzimuth, sky.look.sunAltitude, radius)
        Glide on at { }
        property vector4d sun: Qt.vector4d(at.x, at.y, radius, 0)
        // Orange when it is low
        readonly property real high: sky.look.known ? sky.between(0, 14, sky.look.sunAltitude) : 1
        property color glowColor: Qt.rgba(1, 0.58 + 0.26 * high, 0.28 + 0.26 * high, 1)
        fragmentShader: Qt.resolvedUrl("../shaders/sun.frag.qsb")
    }
}
