import QtQuick
import QtQuick.Controls as QtControls
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.kde.kcmutils as KCM
import org.kde.plasma.plasmoid

KCM.SimpleKCM {
    property alias cfg_snowing: snowing.checked
    property int cfg_mode
    property int cfg_weatherSource
    property alias cfg_wind: wind.value
    property alias cfg_lightning: lightning.checked
    property alias cfg_clouds: clouds.checked
    property alias cfg_sky: sky.checked
    property alias cfg_onBattery: onBattery.currentIndex
    property alias cfg_pile: pile.checked
    property alias cfg_people: people.checked
    property alias cfg_amount: amount.value
    property alias cfg_flakeSize: flakeSize.value
    property alias cfg_speed: speed.value
    property alias cfg_inFront: inFront.checked
    property alias cfg_hideIcon: hideIcon.checked

    WeatherStatus {
        id: weatherStatus
        icon: Plasmoid.configuration.weatherIcon
        from: Plasmoid.configuration.weatherFrom
        wind: Plasmoid.configuration.weatherWind
        showClouds: clouds.checked
        showSky: sky.checked
    }

    Kirigami.FormLayout {
        QtControls.CheckBox {
            id: snowing
            text: i18nc("@option:check", "Let it fall")
        }
        QtControls.ComboBox {
            id: mode
            Kirigami.FormData.label: i18nc("@label:listbox", "What falls:")
            textRole: "text"
            model: [
                { mode: 2, text: i18nc("@item:inlistbox", "By the weather") },
                { mode: 0, text: i18nc("@item:inlistbox", "Snow") },
                { mode: 1, text: i18nc("@item:inlistbox", "Rain") },
                { mode: 3, text: i18nc("@item:inlistbox", "Hail") },
                { mode: 4, text: i18nc("@item:inlistbox", "Thunderstorm") },
                { mode: 5, text: i18nc("@item:inlistbox", "Fog") },
                { mode: 6, text: i18nc("@item:inlistbox", "Clouds") },
                { mode: 7, text: i18nc("@item:inlistbox", "Ice") },
                { mode: 8, text: i18nc("@item:inlistbox", "Clear night") },
                { mode: 9, text: i18nc("@item:inlistbox", "Sunshine") }
            ]
            currentIndex: model.findIndex(item => item.mode === cfg_mode)
            onActivated: index => cfg_mode = model[index].mode
        }
        QtControls.ComboBox {
            Kirigami.FormData.label: i18nc("@label:listbox", "Weather from:")
            visible: cfg_mode === 2
            // The names of the widgets are not translated
            model: [i18nc("@item:inlistbox", "Any weather widget"), "Weather Report", "Advanced Weather Widget"]
            currentIndex: cfg_weatherSource
            onActivated: index => cfg_weatherSource = index
        }
        QtControls.Label {
            visible: cfg_mode === 2
            Layout.maximumWidth: Kirigami.Units.gridUnit * 18
            wrapMode: Text.WordWrap
            font: Kirigami.Theme.smallFont
            text: weatherStatus.text
        }
        RowLayout {
            Kirigami.FormData.label: i18nc("@label:slider", "Amount:")
            QtControls.Slider {
                id: amount
                from: 5
                to: 100
                stepSize: 5
            }
            QtControls.Label {
                text: i18nc("@label percentage", "%1 %", amount.value)
            }
        }
        RowLayout {
            Kirigami.FormData.label: i18nc("@label:slider", "Size:")
            QtControls.Slider {
                id: flakeSize
                from: 50
                to: 200
                stepSize: 10
            }
            QtControls.Label {
                text: i18nc("@label percentage", "%1 %", flakeSize.value)
            }
        }
        RowLayout {
            Kirigami.FormData.label: i18nc("@label:slider", "Speed:")
            visible: cfg_mode !== 7
            QtControls.Slider {
                id: speed
                from: 25
                to: 300
                stepSize: 25
            }
            QtControls.Label {
                text: i18nc("@label percentage", "%1 %", speed.value)
            }
        }
        RowLayout {
            Kirigami.FormData.label: i18nc("@label:slider", "Wind:")
            visible: cfg_mode !== 2 && cfg_mode < 7
            QtControls.Slider {
                id: wind
                from: -60
                to: 60
                stepSize: 5
            }
            QtControls.Label {
                text: wind.value === 0 ? i18nc("@label no wind", "calm")
                    : wind.value < 0 ? i18nc("@label wind to the left", "← %1 km/h", -wind.value)
                    : i18nc("@label wind to the right", "%1 km/h →", wind.value)
            }
        }
        QtControls.CheckBox {
            id: lightning
            visible: cfg_mode === 2 || cfg_mode === 4
            text: i18nc("@option:check", "Lightning flashes in a thunderstorm")
        }
        QtControls.CheckBox {
            id: clouds
            visible: cfg_mode === 2
            text: i18nc("@option:check", "Show clouds too")
        }
        QtControls.CheckBox {
            id: pile
            visible: cfg_mode === 2 || cfg_mode === 0
            text: i18nc("@option:check", "Snow lies on the ground")
        }
        QtControls.CheckBox {
            id: sky
            visible: cfg_mode === 2
            text: i18nc("@option:check", "Show the sun, the moon and the stars when it is clear")
        }
        QtControls.CheckBox {
            id: people
            visible: cfg_mode === 2 || cfg_mode === 7
            text: i18nc("@option:check", "People slip on the ice")
        }
        QtControls.CheckBox {
            id: inFront
            // Clouds and the sky are always behind, ice always in front
            enabled: cfg_mode < 6
            text: i18nc("@option:check", "In front of the icons")
        }
        Loader {
            id: battery
            visible: false
            source: "Battery.qml"
        }
        QtControls.ComboBox {
            id: onBattery
            // Only a laptop has something to choose from
            visible: battery.item?.present ?? false
            Kirigami.FormData.label: i18nc("@label:listbox", "On battery:")
            model: [
                i18nc("@item:inlistbox", "Save power, less smooth"),
                i18nc("@item:inlistbox", "Show only what does not move"),
                i18nc("@item:inlistbox", "As usual")
            ]
        }
        QtControls.CheckBox {
            id: hideIcon
            text: i18nc("@option:check", "Hide the icon of this widget")
        }
        QtControls.Label {
            visible: hideIcon.checked
            Layout.maximumWidth: Kirigami.Units.gridUnit * 18
            wrapMode: Text.WordWrap
            font: Kirigami.Theme.smallFont
            text: i18nc("@info", "To get back to these settings, right-click the panel and enter the edit mode; the icon shows up there.")
        }
    }
}
