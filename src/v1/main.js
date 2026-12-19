import '../core/styles/index.css'
import { App } from '../core/App.js'
import { injectSpeedInsights } from '@vercel/speed-insights'

// Version 1, at /: live traffic, routes and commuting, without drive mode.
injectSpeedInsights()
new App(document.querySelector('#app')).start()
