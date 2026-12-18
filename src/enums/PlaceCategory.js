import attraction from '@mapbox/maki/icons/attraction.svg?raw'
import bank from '@mapbox/maki/icons/bank.svg?raw'
import bus from '@mapbox/maki/icons/bus.svg?raw'
import cafe from '@mapbox/maki/icons/cafe.svg?raw'
import commercial from '@mapbox/maki/icons/commercial.svg?raw'
import fuel from '@mapbox/maki/icons/fuel.svg?raw'
import hospital from '@mapbox/maki/icons/hospital.svg?raw'
import lodging from '@mapbox/maki/icons/lodging.svg?raw'
import parking from '@mapbox/maki/icons/parking.svg?raw'
import worship from '@mapbox/maki/icons/place-of-worship.svg?raw'
import restaurant from '@mapbox/maki/icons/restaurant.svg?raw'
import school from '@mapbox/maki/icons/school.svg?raw'
import shop from '@mapbox/maki/icons/shop.svg?raw'

// Groups the map's place classes into categories people recognise.
export class PlaceCategory {
  static FOOD = new PlaceCategory('food', 'Restaurants', '#c2410c', restaurant, ['restaurant', 'fast_food', 'ice_cream', 'bar', 'beer'])
  static CAFE = new PlaceCategory('cafe', 'Cafés & bakeries', '#92400e', cafe, ['cafe', 'bakery'])
  static SHOPPING = new PlaceCategory('shopping', 'Shopping', '#1d4ed8', shop, ['shop', 'grocery', 'clothing_store', 'alcohol_shop', 'butcher'])
  static HOTEL = new PlaceCategory('hotel', 'Hotels', '#be185d', lodging, ['lodging'])
  static FUEL = new PlaceCategory('fuel', 'Gas stations', '#0f766e', fuel, ['fuel'])
  static HEALTH = new PlaceCategory('health', 'Health', '#b91c1c', hospital, ['hospital', 'pharmacy', 'doctors', 'dentist', 'veterinary'])
  static BANK = new PlaceCategory('bank', 'Banks & ATMs', '#4d7c0f', bank, ['bank', 'atm'])
  static TRANSPORT = new PlaceCategory('transport', 'Bus & ferry', '#0369a1', bus, ['bus', 'ferry_terminal'])
  static PARKING = new PlaceCategory('parking', 'Parking', '#475569', parking, ['parking', 'motorcycle_parking'])
  static PUBLIC = new PlaceCategory('public', 'Schools & public', '#6d28d9', school, ['school', 'college', 'library', 'town_hall', 'police', 'fire_station', 'post'])
  static LEISURE = new PlaceCategory('leisure', 'Things to do', '#15803d', attraction, ['park', 'garden', 'museum', 'attraction', 'theatre', 'cinema', 'zoo', 'art_gallery', 'castle', 'monument', 'sports_centre', 'playground', 'golf', 'stadium'])
  static WORSHIP = new PlaceCategory('worship', 'Churches', '#57534e', worship, ['place_of_worship', 'cemetery'])
  static SERVICES = new PlaceCategory('services', 'Offices & services', '#334155', commercial, ['office', 'laundry', 'hairdresser', 'car', 'motor', 'bicycle'])

  constructor(id, label, color, icon, classes) {
    this.id = id
    this.label = label
    this.color = color
    // Drop the XML header, so the icon can also be placed directly in HTML.
    this.icon = icon.slice(icon.indexOf('<svg'))
    this.classes = classes
    this.imageId = `place-${id}`
    Object.freeze(this)
  }

  static get all() {
    return Object.values(PlaceCategory)
  }

  static fromClass(name) {
    return PlaceCategory.all.find(({ classes }) => classes.includes(name))
  }
}
