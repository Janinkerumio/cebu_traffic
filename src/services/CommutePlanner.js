import { CommuteRule, JeepneyRule } from '../enums/index.js'
import { CommutePlan } from '../models/CommutePlan.js'
import { Geo } from '../utils/Geo.js'
import { RideTimer } from './CommutePlanner/RideTimer.js'

const { WALK_SPEED_MPS, WALK_DETOUR, WAIT_SECONDS, TRANSFER_METERS, MAX_PLANS } = CommuteRule

// Finds jeepney trips: one jeepney, or two with a short walk between them.
export class CommutePlanner {
  // speed: the trip's estimate of jeepney speed, in m/s, for roads without traffic data.
  // traffic: a TrafficGrid with the traffic on each road, or null.
  plan(routes, start, end, speed, traffic = null) {
    const timer = new RideTimer(traffic, speed)
    const boards = this.#stopsNear(routes, start)
    const alights = this.#stopsNear(routes, end)
    const options = [
      ...this.#direct(boards, alights, timer),
      ...this.#withTransfer(boards, alights, timer),
    ].sort((a, b) => a.seconds - b.seconds)

    const seen = new Set()
    return options
      .filter(({ key }) => !seen.has(key) && seen.add(key))
      .slice(0, MAX_PLANS)
      .map((option) => this.#build(option, start, end, timer))
  }

  walkSeconds(from, to) {
    return this.#walkTime(Geo.distance(from, to))
  }

  // For each route, the stops within walking distance of a place.
  #stopsNear(routes, position) {
    const near = new Map()
    for (const route of routes) {
      const stops = route.stopsNear(position, JeepneyRule.WALK_METERS)
      if (stops.length > 0) near.set(route, stops)
    }
    return near
  }

  // Only stops in riding order count: the jeepney must reach the boarding stop first.
  #direct(boards, alights, timer) {
    const options = []
    for (const [route, starts] of boards) {
      const ends = alights.get(route)
      if (!ends) continue
      for (const board of starts) {
        for (const alight of ends.filter(({ stop }) => stop.index > board.stop.index)) {
          const rides = [{ route, board: board.stop, alight: alight.stop }]
          options.push(this.#score(rides, [board.meters, alight.meters], timer))
        }
      }
    }
    return options
  }

  #withTransfer(boards, alights, timer) {
    const options = []
    for (const [first, starts] of boards) {
      for (const [second, ends] of alights) {
        // The same jeepney the other way round is no transfer worth suggesting.
        if (first.label === second.label || alights.has(first) || boards.has(second)) continue
        for (const [from, to, walk] of this.#transfers(first, second)) {
          const board = this.#closest(starts.filter(({ stop }) => stop.index < from.index))
          const alight = this.#closest(ends.filter(({ stop }) => stop.index > to.index))
          if (!board || !alight) continue
          const rides = [
            { route: first, board: board.stop, alight: from },
            { route: second, board: to, alight: alight.stop },
          ]
          options.push(this.#score(rides, [board.meters, walk, alight.meters], timer))
        }
      }
    }
    return options
  }

  // Pairs of stops, one on each route, close enough to walk between.
  #transfers(first, second) {
    const pairs = []
    for (const from of first.stops) {
      for (const to of second.stops) {
        const meters = Geo.distance(from.position, to.position)
        if (meters <= TRANSFER_METERS) pairs.push([from, to, meters])
      }
    }
    return pairs
  }

  #closest(stops) {
    return stops.toSorted((a, b) => a.meters - b.meters)[0]
  }

  #score(rides, walks, timer) {
    const riding = rides.reduce((total, ride) => total + timer.ride(ride).seconds + WAIT_SECONDS, 0)
    const walking = walks.reduce((total, meters) => total + this.#walkTime(meters), 0)
    // The same jeepneys count once, even when a line is mapped twice or both ways.
    return { rides, walks, seconds: riding + walking, key: rides.map(({ route }) => route.label).join('>') }
  }

  #rideMeters({ alight, board }) {
    return alight.meters - board.meters
  }

  #walkTime(meters) {
    return (meters * WALK_DETOUR) / WALK_SPEED_MPS
  }

  // Turns a scored option into legs with their lines, for the list and the map.
  #build({ rides, walks }, start, end, timer) {
    const points = [start, ...rides.flatMap(({ board, alight }) => [board.position, alight.position]), end]
    const legs = []
    walks.forEach((meters, index) => {
      legs.push({
        kind: 'walk',
        coordinates: [points[index * 2], points[index * 2 + 1]],
        meters: meters * WALK_DETOUR,
        seconds: this.#walkTime(meters),
      })
      const ride = rides[index]
      if (!ride) return
      const { seconds, level } = timer.ride(ride)
      legs.push({
        kind: 'ride',
        ...ride,
        coordinates: ride.route.rideBetween(ride.board, ride.alight),
        meters: this.#rideMeters(ride),
        seconds: seconds + WAIT_SECONDS,
        trafficLevel: level,
      })
    })
    return new CommutePlan(legs)
  }
}
