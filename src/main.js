import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { createPinia } from 'pinia'
import Highcharts from 'highcharts'
import highchartsMore from 'highcharts/highcharts-more'

// Register highcharts-more once, before any chart exists: charts load async, and
// an axis created before highcharts-more is registered crashes on resize.
highchartsMore(Highcharts)


createApp(App).use(createPinia()).mount('#app')

