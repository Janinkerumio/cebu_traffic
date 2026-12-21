# Changelog

## Unreleased (2.0)

### Drive mode
- Turn-by-turn guidance: a Start button under the drive routes; the next turn, its distance and the turn after it at the top; time and distance left, arrival time and every step at the bottom.
- Starting from your location, your GPS moves you through the steps and the map follows you. It shows when you are off the route and when you have arrived, and has Re-centre after you move the map by hand.
- Starting from a chosen place, the steps are gone through with back and next buttons.
- Follow-me camera: while driving, the map turns to face the road ahead, tilts, and keeps you low on the screen so more of the way ahead shows. The location dot gets an arrow. A button switches to north up, and the choice is remembered. Moving, turning or tilting the map by hand pauses it until Re-centre; the locate button re-centres too. Exit goes back to a north-up overview.
- Automatic rerouting: off the route for 5 seconds, a new route is found from where you are, setting off the way you are going. A rough GPS fix (over 50 m) does not count, a short detour back onto the route does nothing, and tries are at least 15 seconds apart.
- Live arrival time and faster-route offers: every 2 minutes, the rest of the route is checked against live traffic (TomTom rebuilds the same path from its points), which updates the time left and the arrival time. When TomTom finds a route at least 2 minutes and 10% faster, it shows beside yours with Switch and Keep route; unanswered, the offer goes away after 20 seconds, and a route turned down is not offered again that drive. Tapping the offered route on the map also switches.
- Voice prompts, with the browser's own speech: the first step as you start, each turn about 400 m before ("In 400 metres, turn right onto I. Villa") and again as it comes (with the next turn when it follows straight after), arriving, rerouting and faster routes. A voice button steps through all prompts, turns only and off, and the choice is remembered. Not spoken when looking through the steps.
- The screen stays on while driving (Screen Wake Lock API), taken again whenever the page shows after being hidden, and let go on Exit. Where the browser can't keep it on, a note says so.
- Speed and speed limit: while driving, your speed shows beside the posted limit (from TomTom's route sections), and turns red when more than 5 km/h over. The voice says "Speed limit 40" when you go over (in turns-only mode too, at most every 30 seconds), and "Speed limit 40 ahead" about 200 m before a lower limit when you are going faster than it. The speed comes from the device, or from two GPS positions where it doesn't give one; a jump faster than 200 km/h is ignored.
- Lane guidance: where TomTom knows the lanes at a junction (still few in Cebu), they show under the next turn from 500 m before it, the ones to use bright and the rest faded, and the early voice prompt adds which ("Use the right lane"). Road numbers such as "/841" are no longer read aloud.
- Incidents ahead: while driving, TomTom incidents are downloaded every 5 minutes and placed along the route. Only those on the route and going its way count, so a jam on the other side of the road doesn't. The nearest within 1.5 km shows under the next turn (for example "Road closed · 600 m ahead · +10 min"), and is said once from 800 m in every voice mode but off.

### Truck ban
- A "Truck over 4,500 kg" switch at the top of the drive routes, remembered on this device.
- It shows whether Cebu's truck ban is on now and when it comes next. The ban follows Cebu Province EO 28 (May 2026): Monday to Saturday, 6–8 AM and 5–7 PM, in Philippine time on any device.
- It says whether the selected route runs into a ban when leaving now, and when to leave instead.
- Sundays and national holidays have no ban. Holidays come from Nager.Date (`VITE_HOLIDAYS_URL`). Local holidays are not known.
- While driving with the switch on, a line under the next turn warns of the ban, and is said once:
  - "Truck ban from 5:00 PM, before you arrive" when the live arrival time runs into a ban.
  - "Truck ban starts in 8 minutes" in the last 10 minutes before it.
  - "Truck ban now, until 7:00 PM", in red, while it is on.
  The alerts are said in "turns only" voice mode too.
- A v2 feature in `src/v2/truck`, installed beside drive mode. Drive mode now passes on its guidance events (start, progress, stop) and lets other features add a line and a spoken alert: `showAlert` and `sayAlert`.

### Structure
- v1 is at `/` and v2 at `/v2/`, as two Vite pages (`index.html` and `v2/index.html`).
- Code both versions use is in `src/core`. Drive mode is a v2 feature in `src/v2/drive`, which the core `App` takes as `features`. Entry files are `src/v1/main.js` and `src/v2/main.js`.

### TomTom Orbis
- All TomTom calls (routing, traffic flow tiles, incidents, search, place details and satellite) use the TomTom Orbis APIs instead of the legacy TomTom Maps APIs. Both v1 and v2 use them.
- Each request sends its Orbis `apiVersion`: 2 for routing, traffic and satellite, 1 for search.
- Routes: `routeType=fast` and `traffic=live`. Turn-by-turn steps need `guidanceVersion=2` and `instructionPhonetics`. The time lost to traffic comes from `trafficDelayInSeconds`, because Orbis dropped `computeTravelTimeFor`. Orbis steps give the turn's point rather than its index; the app finds the index. Orbis has no combined "…, then …" message, so drive mode builds it.
- Incidents: the fields to return go in the `Attributes` header and the language in `Accept-Language`. Categories are words such as `roadClosed`. Delay and length are `delayInSeconds` and `lengthInMeters`.
- Traffic flow: raster tiles use the `light` style. Vector tiles give `relative_speed` in place of `traffic_level`.

### Fewer TomTom credits
- Traffic and incidents refresh every 10 minutes instead of 5, and still not in hidden tabs.
- Traffic tiles stop at zoom 15. Closer in, the map enlarges them instead of downloading more.
- Tile addresses change once per refresh period, not on every request, so a page opened again reuses tiles.
- The map and drive mode share one incidents download.
- The last 50 searches and place details are remembered, so repeats cost nothing.
- Search waits for a 0.5 s pause in typing, and drive mode checks traffic every 3 minutes instead of 2.

### Messages
- Errors are explained in plain words, such as "Search isn't working right now. Please try again in a moment.", or with a note to check the connection when offline. Technical details (TomTom status, missing `.env` values) go only to the browser console.

### Backup providers
- When TomTom search or place details fail (for example, when credits run out), the app uses Photon, a free OpenStreetMap search, instead. Photon has addresses but no phone numbers or websites.
- A provider that fails is skipped for 10 minutes, then tried first again, so TomTom comes back by itself once its credits return.
- When TomTom's traffic picture tiles fail, the map draws the same speed colours from TomTom's vector traffic tiles.
- When TomTom refuses satellite tiles, the satellite map says "Satellite photos aren't available right now. Try another map type." Mapbox satellite was tried and removed: Mapbox needs a paid licence for driving apps.
- When TomTom routing fails, routes come from openrouteservice (free OpenStreetMap routing, needs a free key). These routes know the roads but not today's traffic: cards say "Traffic unknown", and the panel says "Live traffic isn't available right now, so these times are for normal driving." Drive mode guides on them turn by turn, without lanes or speed limits. Live faster-route checks while driving stay TomTom-only.
- Mapbox Directions was considered and not used: Mapbox needs a paid licence for driving apps.
- New optional `.env` values: `VITE_PHOTON_SEARCH_URL`, `VITE_PHOTON_REVERSE_URL`, `VITE_ORS_DIRECTIONS_URL` and `VITE_ORS_KEY`.

### Fixed
- Pressing Enter in a search box with nothing highlighted chose "Choose on map" instead of the first place found.

## 1.0.0 — 2026-12-18

The first full version: a live traffic and public transport map of Cebu.

### Map
- MapLibre map limited to Cebu. Everything outside the province, Cebu City, Mandaue and Lapu-Lapu is covered, and search, pins and GPS only accept places in Cebu.
- Map types: Default, Satellite, Streets and Dark.
- Live TomTom traffic, drawn as moving traffic lines, with a colour key.
- Incidents on the map and in a card that folds away, plus the five worst jams.
- Places by type, with a card for each place that has "Directions" and "Start here" buttons.
- 3D buildings.
- Large map buttons for my location, zoom and the compass.

### Directions
- Drive: up to several routes, ordered by live traffic, with an animated route line.
- Commute: jeepney trips with up to one transfer and up to 8 plans. Each ride's time uses live traffic on that jeepney's own road.
- The starting point can be your location, a search result, a dragged pin, or a spot chosen on the map. The destination can also be chosen on the map.
- Place search with suggestions and a spinner while it looks.
- The panel folds to show only the start and destination.

### Data
- Jeepney routes merged from OpenStreetMap, Lugar Lang, Cebu Jeepney Routes (weebly), Lugar.ph and DOTC: `npm run data:jeepneys`.
- Cebu outline from OpenStreetMap: `npm run data:area`.

### Known limits
- Commute plans don't include trips with two transfers.
- Cebu Jeepney Routes maps are CC BY-NC 3.0, and Lugar Lang's snapped lines used a non-commercial routing server, so the jeepney data is for non-commercial use only.
