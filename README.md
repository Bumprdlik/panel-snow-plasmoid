# Panel Weather Effects

A KDE Plasma 6 widget that lets snow, rain, hail, a thunderstorm or fog fall through
your whole panel, or clouds drift across it. Snow stays on the ground. When the sky is clear, the sun
shines there, or the moon and the stars. When it is icy, people slip on the ice at the bottom of the
panel. It can follow the actual weather.

![Snow, rain, hail, a thunderstorm, fog, clouds, a clear night and sunshine, each in its own panel](images/effects.gif)

![Snow in a vertical and a horizontal panel](images/screenshot.png)

![People slip on the ice, and one of them knocks down another like a bowling pin](images/ice.gif)

It works in vertical, horizontal and floating panels, behind the icons or over
them, and the panel stays clickable. The flakes and fog are white, so **it looks best on
dark panels**; on light ones they are hardly visible.

## By the weather

Set "What falls" to "By the weather" and the panel shows what your weather widget
says: rain when it rains, snow when it snows, more or fewer clouds when it is cloudy, and
the sun or the moon and the stars when it is clear.
Freezing rain or drizzle covers the ground with ice.
Showers are lighter, and the wind blows everything to the side.

Snow grows on the ground while it snows and melts when it is warmer or rains. If the weather widget knows
how much snow lies outside, that is used; otherwise the panel counts it itself and remembers it.

### The sky

![The sun at midday and at sunset, the moon in different phases, and the moon with a few clouds](images/sky.png)

When it is clear, the sun and the moon move across the free part of the panel as they do across the real sky,
and the moon has its real phase. The place is taken from the weather widget and Panel Weather Effects sends it nowhere. When you
choose "Clear night" or "Sunshine" yourself, they stay in one place.

Ice needs a weather source that reports freezing rain. Advanced Weather Widget does; in
Weather Report it depends on the provider, and BBC Weather does not. You can always choose
ice yourself.

![Settings with the current weather](images/settings.png)

It works with two weather widgets:

- **Weather Report**, Plasma's own one
- **[Advanced Weather Widget](https://store.kde.org/p/2349879)**, which knows the weather for an exact place

**An icon in the system tray is enough**, the weather widget does not have to take any room
in the panel: right-click the tray's arrow → Configure System Tray… → Entries and choose
"Always shown" or "Always hidden", but not "Disabled". A normal widget in the panel works too.
Either way it has to be in the same panel as Panel Weather Effects, with a location set. If
both are there, the advanced one is used, unless you choose the other in "Weather from". Panel Weather Effects only reads what that widget already knows and does not connect
to the internet itself.

## Settings

Click the widget's icon to turn it on or off. In its settings you can choose:

- what falls: snow (default), rain, hail, thunderstorm, fog, clouds, ice, clear night, sunshine, or by the weather
- amount, size and speed
- which weather widget to follow
- wind, when you do not follow the weather
- lightning flashes on or off
- people on the ice on or off; the amount says how often they come
- clouds on or off, when you follow the weather
- the sun, the moon and the stars on or off, when you follow the weather
- snow on the ground on or off
- on a laptop: save power on battery with fewer frames (default), show only what does not move, or no change
- behind the icons or over them, for each effect separately (the *Layers* page)
- hide the widget's own icon, so that it takes no room in the panel; it shows up again
  in the panel's edit mode

The animation runs at about 30 frames per second (clouds and the sky 10, people 25) and stops while a fullscreen window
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
- Everything from Advanced Weather Widget is read from inside it, so an update of that
  widget may break it. Tested with its version 1.9.3.

## Changes

- **1.5**: a clear sky with the sun, the moon and the stars; snow stays on the ground and melts, rain splashes; each effect over the icons or behind them; saves power on battery; translated into Chinese (simplified), Czech, Esperanto, French, German, Japanese, Polish, Portuguese and Spanish
- **1.4**: ice, with people who slip on it
- **1.3**: works with Advanced Weather Widget too
- **1.2**: clouds, shaders in a format for older Qt versions too, new name (it was called Panel Snow)
- **1.1**: the widget's icon can be hidden
- **1.0**: first release

## Changing the shaders

The effects are in `shaders/`. After editing them run `./build-shaders.sh`, which needs
`qsb` from Qt Shader Tools (`qt6-shadertools` on Arch).

## Translations

English, Chinese (simplified), Czech, Esperanto, French, German, Japanese, Polish, Portuguese and Spanish. Except for English and Czech
no native speaker has checked them yet, so corrections are welcome: edit the file of your language in
`po/`, run `./build-translations.sh` (it needs gettext) and open a pull request. The script also says
how to start a new language.

## Support

If you like it, you can [buy me a coffee on Ko-fi](https://ko-fi.com/bumprdlik). The widget stays free either way.

## License

GPL-2.0-or-later, see [LICENSE](LICENSE).
