const directions = [
  "N",
  "NNE",
  "NE",
  "ENE",
  "E",
  "ESE",
  "SE",
  "SSE",
  "S",
  "SSW",
  "SW",
  "WSW",
  "W",
  "WNW",
  "NW",
  "NNW",
]

export function compassDirection(degrees: number) {
  return directions[Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16]
}
