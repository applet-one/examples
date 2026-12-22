import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import './style.css'
import { cities, locations } from './cities'
import { palettes } from './tree'
import { world } from './world'

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const icons: Record<string, string> = {
  London:
    'M3 21h18M8 21V9l4-6 4 6v12M7 9h10M12 1v2m-4 13h8m-6 2v3m4-3v3 M4 21v-7l4 2 M20 21v-7l-4 2 M14 12.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  'New York': 'M2 21h20M4 20V10h5v11m0-11V6h6v15m0-8h5v8M11 6V4h2v2m-1-2V1m0 8v2m0 3v1m-6-2v1m12 2v1',
  Berlin: 'M2 21h20M4 18V10m3 8V10m3 8V10m4 8V10m3 8V10m3 8V10M2 9h20V6H2zM7 6V4h10v2m-5-2V1M1 19h22',
  full: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  exit: 'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
  reset: 'M4 11a8 8 0 1 1 1.8 6M4 5v6h6',
  Snow: 'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3.3 7l17.4 10M4 11l4-1-1-4m10 12-1-4 4-1M3.3 17l17.4-10M4 13l4 1-1 4m10-12-1 4 4 1',
  Decorate: 'M9 7V4h6v3m-3-3V2m8 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0M5 12q7 6 14 0m-14 4q7 6 14 0',
  up: 'M6 14l6-6 6 6',
  check: 'm5 12 4 4L19 6',
  bulb: 'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 20h4m-3 2h2m-1-5v-6m-2-2 2 2 2-2',
}
const icon = (name: string) =>
  `<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${icons[name]}"/></svg>`

const canvas = document.querySelector('canvas')!
if (!canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })) {
  $('#unavailable').hidden = false
  throw new Error('WebGL 2 unavailable')
}
const ui = world(canvas)
let city = 1,
  on = true,
  transition = 0
function button(el: HTMLElement, name: string, label: string) {
  el.innerHTML = icon(name)
  el.title = label
  el.setAttribute('aria-label', label)
}
button($('#full'), 'full', 'Enter fullscreen')
$('#reset').innerHTML = icon('reset')
if (!document.fullscreenEnabled) $('#full').hidden = true
$('#full').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
document.onfullscreenchange = () =>
  button(
    $('#full'),
    document.fullscreenElement ? 'exit' : 'full',
    document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen',
  )
$('#reset').onclick = ui.reset
const tabs = cities.map((name, i) => {
  const b = document.createElement('button')
  b.innerHTML = icon(name) + name
  b.setAttribute('aria-pressed', String(i === city))
  $('nav').append(b)
  b.onclick = () => {
    if (city === i) return
    tabs[city].setAttribute('aria-pressed', 'false')
    city = i
    b.setAttribute('aria-pressed', 'true')
    clearTimeout(transition)
    $('.veil').classList.add('visible')
    transition = window.setTimeout(() => {
      ui.switchCity(city)
      $('.location').textContent = locations[city]
      requestAnimationFrame(() => requestAnimationFrame(() => $('.veil').classList.remove('visible')))
    }, 300)
  }
  return b
})
function lightLabel() {
  $('#lights').innerHTML = icon('bulb') + (on ? 'Turn off lights' : 'Light up Christmas')
  $('#lights').classList.toggle('dark', !on)
}
lightLabel()
$('#lights').onclick = () => {
  on = !on
  ui.lights(on)
  lightLabel()
}
function close() {
  document.querySelectorAll<HTMLElement>('.menu').forEach((m) => {
    m.hidden = true
    m.previousElementSibling!.setAttribute('aria-expanded', 'false')
  })
}
function setting(id: string, label: string, items: string[], value: number, update: (i: number) => void) {
  const b = $(id),
    menu = b.nextElementSibling as HTMLElement
  b.innerHTML = icon(label) + label + icon('up')
  const list = items.map((name, i) => {
    const el = document.createElement('button')
    el.innerHTML = (id === '#decor' ? `<i class="swatch s${i}"></i>` : '') + name + icon('check')
    el.setAttribute('aria-pressed', String(i === value))
    menu.append(el)
    el.onclick = () => {
      list[value].setAttribute('aria-pressed', 'false')
      value = i
      el.setAttribute('aria-pressed', 'true')
      update(i)
      close()
      b.focus()
    }
    return el
  })
  b.onclick = () => {
    const show = menu.hidden
    close()
    menu.hidden = !show
    b.setAttribute('aria-expanded', String(show))
  }
}
setting('#snow', 'Snow', ['No snow', 'Gentle snow', 'Snowstorm'], 1, ui.snow)
setting(
  '#decor',
  'Decorate',
  palettes.map((p) => p.name),
  0,
  ui.style,
)
document.addEventListener('pointerdown', (e) => {
  if (!(e.target as Element).closest('.setting')) close()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelector<HTMLElement>('[aria-expanded=true]')?.focus()
    close()
  }
})
