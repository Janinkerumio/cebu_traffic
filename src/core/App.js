import { AppHeader } from './components/AppHeader.js'
import { IncidentList } from './components/IncidentList.js'
import { DirectionsPanel } from './components/DirectionsPanel.js'
import { MapSidebar } from './components/MapSidebar.js'
import { Notice } from './components/Notice.js'
import { PlaceCard } from './components/PlaceCard.js'
import { TrafficMap } from './components/TrafficMap.js'
import { Environment } from './config/Environment.js'
import { MapOptionsController } from './controllers/MapOptionsController.js'
import { PlaceController } from './controllers/PlaceController.js'
import { AreaController } from './controllers/AreaController.js'
import { CommuteController } from './controllers/CommuteController.js'
import { RouteController } from './controllers/RouteController.js'
import { SearchController } from './controllers/SearchController.js'
import { TrafficController } from './controllers/TrafficController.js'
import { Message } from './enums/index.js'
import { PulseAnimator } from './layers/PulseAnimator.js'
import { LocationService } from './services/LocationService.js'
import { CommutePlanner } from './services/CommutePlanner.js'
import { JeepneyService } from './services/JeepneyService.js'
import { MapStyleService } from './services/MapStyleService.js'
import { PlaceService } from './services/PlaceService.js'
import { PreferencesService } from './services/PreferencesService.js'
import { RegionService } from './services/RegionService.js'
import { RouteAdvisor } from './services/RouteAdvisor.js'
import { RoutingService } from './services/RoutingService.js'
import { SearchService } from './services/SearchService.js'
import { TrafficService } from './services/TrafficService.js'

// Creates the main objects and connects them. This is the whole of v1. Later versions
// pass features, which add their own parts: see #installFeatures.
export class App {
  #root
  #features
  #environment = new Environment()
  #map = new TrafficMap()
  #header = new AppHeader()
  #sidebar = new MapSidebar()
  #notice = new Notice()
  #incidents = new IncidentList()
  #placeCard = new PlaceCard()
  #directions = new DirectionsPanel()
  #region = new RegionService(this.#environment)
  #location = new LocationService(this.#region)

  #preferences = new PreferencesService()
  #routing = new RoutingService(this.#environment)
  #traffic = new TrafficService(this.#environment)

  // features: objects with install(context), as described at #installFeatures.
  constructor(root, { features = [] } = {}) {
    this.#root = root
    this.#features = features
  }

  start() {
    const components = [
      this.#header,
      this.#sidebar,
      this.#map,
      this.#incidents,
      this.#directions,
      this.#placeCard,
      this.#notice,
    ]
    components.forEach((component) => component.mount(this.#root))

    this.#map.setRegion(this.#region)

    const { missing } = this.#environment
    if (missing.length > 0) {
      this.#setPanels()
      console.error(`Missing from .env: ${missing.join(', ')}`)
      this.#notice.show(Message.APP_UNAVAILABLE)
      return
    }
    const controllers = this.#createControllers()
    const routes = controllers.find((controller) => controller instanceof RouteController)
    const features = this.#installFeatures(routes)
    this.#setPanels(features.flatMap(({ panels }) => panels ?? []))
    ;[...controllers, ...features.flatMap(({ controllers = [] }) => controllers)].forEach(
      (controller) => controller.start(),
    )
  }

  // A feature gets the parts it builds on, and gives back what it adds:
  // { controllers, panels: { bottom, top } }, the panels being lists of elements over the map.
  #installFeatures(routes) {
    const context = {
      root: this.#root,
      map: this.#map,
      directions: this.#directions,
      incidents: this.#incidents,
      location: this.#location,
      preferences: this.#preferences,
      routing: this.#routing,
      traffic: this.#traffic,
      routes,
    }
    return this.#features.map((feature) => feature.install(context))
  }

  // The panels over the map, so it keeps things in view around them.
  #setPanels(extra = []) {
    this.#map.setPanels({
      bottom: [this.#directions.element, ...extra.flatMap(({ bottom }) => bottom ?? [])],
      top: [this.#incidents.element, ...extra.flatMap(({ top }) => top ?? [])],
    })
  }

  // Layers are drawn in this order: buildings, traffic, places, routes, then the commute.
  #createControllers() {
    const animator = new PulseAnimator(this.#map.instance)
    const traffic = new TrafficController({
      map: this.#map,
      list: this.#incidents,
      search: this.#directions.search,
      notice: this.#notice,
      service: this.#traffic,
      animator,
    })
    const searchService = new SearchService(this.#environment)
    const places = new PlaceController({
      map: this.#map,
      card: this.#placeCard,
      directions: this.#directions,
      incidents: this.#incidents,
      service: new PlaceService(this.#environment),
    })
    const routes = new RouteController({
      map: this.#map,
      panel: this.#directions,
      incidents: this.#incidents,
      service: this.#routing,
      advisor: new RouteAdvisor(),
      location: this.#location,
      animator,
    })
    return [
      new MapOptionsController({
        map: this.#map,
        header: this.#header,
        sidebar: this.#sidebar,
        notice: this.#notice,
        styles: new MapStyleService(this.#environment),
        preferences: this.#preferences,
        traffic,
        places,
      }),
      traffic,
      places,
      ...[this.#directions.origin, this.#directions.search].map(
        (search) => new SearchController({ search, service: searchService, location: this.#location, region: this.#region }),
      ),
      routes,
      new CommuteController({
        map: this.#map,
        panel: this.#directions,
        service: new JeepneyService(this.#environment),
        planner: new CommutePlanner(),
        traffic: this.#traffic,
        trips: routes,
      }),
      // Last, so its cover is drawn over everything else.
      new AreaController({ map: this.#map, region: this.#region }),
    ]
  }
}
