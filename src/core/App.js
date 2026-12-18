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

// Creates the main objects and connects them.
export class App {
  #root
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

  constructor(root) {
    this.#root = root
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

    this.#map.setPanels({ bottom: this.#directions.element, top: this.#incidents.element })
    this.#map.setRegion(this.#region)

    const { missing } = this.#environment
    if (missing.length > 0) {
      this.#notice.show(`${Message.MISSING_ENV} ${missing.join(', ')}`)
      return
    }
    this.#createControllers().forEach((controller) => controller.start())
  }

  // Layers are drawn in this order: buildings, traffic, places, routes, then the commute.
  #createControllers() {
    const animator = new PulseAnimator(this.#map.instance)
    const trafficService = new TrafficService(this.#environment)
    const traffic = new TrafficController({
      map: this.#map,
      list: this.#incidents,
      search: this.#directions.search,
      notice: this.#notice,
      service: trafficService,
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
      service: new RoutingService(this.#environment),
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
        preferences: new PreferencesService(),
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
        traffic: trafficService,
        trips: routes,
      }),
      // Last, so its cover is drawn over everything else.
      new AreaController({ map: this.#map, region: this.#region }),
    ]
  }
}
