import '../core/styles/index.css'
import { App } from '../core/App.js'
import { Environment } from '../core/config/Environment.js'
import { DriveMode } from './drive/DriveMode.js'
import { TruckBan } from './truck/TruckBan.js'
import { injectSpeedInsights } from '@vercel/speed-insights'

// Version 2, at /v2/: version 1 plus drive mode and the truck ban.
injectSpeedInsights()
const { holidaysUrl } = new Environment()
const drive = new DriveMode()
new App(document.querySelector('#app'), {
  features: [drive, new TruckBan({ holidaysUrl, drive })],
}).start()
