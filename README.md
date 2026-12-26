# Panel Weather Effects

A KDE Plasma 6 widget that lets snow, rain, hail, a thunderstorm or fog fall through
your whole panel, or clouds drift across it. It can follow the actual weather.

![Snow, rain, hail, a thunderstorm, fog and clouds, each in its own panel](images/effects.gif)

![Snow in a vertical and a horizontal panel](images/screenshot.png)

It works in vertical, horizontal and floating panels, behind the icons or in front of
them, and the panel stays clickable. The flakes and fog are white, so **it looks best on
dark panels**; on light ones they are hardly visible.

## By the weather

Set "What falls" to "By the weather" and the panel shows what Plasma's own Weather
Report widget says: rain when it rains, snow when it snows, more or fewer clouds when it is cloudy, nothing when it is clear.
Showers are lighter, and the wind blows everything to the side.

![Settings with the current weather](images/settings.png)

The Weather Report widget has to be in the same panel or in its system tray, with a
location set. Panel Weather Effects only reads what that widget already knows and does not connect
to the internet itself.

## Settings

Click the widget's icon to turn it on or off. In its settings you can choose:

- what falls: snow (default), rain, hail, thunderstorm, fog, clouds, or by the weather
- amount, size and speed
- wind, when you do not follow the weather
- lightning flashes on or off
- clouds on or off, when you follow the weather
- behind the icons or in front of them (clouds are always behind)
- hide the widget's own icon, so that it takes no room in the panel; it shows up again
  in the panel's edit mode

The animation runs at about 30 frames per second (clouds 10) and stops while a fullscreen window
covers the panel.

## Install

From this repository:

```
git clone https://github.com/Bumprdlik/panel-weather-effects-plasmoid
cd panel-weather-effects-plasmoid
./install.sh
```

The script links the widget into `~/.local/share/plasma/plasmoids`, so keep the cloned
folder. Then right-click a panel → Add or Manage Widgets…, and drag "Panel Weather Effects" into
the panel. Each panel needs its own.

After an update, log out and back in, or run `systemctl --user restart plasma-plasmashell`.
Until then Plasma keeps running the old version.

## Good to know

- Tested on Plasma 6.8.
- Plasma has no official way to draw over a whole panel. The widget finds the panel among
  its parent items, so a future Plasma version may break it.
- The wind is read from inside the Weather Report widget. If that ever stops working,
  everything falls straight down and the rest still works.

## Changes

- **1.2**: clouds, shaders in a format for older Qt versions too, new name (it was called Panel Snow)
- **1.1**: the widget's icon can be hidden
- **1.0**: first release

## Changing the shaders

The effects are in `shaders/`. After editing them run `./build-shaders.sh`, which needs
`qsb` from Qt Shader Tools (`qt6-shadertools` on Arch).

## License

GPL-2.0-or-later, see [LICENSE](LICENSE).
