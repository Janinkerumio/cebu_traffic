# Changelog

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
