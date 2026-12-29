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

    // Plasma's own Weather Report, if there is one in this panel or in its system tray
    property QtObject reportApplet: null
    // The object inside it that holds the data, for the wind. It is not a public interface, so
    // everything else works without it.
    property QtObject reportControl: null
    readonly property var observation: reportControl?.forecast?.lastObservation
    readonly property string reportConditions: {
        const icon = reportApplet?.icon ?? "";
        // Without a location the widget still shows an icon, of clouds
        const missing = icon === "" || (reportControl !== null && reportControl.status >= 2 && !reportControl.forecast);
        return !reportApplet ? "" : missing ? "weather-none-available" : icon;
    }

    // The main item of Advanced Weather Widget, likewise. It has the weather in its properties.
    property QtObject advancedItem: null
    readonly property string advancedConditions: {
        const code = advancedItem?.weatherCode ?? -1;
        return !advancedItem ? "" : code < 0 || advancedItem.syncLost === true ? "weather-none-available"
            : "code-" + code + (advancedItem.isNightTime?.() ? "-night" : "");
    }

    // When both are there, the advanced one is taken: it knows the weather for an exact place
    readonly property bool useAdvanced: Plasmoid.configuration.weatherSource === 2
        || (Plasmoid.configuration.weatherSource === 0 && advancedItem !== null)
    // What weather.js understands; empty without a widget
    readonly property string conditions: useAdvanced ? advancedConditions : reportConditions

    readonly property bool byWeather: Plasmoid.configuration.mode === 2
    readonly property var strength: byWeather ? Weather.fromIcon(conditions) : Weather.fromMode(Plasmoid.configuration.mode)
    readonly property int weatherWind: useAdvanced
        // 9001 = km/h
        ? Weather.wind(advancedItem?.windKmh, 9001, advancedItem?.windDirection)
        : observation ? Weather.wind(observation.windSpeed, reportControl.forecast.metaData?.windSpeedUnit, observation.windDirection) : 0
    // Where the weather is, for the real places of the sun and the moon; null when it is not known
    readonly property var place: {
        const station = reportControl?.forecast?.station;
        const settings = advancedItem?.plasmoid?.configuration;
        const latitude = useAdvanced ? settings?.latitude || advancedItem?._activeLocLat : station?.latitude;
        const longitude = useAdvanced ? settings?.longitude || advancedItem?._activeLocLon : station?.longitude;
        return typeof latitude === "number" && typeof longitude === "number" && Math.abs(latitude) <= 90
            && (latitude !== 0 || longitude !== 0) ? { latitude, longitude } : null;
    }
    readonly property int wind: byWeather ? weatherWind : Plasmoid.configuration.wind

    // The settings window cannot see the weather widget, so leave it a note
    // Later, because a change of the settings would overwrite what is written while they are being read
    onConditionsChanged: Qt.callLater(publishWeather)
    onUseAdvancedChanged: Qt.callLater(publishWeather)
    onWeatherWindChanged: Qt.callLater(publishWeather)
    function publishWeather() {
        Plasmoid.configuration.weatherIcon = conditions;
        Plasmoid.configuration.weatherFrom = useAdvanced ? "Advanced Weather Widget" : "Weather Report";
        Plasmoid.configuration.weatherWind = weatherWind;
    }

    WeatherStatus {
        id: weatherStatus
        icon: Plasmoid.configuration.weatherIcon
        from: Plasmoid.configuration.weatherFrom
        wind: Plasmoid.configuration.weatherWind
        showClouds: Plasmoid.configuration.clouds
        showSky: Plasmoid.configuration.sky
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
        let report = null, control = null, advanced = null;
        for (const containment of [panelItem, ...findTrays(panelItem, [])]) {
            for (const applet of containment.plasmoid.applets ?? []) {
                if (applet?.pluginName === "org.kde.plasma.weather" && !report) {
                    report = applet;
                    const item = containment.itemFor?.(applet);
                    control = Array.from(item?.data ?? []).find(o => String(o).startsWith("ForecastControl")) ?? null;
                } else if (applet?.pluginName === "org.kde.plasma.advanced-weather-widget" && !advanced) {
                    const item = containment.itemFor?.(applet);
                    advanced = item?.weatherCode !== undefined ? item : null;
                }
            }
        }
        reportApplet = report;
        reportControl = control;
        advancedItem = advanced;
        publishWeather();
    }

    // The longest spacer in the panel, for the sun and the moon; the whole panel when there is none
    // or it is too short
    property Item spacer: null
    property rect freeRoom: Qt.rect(0, 0, 0, 0)
    function findSpacer() {
        const vertical = Plasmoid.formFactor === PlasmaCore.Types.Vertical;
        const length = item => vertical ? item.height : item.width;
        let longest = null;
        for (const applet of panelItem.plasmoid.applets ?? []) {
            const item = applet?.pluginName === "org.kde.plasma.panelspacer" ? panelItem.itemFor?.(applet) : null;
            if (item && (!longest || length(item) > length(longest))) {
                longest = item;
            }
        }
        spacer = longest;
        const whole = Qt.rect(0, 0, panelItem.width, panelItem.height);
        if (longest && length(longest) >= Math.max(120, length(panelItem) * 0.15)) {
            const at = longest.mapToItem(panelItem, 0, 0);
            freeRoom = vertical ? Qt.rect(0, at.y, panelItem.width, longest.height)
                : Qt.rect(at.x, 0, longest.width, panelItem.height);
        } else {
            freeRoom = whole;
        }
    }
    // After the panel has put everything in its place
    Timer {
        id: roomTimer
        interval: 300
        onTriggered: if (root.panelItem) root.findSpacer()
    }
    Connections {
        target: root.spacer
        function onWidthChanged() { roomTimer.restart(); }
        function onHeightChanged() { roomTimer.restart(); }
    }
    Connections {
        target: root.panelItem
        function onWidthChanged() { roomTimer.restart(); }
        function onHeightChanged() { roomTimer.restart(); }
    }

    // Look often until the weather is there, then only now and then, in case a widget is added
    Timer {
        interval: !root.byWeather ? 30000 : root.conditions === "" || tries < 6 ? 5000 : 60000
        property int tries: 0
        repeat: true
        triggeredOnStart: true
        running: root.panelItem !== null
        onTriggered: {
            ++tries;
            root.findWeather();
            root.findSpacer();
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

    // Before the clouds, so that they pass over the moon
    Sky {
        parent: root.panelItem ?? root
        anchors.fill: parent
        // Always behind the icons
        z: -1
        visible: root.panelItem !== null && Plasmoid.configuration.snowing && clear > 0
        paused: tasks.fullScreen
        room: root.freeRoom
        clear: root.byWeather && !Plasmoid.configuration.sky ? 0 : root.strength.clear
        night: root.byWeather ? Weather.isNight(root.conditions) : Plasmoid.configuration.mode === 8
        place: root.byWeather ? root.place : null
        amount: Plasmoid.configuration.amount / 100
        scaling: Plasmoid.configuration.flakeSize / 100
        speed: Plasmoid.configuration.speed / 100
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
    Ice {
        parent: root.panelItem ?? root
        anchors.fill: parent
        // Always in front, somebody behind the icons could not be seen
        z: 1001
        visible: root.panelItem !== null && Plasmoid.configuration.snowing && root.strength.ice > 0
        paused: tasks.fullScreen
        people: Plasmoid.configuration.people
        // Who chooses ice by hand wants to see them
        busy: !root.byWeather
        amount: Plasmoid.configuration.amount / 100
        scaling: Plasmoid.configuration.flakeSize / 100
    }
}
