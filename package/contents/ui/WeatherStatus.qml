/*
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import QtQuick
import "weather.js" as Weather

// Says in words what the weather widget's icon means here
QtObject {
    // Empty when there is no weather widget
    property string icon
    // km/h, negative = to the left
    property int wind: 0
    // Whether clouds are drawn at all
    property bool showClouds: true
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
            return now.snow < 1 ? i18nc("@info weather", "light snow") : i18nc("@info weather", "snow");
        }
        if (now.lightning) {
            return i18nc("@info weather", "thunderstorm");
        }
        if (now.rain > 0) {
            return now.rain < 1 ? i18nc("@info weather", "light rain") : i18nc("@info weather", "rain");
        }
        if (now.fog > 0) {
            return i18nc("@info weather", "fog");
        }
        if (now.clouds > 0) {
            return now.clouds < 0.3 ? i18nc("@info weather", "a few clouds")
                : now.clouds < 0.5 ? i18nc("@info weather", "clouds") : i18nc("@info weather", "overcast");
        }
        return "";
    }

    readonly property string text: {
        if (!found) {
            return i18nc("@info", "No Weather Report widget found in this panel or its system tray, so nothing falls. Add it there and set its location, or choose an effect yourself.");
        }
        if (!hasData) {
            return i18nc("@info", "The Weather Report widget has no data, so nothing falls. Check its location.");
        }
        if (conditions === "") {
            return i18nc("@info", "Weather now: no snow, rain, hail, fog or clouds, so there is nothing to show");
        }
        if (!showClouds && Weather.fromIcon(icon).clouds > 0) {
            return i18nc("@info", "Weather now: %1, but clouds are turned off", conditions);
        }
        return wind === 0 ? i18nc("@info", "Weather now: %1", conditions)
            : i18nc("@info", "Weather now: %1, wind %2 km/h", conditions, Math.abs(wind));
    }
}
