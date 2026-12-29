/*
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import QtQuick
import "weather.js" as Weather

// Says in words what the weather widget's icon means here
QtObject {
    // The conditions as weather.js takes them; empty when there is no weather widget
    property string icon
    // The name of the weather widget
    property string from
    // km/h, negative = to the left
    property int wind: 0
    // Whether clouds are drawn at all
    property bool showClouds: true
    // Whether the sun, the moon and the stars are drawn
    property bool showSky: true
    readonly property bool found: icon !== ""
    readonly property bool hasData: found && !icon.includes("none-available")

    readonly property string conditions: {
        const now = Weather.fromIcon(icon);
        if (now.hail > 0) {
            return now.lightning ? i18nc("@info weather", "thunderstorm with hail") : i18nc("@info weather", "hail");
        }
        if (now.snow > 0 && now.rain > 0) {
            return i18nc("@info weather", "snow and rain");
        }
        if (now.snow > 0) {
            return now.snow < 1 ? i18nc("@info weather", "light snow")
                : now.snow > 1 ? i18nc("@info weather", "heavy snow") : i18nc("@info weather", "snow");
        }
        if (now.ice > 0) {
            return i18nc("@info weather", "freezing rain");
        }
        if (now.lightning) {
            return i18nc("@info weather", "thunderstorm");
        }
        if (now.rain > 0) {
            return now.rain < 1 ? i18nc("@info weather", "light rain")
                : now.rain > 1 ? i18nc("@info weather", "heavy rain") : i18nc("@info weather", "rain");
        }
        if (now.fog > 0) {
            return i18nc("@info weather", "fog");
        }
        if (now.clouds > 0) {
            return now.clouds < 0.3 ? i18nc("@info weather", "a few clouds")
                : now.clouds < 0.5 ? i18nc("@info weather", "clouds") : i18nc("@info weather", "overcast");
        }
        if (now.clear > 0) {
            return Weather.isNight(icon) ? i18nc("@info weather", "clear night") : i18nc("@info weather", "clear sky");
        }
        return "";
    }

    readonly property string text: {
        if (!found) {
            return i18nc("@info", "No weather widget found in this panel or its system tray, so nothing falls. Add Weather Report or Advanced Weather Widget there and set its location, or choose an effect yourself.");
        }
        if (!hasData) {
            return i18nc("@info", "%1 has no data, so nothing falls. Check its location.", from);
        }
        if (conditions === "") {
            return i18nc("@info", "%1 now: nothing that can be shown here", from);
        }
        const now = Weather.fromIcon(icon);
        if (!showSky && now.clear === 1) {
            return i18nc("@info", "%1 now: %2, but the sun and the stars are turned off", from, conditions);
        }
        if (!showClouds && now.clouds > 0) {
            return i18nc("@info", "%1 now: %2, but clouds are turned off", from, conditions);
        }
        return wind === 0 ? i18nc("@info", "%1 now: %2", from, conditions)
            : i18nc("@info", "%1 now: %2, wind %3 km/h", from, conditions, Math.abs(wind));
    }
}
