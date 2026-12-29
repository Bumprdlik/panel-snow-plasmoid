/*
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import QtQuick
import org.kde.plasma.private.battery

// Whether a laptop runs on its battery. The module belongs to Plasma and is not a public interface, so
// this file is loaded on its own: without it the widget only does not save power.
Item {
    readonly property bool present: battery.hasInternalBatteries
    readonly property bool discharging: present && !battery.pluggedIn

    BatteryControlModel {
        id: battery
    }
}
