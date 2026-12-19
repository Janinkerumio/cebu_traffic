import '../core/styles/index.css'
import { App } from '../core/App.js'
import { inject } from '@vercel/analytics'

// Version 1, at /: live traffic, routes and commuting, without drive mode.
inject()
new App(document.querySelector('#app')).start()
