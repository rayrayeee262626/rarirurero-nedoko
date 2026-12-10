import assert from 'node:assert/strict'
import {test} from 'node:test'
import {contains, constrain, generate, mass, nearestBoundary, score} from '../dist/geometry.js'
import {sandFaces, surfaceHeight} from '../dist/sand.js'
import {REVEAL_SECONDS, revealProgress} from '../dist/timing.js'

test('shoelace centroid weights uneven concave areas and is winding independent', () => {
  const polygon = [[0,0],[4,0],[4,1],[1,1],[1,3],[0,3]].map(([x,y]) => ({x,y}))
  for (const points of [polygon, [...polygon].reverse()]) {
    assert.deepEqual(mass(points), {area:6, center:{x:1.5,y:1}})
  }
  assert.deepEqual(mass([{x:2,y:1},{x:8,y:1},{x:2,y:7}]), {area:18,center:{x:4,y:3}})
  assert(!contains({x:2,y:2},polygon))
  assert(contains(constrain({x:2,y:2},polygon),polygon))
})

function intersection(a,b,c,d) {
  const cross = (p,q,r) => (q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)
  return cross(a,b,c)*cross(a,b,d) < 0 && cross(c,d,a)*cross(c,d,b) < 0
}
test('3,000 seeded shapes are bounded, nonintersecting, usable, and difficult in order', () => {
  let seed = 0x5a7231
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
  for (let level=0; level<3; level++) {
    const variations = new Set()
    for (let i=0; i<1000; i++) {
      const {points,center,area,start} = generate(level,random)
      const n = points.length
      const [min,max] = [[3,4],[5,7],[8,11]][level]
      assert(n >= min && n <= max)
      assert(area >= 45000 && area <= 61000.00001)
      const faces = sandFaces(points,center)
      assert(faces.every(face => face.area > 0))
      assert(Math.abs(faces.reduce((sum,face) => sum+face.area,0)/2-area) < 1e-6)
      assert.equal(surfaceHeight(center,faces,center),1)
      for (const vertex of points) assert(surfaceHeight(vertex,faces,center) < 1e-6)
      assert(contains(center,points) && contains(start,points))
      assert(nearestBoundary(center,points).distance > 22)
      assert(Math.hypot(center.x-start.x,center.y-start.y) > 20)
      assert(points.every(p => p.x > 50 && p.x < 550 && p.y > 58 && p.y < 420))
      const signs = []
      for (let a=0; a<n; a++) {
        const prev = points[a]
        const next = points[(a+1)%n]
        const after = points[(a+2)%n]
        signs.push((next.x-prev.x)*(after.y-next.y)-(next.y-prev.y)*(after.x-next.x))
        for (let b=a+2; b<n; b++) assert(!intersection(prev,next,points[b],points[(b+1)%n]))
      }
      if (level === 2) assert(signs.some(s => s < 0) && signs.some(s => s > 0))
      variations.add(JSON.stringify(points))
    }
    assert(variations.size > 995)
  }
})

test('score is monotone and invariant under shape scale', () => {
  const origin = {x:0,y:0}
  let previous = 100
  assert.equal(score(origin,origin,10000),100)
  for (let distance=0; distance<=100; distance++) {
    const value = score({x:distance,y:0},origin,10000)
    assert(value <= previous && value >= 0)
    assert.equal(value, score({x:distance*3,y:0},origin,90000))
    previous = value
  }
  assert.equal(previous,0)
})

test('sand reveal lasts five seconds and progress clamps at its boundaries', () => {
  assert.equal(REVEAL_SECONDS,5)
  assert.equal(revealProgress(-1),0)
  assert.equal(revealProgress(2.5),.5)
  assert(revealProgress(4.99) < 1)
  assert.equal(revealProgress(5),1)
  assert.equal(revealProgress(10),1)
})
