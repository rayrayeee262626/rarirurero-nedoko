export const WIDTH = 600
export const HEIGHT = 480
const TAU = Math.PI * 2
const EPS = 1e-7

export function mass(points) {
  let twiceArea = 0
  let x = 0
  let y = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    const cross = a.x * b.y - a.y * b.x
    twiceArea += cross
    x += (a.x + b.x) * cross
    y += (a.y + b.y) * cross
  }
  if (Math.abs(twiceArea) < EPS) throw new RangeError('Polygon has no area')
  return {area: Math.abs(twiceArea) / 2, center: {x: x / (3 * twiceArea), y: y / (3 * twiceArea)}}
}

export function nearestBoundary(point, points) {
  let nearest
  let best = Infinity
  points.forEach((a, index) => {
    const b = points[(index + 1) % points.length]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const t = Math.max(0, Math.min(1, ((point.x-a.x)*dx + (point.y-a.y)*dy) / (dx*dx + dy*dy)))
    const candidate = {x: a.x + dx*t, y: a.y + dy*t}
    const distance = (point.x-candidate.x)**2 + (point.y-candidate.y)**2
    if (distance < best) {
      best = distance
      nearest = candidate
    }
  })
  return {point: nearest, distance: Math.sqrt(best)}
}

export function contains(point, points) {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i]
    const b = points[j]
    if ((a.y > point.y) !== (b.y > point.y)
        && point.x < (b.x-a.x) * (point.y-a.y) / (b.y-a.y) + a.x) inside = !inside
  }
  return inside || nearestBoundary(point, points).distance < EPS
}

export function constrain(point, points) {
  return contains(point, points) ? point : nearestBoundary(point, points).point
}

const bounds = points => ({
  minX: Math.min(...points.map(p => p.x)), maxX: Math.max(...points.map(p => p.x)),
  minY: Math.min(...points.map(p => p.y)), maxY: Math.max(...points.map(p => p.y)),
})
const turn = (a,b,c) => (b.x-a.x)*(c.y-b.y) - (b.y-a.y)*(c.x-b.x)

// A pyramid's facets meet inside the silhouette only if the apex can see every edge.
export function canFormPyramid(points, center) {
  return points.every((a,i) => turn(a,points[(i+1)%points.length],center) > EPS)
}

function draft(level, between, random) {
  if (level === 0) {
    const type = Math.floor(random()*3)
    const top = [between(-1,-.57), between(-1,-.78)]
    const right = [between(.4,1), between(-1,-.72)]
    const bottom = [between(.78,1.15), between(.68,1)]
    const left = [between(-1.12,-.7), type === 1 ? bottom[1] : between(.36,1)]
    return type === 0 ? [[between(-.78,.78), -1], bottom, left] : [top, right, bottom, left]
  }
  const count = level === 1 ? Math.floor(between(5,8)) : Math.floor(between(8,12))
  const notch = Math.floor(random()*count)
  return Array.from({length: count}, (_, i) => {
    const angle = TAU*(i+between(-.21,.21))/count
    const r = level === 2 && i === notch ? between(.28,.48) : between(.69,1.16)
    return [r*Math.cos(angle), r*Math.sin(angle)]
  })
}

export function generate(level, random = Math.random) {
  const between = (a,b) => a + (b-a)*random()
  for (let attempt = 0; attempt < 150; attempt++) {
    const angle = between(0, TAU)
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const width = between(.83,1.18)
    const points = draft(level, between, random).map(([x,y]) => ({x: x*width*cos-y*sin, y: x*width*sin+y*cos}))
    const {area, center} = mass(points)
    const {minX,maxX,minY,maxY} = bounds(points)
    const w = maxX-minX
    const h = maxY-minY
    if (area/(w*h) < .33 || Math.min(w,h)/Math.max(w,h) < .48
      || !canFormPyramid(points, center) || nearestBoundary(center, points).distance < .13) continue
    if (level === 2 && !points.some((p,i) => turn(p,points[(i+1)%points.length],points[(i+2)%points.length]) < 0)) continue
    const scale = Math.min(Math.sqrt(between(54000,61000)/area), 438/w, 322/h)
    if (area*scale**2 < 45000) continue
    const ox = WIDTH/2 + between(-15,15) - (minX+maxX)*scale/2
    const oy = HEIGHT/2 + between(-12,12) - (minY+maxY)*scale/2
    const fitted = points.map(p => ({x:p.x*scale+ox, y:p.y*scale+oy}))
    const info = mass(fitted)
    return {points:fitted, ...info, start: initialPoint(fitted, info.center, between)}
  }
  const fallback = [
    [[111,328],[308,88],[472,347]],
    [[105,171],[230,91],[438,133],[483,220],[364,371],[166,344]],
    [[110,150],[237,88],[316,151],[434,112],[487,251],[383,350],[277,381],[240,291],[131,331]],
  ][level].map(([x,y]) => ({x,y}))
  const info = mass(fallback)
  return {points: fallback, ...info, start: initialPoint(fallback, info.center, between)}
}

function initialPoint(points, center, between) {
  for (let i=0; i<35; i++) {
    const angle = between(0,TAU)
    const d = between(48,100)
    const p = {x:center.x + Math.cos(angle)*d, y:center.y + Math.sin(angle)*d}
    if (contains(p, points) && nearestBoundary(p, points).distance > 14) return p
  }
  return {x: (center.x*7 + points[0].x)/8, y: (center.y*7 + points[0].y)/8}
}

export function score(answer, center, area) {
  if (area <= 0) throw new RangeError('Expected a positive area')
  const distance = Math.hypot(answer.x-center.x, answer.y-center.y)
  // d = miss distance / sqrt(area). Award 100 × max(0, 1 − d / .58)^1.65.
  return Math.round(100 * Math.max(0, 1-distance/(.58*Math.sqrt(area)))**1.65)
}
