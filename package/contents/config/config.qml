import org.kde.plasma.configuration

ConfigModel {
    ConfigCategory {
        name: i18nc("@title", "General")
        icon: "weather-snow"
        source: "configGeneral.qml"
    }
    ConfigCategory {
        name: i18nc("@title", "Layers")
        icon: "layer-visible-on"
        source: "configLayers.qml"
    }
}
