import L from "leaflet"
import type { Observation } from "../weather/types"
import { sensorValue } from "../weather/format"
import { compassDirection } from "../weather/wind"

export function windReading(observation: Observation) {
  const speed = observation.measurements.wind_speed_mps
  const degrees = observation.measurements.wind_direction_deg?.value
  if (observation.status === "stale") return { label: "Wind reading out of date" }
  if (
    observation.status !== "ok" ||
    speed?.value == null ||
    !Number.isFinite(speed.value) ||
    speed.value < 0
  )
    return { label: "Wind unavailable" }
  if (speed.value === 0) return { label: "Calm" }
  if (degrees == null || !Number.isFinite(degrees) || degrees < 0 || degrees > 360)
    return { label: "Wind direction unavailable" }
  // Bearings describe the source. Screen y increases southward.
  const radians = (degrees * Math.PI) / 180
  return {
    label: `${sensorValue(speed)} from ${compassDirection(degrees)}`,
    flow: {
      x: -Math.sin(radians),
      y: Math.cos(radians),
      speed: speed.value,
      degrees,
    },
  }
}

type Flow = NonNullable<ReturnType<typeof windReading>["flow"]>

// Draw one tapered trail once, then reuse it at different lengths and opacities.
function trail() {
  const image = document.createElement("canvas")
  image.width = 128
  image.height = 10
  const ctx = image.getContext("2d")!
  const fade = ctx.createLinearGradient(0, 0, 128, 0)
  fade.addColorStop(0, "rgba(255,255,255,0)")
  fade.addColorStop(1, "white")
  ctx.fillStyle = fade
  ctx.beginPath()
  ctx.moveTo(0, 5)
  ctx.lineTo(126, 2)
  ctx.arc(125, 5, 3, -Math.PI / 2, Math.PI / 2)
  ctx.closePath()
  ctx.fill()
  return image
}

export function drawWind(map: L.Map, flow: Flow) {
  const canvas = L.DomUtil.create("canvas", "leaflet-zoom-hide", map.getPane("mapPane"))
  canvas.setAttribute("aria-hidden", "true")
  Object.assign(canvas.style, { position: "absolute", zIndex: "350", pointerEvents: "none" })
  const ctx = canvas.getContext("2d")!
  const sprite = trail()
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  const velocity = Math.min(145, 8 + flow.speed * 9)
  let width = 0,
    height = 0,
    frame = 0,
    last = 0
  let particles: {
    x: number
    y: number
    age: number
    life: number
    scale: number
    opacity: number
  }[] = []
  function seed() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      age: 0,
      life: 1.8 + Math.random() * 2.6,
      scale: 0.65 + Math.random() * 0.7,
      opacity: 0.38 + Math.random() * 0.55,
    }
  }
  function position() {
    L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]))
  }
  function resize() {
    position()
    const size = map.getSize()
    width = size.x
    height = size.y
    canvas.width = width * ratio
    canvas.height = height * ratio
    canvas.style.width = width + "px"
    canvas.style.height = height + "px"
    particles = Array.from({ length: Math.min(1800, Math.ceil((width * height) / 1350)) }, () => {
      const particle = seed()
      particle.age = Math.random() * particle.life
      return particle
    })
  }
  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    if (!width || !height || now - last < 30) return
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now
    ctx.resetTransform()
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const p of particles) {
      p.age += dt
      if (p.age > p.life) Object.assign(p, seed())
      const distance = velocity * p.scale * dt
      p.x = (p.x + flow.x * distance + width) % width
      p.y = (p.y + flow.y * distance + height) % height
      const length = (10 + velocity * 0.47) * p.scale
      ctx.globalAlpha = p.opacity * Math.min(1, p.age * 2, (p.life - p.age) * 2)
      ctx.setTransform(
        flow.x * ratio,
        flow.y * ratio,
        -flow.y * ratio,
        flow.x * ratio,
        p.x * ratio,
        p.y * ratio
      )
      ctx.drawImage(sprite, -length, -1.6, length, 3.2)
    }
  }
  resize()
  map.on("move", position).on("resize", resize)
  frame = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(frame)
    map.off("move", position).off("resize", resize)
    canvas.remove()
  }
}
