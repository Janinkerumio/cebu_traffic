# Roadmap

## 2.0 — Drive mode

v1 can plan a drive, but you can't follow it. v2 adds a drive mode that guides you along the way, like Waze and Google Maps do.

### Core
1. ✅ **Turn-by-turn guidance.** Ask the TomTom Routing API for guidance instructions (`instructionsType=text`; the newer Orbis API uses `guidance=instructions`). Show the next turn, the distance to it, and the turn after it.
2. ✅ **Follow-me camera.** Follow the GPS position with `watchPosition`, keep the map turned to the direction of travel and tilted, and let the driver switch back to north-up.
3. ✅ **Off-route rerouting.** When the position is more than about 40 m off the route for a few seconds, ask for a new route from where the driver is.
4. ✅ **Live ETA and traffic rerouting.** Recheck the route every few minutes with live traffic. Offer a faster route when one saves enough time.
5. ✅ **Voice prompts.** Read the instructions aloud with the browser's Web Speech API (`speechSynthesis`). Add mute and "fewer prompts" settings.
6. ✅ **Screen stays on.** Use the Screen Wake Lock API while driving.

### Alerts
7. ✅ **Speed and speed limit.** Show the current speed beside the limit, and warn when it is over. Speed limits come from TomTom route sections (`sectionType=speedLimit`), which may need an extended-guidance key. (It works with the current key.)
8. ✅ **Lane guidance.** Show the lanes to use at junctions, from TomTom `sectionType=lanes`.
9. ✅ **Incidents ahead.** Warn about the TomTom incidents (jams, closures, roadwork) that lie on the route ahead.
10. ✅ **Cebu rules.** Show the truck-ban hours (Provincial EO 28, 2026: 6–8 am and 5–7 pm for vehicles over 4,500 kg), and warn a truck driver when a route runs into them.

### Later
- Driver reports (jam, flood, accident), like Waze. This needs a back end and moderation.
- Fuel stations, parking and EV chargers along the route.
- An installable PWA with offline map tiles for Cebu.

### Options checked
- **Ferrostar** (Stadia Maps, BSD): an open-source navigation SDK with web components. It works with Valhalla-style routing, so it would need its own routing server or an adapter for TomTom.
- **MapLibre Navigation** SDKs: Android and iOS only.
- **GraphHopper Maps**: an experimental in-browser navigation branch. A useful reference, but not MapLibre.
- **Pattern used by small MapLibre web apps:** MapLibre GL JS, an OSRM or Valhalla router, and a heading-locked camera. This fits the current app, which already uses TomTom routing.
