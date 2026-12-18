import { Component } from '../../../core/components/common/Component.js'
import { TruckEvent, TruckMessage } from '../enums/index.js'

// Under the drive routes: a switch for truck drivers, the truck-ban status, and whether
// the selected route runs into a ban.
export class TruckBanCard extends Component {
  render() {
    return `
      <section aria-label="Truck ban" class="mt-3 mb-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
        <label class="flex cursor-pointer items-center gap-2 font-medium text-slate-800">
          <input type="checkbox" data-truck class="size-4 cursor-pointer accent-blue-700" />
          <svg viewBox="0 0 24 24" class="size-5 fill-none stroke-current stroke-2 text-slate-600" aria-hidden="true"><path d="M2 6h12v10H2zM14 10h4l4 4v2h-8M6 19a2 2 0 1 0 0-.1M18 19a2 2 0 1 0 0-.1" /></svg>
          ${TruckMessage.TOGGLE}
        </label>
        <div data-details hidden class="mt-2 space-y-1">
          <p data-status role="status" class="font-semibold text-slate-800 data-banned:text-red-700"></p>
          <p data-trip class="text-slate-700 empty:hidden data-clash:font-medium data-clash:text-amber-800"></p>
          <p class="text-xs text-slate-500">${TruckMessage.HOURS}</p>
          <p data-note class="text-xs text-slate-500 empty:hidden"></p>
        </div>
      </section>
    `
  }

  onMount() {
    this.find('[data-truck]').addEventListener('change', ({ target }) => {
      this.emit(TruckEvent.TRUCK_TOGGLE, target.checked)
    })
  }

  setTruck(isTruck) {
    this.find('[data-truck]').checked = isTruck
    this.find('[data-details]').hidden = !isTruck
  }

  // isBanned: a ban is on now, which colours the text.
  showStatus(text, { isBanned = false } = {}) {
    const status = this.find('[data-status]')
    status.textContent = text
    status.toggleAttribute('data-banned', isBanned)
  }

  // isClash: the trip runs into a ban.
  showTrip(text, { isClash = false } = {}) {
    const trip = this.find('[data-trip]')
    trip.textContent = text
    trip.toggleAttribute('data-clash', isClash)
  }

  showNote(text) {
    this.find('[data-note]').textContent = text
  }
}
