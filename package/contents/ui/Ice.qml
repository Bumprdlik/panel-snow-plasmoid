/*
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import QtQuick
import "people.js" as People

// Ice at the bottom of the panel, icicles at its top, and now and then somebody who slips.
// Takes no mouse input.
Item {
    id: ice

    property bool paused: false
    // Half as many frames, on battery
    property bool slow: false
    property bool people: true
    // How often somebody comes; 0.4 is normal
    property real amount: 0.4
    // Somebody comes every few seconds instead of every minute or two
    property bool busy: false
    property real scaling: 1
    // For tests: fixes parts of the next scene, see plan() in people.js
    property var wish: null

    readonly property bool upright: height > width
    // The height of a grown-up
    readonly property real person: Math.max(20, Math.min(upright ? width * 0.6 : height * 0.72, 74 * scaling))
    readonly property real thickness: Math.max(3, person / 11)

    clip: true

    // Painted only once
    Canvas {
        anchors.fill: parent
        onPaint: {
            const context = getContext("2d");
            context.reset();
            People.icicles(context, width, Math.max(0.4, ice.person / 74));
            People.ice(context, width, height - ice.thickness, ice.thickness);
        }
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        Connections {
            target: ice
            function onPersonChanged() {
                ice.children[0].requestPaint();
            }
        }
    }

    Canvas {
        id: stage

        property var scene: null
        property real time: 0

        // In a wide panel only a part of it, where people appear and vanish
        width: Math.min(ice.width, Math.round(ice.person * 7))
        height: Math.min(ice.height, Math.round(ice.person * 1.9))
        anchors.bottom: parent.bottom
        visible: scene !== null
        onPaint: {
            const context = getContext("2d");
            context.reset();
            if (scene) {
                People.paint(context, scene, time, height - ice.thickness, width < ice.width);
            }
        }

        // 25 frames per second, only while somebody is there
        Timer {
            property double last: 0
            interval: ice.slow ? 80 : 40
            repeat: true
            running: ice.visible && !ice.paused && stage.scene !== null
            onRunningChanged: last = 0
            onTriggered: {
                const now = Date.now();
                stage.time += last > 0 ? Math.min(200, now - last) / 1000 : 0;
                last = now;
                if (stage.time > stage.scene.length) {
                    stage.scene = null;
                    pause.first = false;
                    pause.restart();
                } else {
                    stage.requestPaint();
                }
            }
        }
    }

    Timer {
        id: pause
        property bool first: true
        interval: first ? 3000 : (ice.busy ? 5000 + 7000 * Math.random() : 45000 + 65000 * Math.random()) * Math.max(0.5, Math.min(2, 0.4 / ice.amount))
        running: ice.visible && ice.people && !ice.paused && stage.scene === null
        onTriggered: {
            stage.x = Math.round(Math.random() * (ice.width - stage.width));
            stage.time = 0;
            stage.scene = People.plan(stage.width, ice.person, ice.wish);
        }
    }
    onVisibleChanged: if (!visible) {
        stage.scene = null;
        pause.first = true;
    }
    onPeopleChanged: if (!people) {
        stage.scene = null;
    }
}
