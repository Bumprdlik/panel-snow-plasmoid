/*
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import QtQuick
import QtQuick.Shapes

// Now and then a bolt with a short flash; takes no mouse input
Item {
    id: lightning

    property bool paused: false
    property var bolt: []
    property var branch: []

    clip: true

    // A jagged line down from the given point
    function jagged(x, y, length, lean) {
        const points = [Qt.point(x, y)];
        const step = Math.max(5, Math.min(22, length / 9));
        for (const end = y + length; y < end;) {
            y += step * (0.6 + 0.8 * Math.random());
            x += step * (lean + 1.6 * (Math.random() - 0.5));
            // Turn back at the edges
            if (x < 6 || x > width - 6) {
                x = Math.max(6, Math.min(width - 6, x)) + (x < 6 ? 1 : -1) * step * Math.random();
                lean = -lean;
            }
            points.push(Qt.point(x, y));
        }
        return points;
    }

    function strike() {
        const length = height * (0.45 + 0.5 * Math.random());
        bolt = jagged(width * (0.2 + 0.6 * Math.random()), 0, length, 0);
        const start = bolt[Math.floor(bolt.length * (0.25 + 0.3 * Math.random()))];
        branch = jagged(start.x, start.y, length * 0.3, Math.random() < 0.5 ? -0.7 : 0.7);
        flash.restart();
    }

    Timer {
        interval: 3000
        repeat: true
        running: lightning.visible && !lightning.paused
        onTriggered: {
            interval = 6000 + 16000 * Math.random();
            lightning.strike();
        }
    }

    Item {
        id: light
        anchors.fill: parent
        opacity: 0
        visible: opacity > 0

        // Two gentle flashes at most, blinking more would be unpleasant
        SequentialAnimation {
            id: flash
            NumberAnimation { target: light; property: "opacity"; from: 0; to: 1; duration: 40 }
            NumberAnimation { target: light; property: "opacity"; to: 0.35; duration: 110 }
            NumberAnimation { target: light; property: "opacity"; to: 0.85; duration: 50 }
            NumberAnimation { target: light; property: "opacity"; to: 0; duration: 450; easing.type: Easing.OutQuad }
        }

        Rectangle {
            anchors.fill: parent
            color: "#dce6ff"
            opacity: 0.22
        }

        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer

            component Line: ShapePath {
                property alias points: line.path
                fillColor: "transparent"
                joinStyle: ShapePath.RoundJoin
                capStyle: ShapePath.RoundCap
                PathPolyline { id: line }
            }

            Line { points: lightning.bolt; strokeWidth: 8; strokeColor: "#409ab8ff" }
            Line { points: lightning.branch; strokeWidth: 5; strokeColor: "#309ab8ff" }
            Line { points: lightning.bolt; strokeWidth: 2.2; strokeColor: "#f4f7ff" }
            Line { points: lightning.branch; strokeWidth: 1.2; strokeColor: "#d0dcff" }
        }
    }
}
