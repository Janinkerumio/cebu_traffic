import { Component } from '../common/Component.js'

// Explains the traffic colours.
export class InfoPanel extends Component {
  render() {
    return `
      <div class="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
        <div class="h-2 rounded-full bg-linear-to-r from-red-600 via-yellow-400 to-green-500"></div>
        <div class="mt-1 flex justify-between"><span>Slow</span><span>Free-flowing</span></div>
      </div>
    `
  }
}
