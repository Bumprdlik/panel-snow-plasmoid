/*
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import QtQuick
import QtQuick.Controls as QtControls
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.kde.kcmutils as KCM

// What is drawn over the icons and what behind them
KCM.SimpleKCM {
    id: page

    // Names from the list below, with commas between them
    property string cfg_overIcons

    Kirigami.FormLayout {
        Repeater {
            model: [
                { name: "snow", text: i18nc("@option:check", "Snow") },
                { name: "ground", text: i18nc("@option:check", "Snow on the ground") },
                { name: "rain", text: i18nc("@option:check", "Rain") },
                { name: "hail", text: i18nc("@option:check", "Hail") },
                { name: "lightning", text: i18nc("@option:check", "Lightning") },
                { name: "fog", text: i18nc("@option:check", "Fog") },
                { name: "clouds", text: i18nc("@option:check", "Clouds") },
                { name: "sky", text: i18nc("@option:check", "The sun, the moon and the stars") },
                { name: "ice", text: i18nc("@option:check", "Ice and people") }
            ]
            QtControls.CheckBox {
                required property var modelData
                required property int index
                Kirigami.FormData.label: index === 0 ? i18nc("@title:group", "Draw over the icons:") : ""
                text: modelData.text
                checked: page.cfg_overIcons.split(",").includes(modelData.name)
                onToggled: {
                    const others = page.cfg_overIcons.split(",").filter(name => name !== "" && name !== modelData.name);
                    page.cfg_overIcons = (checked ? others.concat(modelData.name) : others).sort().join(",");
                }
            }
        }
        QtControls.Label {
            Layout.maximumWidth: Kirigami.Units.gridUnit * 18
            wrapMode: Text.WordWrap
            font: Kirigami.Theme.smallFont
            text: i18nc("@info", "Everything else is drawn behind them.")
        }
    }
}
