/*
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import QtQuick
import org.kde.kirigami as Kirigami
import "snowpack.js" as Snowpack

// The snow that lies at the bottom of the panel. It is drawn again only when it changes.
ShaderEffect {
    id: ground

    // Centimetres
    property real depth: 0
    property real scaling: 1
    // Sideways wind in km/h, positive to the right
    property real wind: 0
    property Item panel: null

    // Not so high that it would hide the icons in a horizontal panel
    readonly property real highest: !panel ? 0 : panel.height > panel.width
        ? Math.min(panel.width * 0.3, 24 * scaling) : Math.min(panel.height * 0.24, 24 * scaling)
    readonly property real target: highest * Snowpack.height(depth)

    property real level: target
    Behavior on level {
        NumberAnimation { duration: 3000; easing.type: Easing.InOutQuad }
    }
    property real flakeScale: scaling
    property real drift: Math.max(-1, Math.min(1, wind / 50))
    property real corner: Kirigami.Units.cornerRadius
    property vector2d size: Qt.vector2d(width, height)

    height: Math.ceil(highest * 1.8)
    fragmentShader: Qt.resolvedUrl("../shaders/ground.frag.qsb")
}
