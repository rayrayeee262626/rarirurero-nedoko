import {WIDTH, HEIGHT} from './geometry.js'
import {REVEAL_SECONDS} from './timing.js'

export const REST_ELEVATION = Math.asin(.68)
const TOP_ELEVATION = Math.PI/2

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
export const ease = value => {
  const t = clamp(value)
  return t*t*(3-2*t)
}

const cross = (a,b,c) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
const palette = ['#fff0be','#f5d38a','#e4b36c','#cb914e','#a7763e']
const entries = palette.map((color,index) => ({color,index}))

export function sandFaces(points, center) {
  return points.map((a,index) => {
    const b = points[(index+1)%points.length]
    const area = cross(a,b,center)
    const nx = b.y-a.y
    const ny = a.x-b.x
    return {a,b,area,nx,ny}
  })
}

export function surfaceHeight(point, faces, center) {
  for (const {a,b,area} of faces) {
    const h = cross(a,b,point)/area
    if (h >= -1e-7 && cross(b,center,point)/area >= -1e-7 && cross(center,a,point)/area >= -1e-7) return clamp(h)
  }
  return 0
}

function sample(faces, center, total) {
  let pick = Math.random()*total
  const face = faces.find(({area}) => (pick -= area) <= 0) ?? faces.at(-1)
  const t = Math.random()
  const r = Math.sqrt(Math.random())
  const x = center.x + r*(face.a.x*(1-t)+face.b.x*t-center.x)
  const y = center.y + r*(face.a.y*(1-t)+face.b.y*t-center.y)
  return {x,y,h:1-r}
}

export class Sand {
  constructor({points, center, area}) {
    this.center = center
    this.faces = sandFaces(points,center)
    const back = Math.min(...points.map(point => point.y))
    this.height = Math.max(Math.sqrt(area)*.49,(center.y-back)*.68+18)/Math.cos(REST_ELEVATION)
    const radius = Math.max(...points.map(p => Math.hypot(p.x-center.x,p.y-center.y)))
    this.fit = Math.min(1,250/radius)
    this.grains = Array.from({length:1260},(_,index) => ({
      ...sample(this.faces,center,area*2),
      start:index/1260*4.02,
      duration:.36+Math.random()*.45,
      wind: (Math.random()-.5)*46,
      size: .6+Math.random()*1.35,
      color: index%palette.length,
    }))
    this.texture = document.createElement('canvas')
    this.texture.width = this.texture.height = 113
    const noise = this.texture.getContext('2d')
    for (let i=0; i<6900; i++) {
      const white = Math.random()>.54
      noise.fillStyle = white ? '#fffae445' : '#59351738'
      const size = .4+Math.random()*1.25
      noise.fillRect(Math.random()*113,Math.random()*113,size,size*.82)
    }
  }

  view(time, reduced, camera) {
    const lean = reduced ? 1 : ease(time/1.15)
    const elevation = camera?.elevation ?? (TOP_ELEVATION + (REST_ELEVATION-TOP_ELEVATION)*lean)
    const yaw = camera?.yaw ?? 0
    return {
      sinYaw:Math.sin(yaw), cosYaw:Math.cos(yaw),
      sinElevation:Math.sin(elevation), cosElevation:Math.cos(elevation),
      peak:this.height*(reduced ? 1 : ease((time-.63)/4.24)),
      coat:reduced ? 1 : ease((time-.30)/2.0),
      scale:1+(this.fit-1)*lean,
      x:this.center.x+(WIDTH/2-this.center.x)*lean,
      y:this.center.y+(HEIGHT*.55-this.center.y)*lean,
    }
  }

  project(point, view, height=0) {
    const x = point.x-this.center.x
    const y = point.y-this.center.y
    const across = x*view.cosYaw - y*view.sinYaw
    const forward = x*view.sinYaw + y*view.cosYaw
    return {
      x:view.x+across*view.scale,
      y:view.y+(forward*view.sinElevation - view.peak*height*view.cosElevation)*view.scale,
      depth:forward,
    }
  }

  pile(ctx, view) {
    if (!view.coat) return
    const peak = this.project(this.center,view,1)
    const silhouette = new Path2D()
    ctx.save()
    ctx.globalAlpha *= view.coat
    const projected = this.faces.map(face => ({
      face, a:this.project(face.a,view), b:this.project(face.b,view),
    }))
    projected.sort((left,right) => left.a.depth+left.b.depth-right.a.depth-right.b.depth)
    for (const {face,a,b} of projected) {
      if (cross(a,b,peak) <= 0) continue
      const normal = Math.hypot(face.nx*view.peak,face.ny*view.peak,face.area)
      const nx = face.nx*view.cosYaw-face.ny*view.sinYaw
      const ny = face.nx*view.sinYaw+face.ny*view.cosYaw
      const light = (-.59*nx-.44*ny)*view.peak/normal
      const tint = 12+light*46
      const color = (shift) => 'rgb('+[
        Math.round(219+tint*.65+shift),
        Math.round(172+tint+shift),
        Math.round(98+tint+shift*.82),
      ].join(' ')+')'
      const gradient = ctx.createLinearGradient(peak.x,peak.y,(a.x+b.x)/2,(a.y+b.y)/2)
      gradient.addColorStop(0,color(10))
      gradient.addColorStop(.45,color(1))
      gradient.addColorStop(1,color(-10))
      const facet = new Path2D()
      facet.moveTo(a.x,a.y)
      facet.lineTo(b.x,b.y)
      facet.lineTo(peak.x,peak.y)
      facet.closePath()
      ctx.fillStyle = gradient
      ctx.fill(facet)
      silhouette.addPath(facet)
    }
    ctx.clip(silhouette)
    this.pattern ??= ctx.createPattern(this.texture,'repeat')
    ctx.fillStyle = this.pattern
    ctx.fillRect(0,0,WIDTH,HEIGHT)
    ctx.restore()
  }

  fall(ctx, time, view, reduced) {
    if (reduced || time>=REVEAL_SECONDS) return
    const peak = this.project(this.center,view,1)
    for (const {color,index} of entries) {
      ctx.fillStyle = color
      ctx.beginPath()
      for (const grain of this.grains) {
        if (grain.color !== index) continue
        const t = (time-grain.start)/grain.duration
        if (t < 0 || t > 1) continue
        const impact = this.project(grain,view,grain.h)
        const fall = Math.min(1,t/.86)
        const y = -24 + (impact.y+24)*fall**1.45
        const x = impact.x + grain.wind*(1-fall)
        // The last portion of each flight follows its facet down toward the base.
        const slide = clamp((t-.86)/.14) * .12
        const px = x+(impact.x-peak.x)*slide
        const py = y+(impact.y-peak.y)*slide
        ctx.rect(px,py,grain.size,grain.size+(1-slide*8)*fall*2.6)
      }
      ctx.fill()
    }
  }
}
