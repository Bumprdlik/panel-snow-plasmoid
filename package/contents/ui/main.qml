/*
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.core as PlasmaCore
import org.kde.kirigami as Kirigami
import org.kde.taskmanager as TaskManager
import "weather.js" as Weather

PlasmoidItem {
    id: root

    // The item of the whole panel, or null when the widget is not in a panel
    property Item panelItem: null
    readonly property bool inPanel: Plasmoid.formFactor === PlasmaCore.Types.Vertical
        || Plasmoid.formFactor === PlasmaCore.Types.Horizontal

    // Plasma's own weather widget, if there is one in this panel or in its system tray
    property QtObject weatherApplet: null
    readonly property string weatherIcon: weatherApplet?.icon ?? ""
    // The object inside the weather widget that holds the data, for the wind. It is not a public
    // interface, so everything else works without it.
    property QtObject weatherControl: null
    readonly property var observation: weatherControl?.forecast?.lastObservation
    // Without a location the widget still shows an icon, of clouds
    readonly property bool weatherMissing: weatherIcon === ""
        || (weatherControl !== null && weatherControl.status >= 2 && !weatherControl.forecast)

    readonly property bool byWeather: Plasmoid.configuration.mode === 2
    readonly property var strength: byWeather ? Weather.fromIcon(weatherMissing ? "" : weatherIcon) : Weather.fromMode(Plasmoid.configuration.mode)
    readonly property int weatherWind: observation
        ? Weather.wind(observation.windSpeed, weatherControl.forecast.metaData?.windSpeedUnit, observation.windDirection) : 0
    readonly property int wind: byWeather ? weatherWind : Plasmoid.configuration.wind

    // The settings window cannot see the weather widget, so leave it a note
    readonly property string weatherNote: !weatherApplet ? "" : weatherMissing ? "weather-none-available" : weatherIcon
    onWeatherNoteChanged: publishWeather()
    onWeatherWindChanged: publishWeather()
    function publishWeather() {
        Plasmoid.configuration.weatherIcon = weatherNote;
        Plasmoid.configuration.weatherWind = weatherWind;
    }

    WeatherStatus {
        id: weatherStatus
        icon: Plasmoid.configuration.weatherIcon
        wind: Plasmoid.configuration.weatherWind
        showClouds: Plasmoid.configuration.clouds
    }

    toolTipMainText: Plasmoid.title
    toolTipSubText: {
        if (!Plasmoid.configuration.snowing) {
            return i18n("Off, click to turn on");
        }
        if (byWeather) {
            return weatherStatus.text;
        }
        return i18n("Click to turn off");
    }
    preferredRepresentation: compactRepresentation

    // A hidden widget takes no room in the panel but keeps running; Plasma shows it in the edit mode
    Plasmoid.status: inPanel && Plasmoid.configuration.hideIcon ? PlasmaCore.Types.HiddenStatus : PlasmaCore.Types.ActiveStatus

    compactRepresentation: MouseArea {
        Layout.minimumWidth: Plasmoid.formFactor === PlasmaCore.Types.Horizontal ? Kirigami.Units.iconSizes.small : 0
        Layout.minimumHeight: Plasmoid.formFactor === PlasmaCore.Types.Vertical ? Kirigami.Units.iconSizes.small : 0
        Layout.maximumWidth: Plasmoid.formFactor === PlasmaCore.Types.Horizontal ? Kirigami.Units.iconSizes.medium : Infinity
        Layout.maximumHeight: Plasmoid.formFactor === PlasmaCore.Types.Vertical ? Kirigami.Units.iconSizes.medium : Infinity
        onClicked: Plasmoid.configuration.snowing = !Plasmoid.configuration.snowing
        Kirigami.Icon {
            anchors.centerIn: parent
            width: Math.min(parent.width, parent.height, Kirigami.Units.iconSizes.medium)
            height: width
            source: "weather-snow"
            opacity: Plasmoid.configuration.snowing ? 1 : 0.4
        }
    }
    fullRepresentation: Item { }

    // Plasma has no API for drawing over a panel, so find the panel's own item among the parents:
    // it is the nearest one that belongs to another plasmoid, the panel itself.
    function findPanel() {
        let item = root.parent;
        while (item) {
            if (item.plasmoid && item.plasmoid !== root.plasmoid) {
                break;
            }
            item = item.parent;
        }
        panelItem = inPanel ? item : null;
        return panelItem !== null;
    }

    // The system tray is a containment of its own inside the panel: the only kind of plasmoid
    // that has other widgets in it
    function findTrays(item, found) {
        if (item !== panelItem && item.plasmoid?.applets !== undefined) {
            found.push(item);
            return found;
        }
        for (const child of item.children) {
            findTrays(child, found);
        }
        return found;
    }

    function findWeather() {
        if (!panelItem) {
            return;
        }
        for (const containment of [panelItem, ...findTrays(panelItem, [])]) {
            for (const applet of containment.plasmoid.applets ?? []) {
                if (applet?.pluginName === "org.kde.plasma.weather") {
                    weatherApplet = applet;
                    const item = containment.itemFor?.(applet);
                    weatherControl = Array.from(item?.data ?? []).find(o => String(o).startsWith("ForecastControl")) ?? null;
                    publishWeather();
                    return;
                }
            }
        }
        publishWeather();
    }

    Timer {
        property int tries: 0
        interval: root.byWeather ? 5000 : 30000
        repeat: true
        triggeredOnStart: true
        running: root.panelItem !== null && (root.weatherApplet === null || (root.weatherControl === null && tries < 10))
        onTriggered: {
            tries = root.weatherApplet ? tries + 1 : 0;
            root.findWeather();
        }
    }

    // Nobody sees the panel under a fullscreen window, so save the power for the game
    TaskManager.TasksModel {
        id: tasks
        property bool fullScreen: false
        filterByScreen: true
        screenGeometry: Plasmoid.containment.screenGeometry
        filterByCurrentVirtualDesktop: true
        filterMinimized: true
        groupMode: TaskManager.TasksModel.GroupDisabled
        function update() {
            let found = false;
            for (let row = 0; row < count && !found; ++row) {
                found = data(makeModelIndex(row), TaskManager.AbstractTasksModel.IsFullScreen) === true;
            }
            fullScreen = found;
        }
        onCountChanged: update()
        onDataChanged: update()
        Component.onCompleted: update()
    }

    Timer {
        property int tries: 0
        interval: 500
        repeat: true
        running: true
        triggeredOnStart: true
        onTriggered: if (root.findPanel() || ++tries > 20) stop()
    }

    component PanelFalling: Falling {
        property real strength: 1
        parent: root.panelItem ?? root
        anchors.fill: parent
        z: Plasmoid.configuration.inFront ? 1000 : -1
        visible: root.panelItem !== null && Plasmoid.configuration.snowing && strength > 0
        paused: tasks.fullScreen
        amount: Math.min(1, Plasmoid.configuration.amount / 100 * strength)
        flakeScale: Plasmoid.configuration.flakeSize / 100
        speed: Plasmoid.configuration.speed / 100
        wind: root.wind
    }

    PanelFalling {
        kind: "clouds"
        strength: root.byWeather && !Plasmoid.configuration.clouds ? 0 : root.strength.clouds
        amount: strength * (0.75 + 0.25 * Plasmoid.configuration.amount / 100)
        // An overcast sky is grey
        flakeColor: strength < 0.5 ? "white" : "#c4c9d4"
        // Always behind the icons, they would cover too much
        z: -1
    }
    PanelFalling {
        strength: root.strength.snow
    }
    PanelFalling {
        kind: "rain"
        strength: root.strength.rain
    }
    PanelFalling {
        kind: "hail"
        strength: root.strength.hail
    }
    PanelFalling {
        kind: "fog"
        strength: root.strength.fog
        // Thin fog could not be seen at all, so the setting only changes a part of it
        amount: strength * (0.4 + 0.6 * Plasmoid.configuration.amount / 100)
    }
    Lightning {
        parent: root.panelItem ?? root
        anchors.fill: parent
        z: Plasmoid.configuration.inFront ? 1000 : -1
        visible: root.panelItem !== null && Plasmoid.configuration.snowing && Plasmoid.configuration.lightning
            && root.strength.lightning
        paused: tasks.fullScreen
    }
}
