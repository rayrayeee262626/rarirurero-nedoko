import {WIDTH, HEIGHT, generate, mass, contains, constrain, score} from './geometry.js'
import {Sand, clamp, surfaceHeight, REST_ELEVATION} from './sand.js'
import {REVEAL_SECONDS, revealProgress} from './timing.js'

const $ = id => document.getElementById(id)
const shell = document.querySelector('.shell')
const board = $('board')
const ctx = board.getContext('2d')
const stage = $('stage')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const colors = [
  {top:'#f47e72', side:'#cf5f56', edge:'#d5685b'},
  {top:'#a58beb', side:'#8066c9', edge:'#876bc7'},
  {top:'#73cbae', side:'#459d82', edge:'#489b85'},
]
const heroPoints = [{x:93,y:253},{x:295,y:89},{x:489,y:150},{x:513,y:260},{x:397,y:375},{x:176,y:369}]
let game = null
let frame = 0
let pointer = null
let viewName = 'title'
const orbit = {yaw:0,elevation:REST_ELEVATION}
let metrics = {scale:1, x:0, y:0, ratio:1}

function shape(points, appearance) {
  const path = new Path2D()
  path.moveTo(points[0].x, points[0].y)
  for (const {x,y} of points.slice(1)) path.lineTo(x,y)
  path.closePath()
  return {points, path, appearance, ...mass(points)}
}
const hero = shape(heroPoints, colors[0])
hero.sand = new Sand(hero)
hero.answer = {x:217, y:290}

const instructions = {
  answer:'真ん中だと思う場所を選ぼう',
  reveal:'砂が積もるところを見てみよう',
  result:'ドラッグして砂山を見回そう',
}
function setView(view) {
  viewName = view
  shell.dataset.view = view
  $('title').hidden = $('title-controls').hidden = view !== 'title'
  $('answer-controls').hidden = view !== 'answer'
  $('reveal-controls').hidden = view !== 'reveal'
  $('result').hidden = view !== 'result'
  $('reveal').hidden = view !== 'result'
  $('instruction').hidden = view === 'title'
  $('instruction').textContent = instructions[view] ?? ''
  board.tabIndex = view === 'answer' || view === 'result' ? 0 : -1
  board.setAttribute('aria-label',view === 'result'
    ? 'ドラッグまたは矢印キーで砂山を見回せます。'
    : '図形の上をタップ、または矢印キーで点を置けます。')
  render()
}
function measure() {
  const w = board.clientWidth
  const h = board.clientHeight
  if (!w || !h) return
  const ratio = Math.min(2, devicePixelRatio)
  board.width = Math.round(w*ratio)
  board.height = Math.round(h*ratio)
  const scale = Math.min(w/WIDTH,h/HEIGHT)
  metrics = {scale, x:(w-WIDTH*scale)/2, y:(h-HEIGHT*scale)/2, ratio}
  render()
}
new ResizeObserver(measure).observe(stage)

function circle(x,y,r) {
  ctx.beginPath()
  ctx.arc(x,y,r,0,Math.PI*2)
}
function playerDot(point, alpha=1) {
  const {x,y} = point
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.shadowColor = '#31255966'
  ctx.shadowBlur = 9
  ctx.shadowOffsetY = 3
  circle(x,y,15)
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  circle(x,y,10.5)
  ctx.fillStyle = '#6240df'
  ctx.fill()
  circle(x-2.5,y-2.5,2.4)
  ctx.fillStyle = '#e0d4ff'
  ctx.fill()
  ctx.restore()
}
function markCenter(point, opacity) {
  const {x,y} = point
  ctx.save()
  ctx.globalAlpha = opacity
  circle(x,y,16)
  ctx.fillStyle = '#fff8e7de'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#5c4127'
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x-21,y)
  ctx.lineTo(x+21,y)
  ctx.moveTo(x,y-21)
  ctx.lineTo(x,y+21)
  ctx.stroke()
  circle(x,y,4)
  ctx.fillStyle = '#a7672a'
  ctx.fill()
  ctx.restore()
}
function projectedPath(item, view) {
  const path = new Path2D()
  item.points.forEach((point,index) => {
    const {x,y} = item.sand.project(point,view)
    if (index === 0) path.moveTo(x,y)
    else path.lineTo(x,y)
  })
  path.closePath()
  return path
}

function draw(item, view, showMarker, elapsed=0) {
  const {scale,x,y,ratio} = metrics
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,board.width,board.height)
  ctx.setTransform(scale*ratio,0,0,scale*ratio,x*ratio,y*ratio)
  const {appearance,answer,center,sand} = item
  const path = view ? projectedPath(item,view) : item.path
  ctx.save()
  ctx.translate(0,view ? 9 : 7)
  ctx.fillStyle = appearance.side
  ctx.shadowColor = '#48333332'
  ctx.shadowOffsetY = 9
  ctx.shadowBlur = 19
  ctx.fill(path)
  ctx.restore()
  ctx.fillStyle = appearance.top
  ctx.fill(path)

  if (!view) {
    if (answer) playerDot(answer)
    return
  }
  if (view.coat) {
    ctx.save()
    ctx.globalAlpha *= view.coat
    ctx.fillStyle = '#c49152'
    ctx.fill(path)
    ctx.restore()
  }
  sand.pile(ctx,view)
  if (viewName === 'reveal') sand.fall(ctx,elapsed,view,reduced.matches)
  const guess = sand.project(answer,view,surfaceHeight(answer,sand.faces,center))
  if (showMarker) {
    const apex = sand.project(center,view,1)
    ctx.save()
    ctx.strokeStyle = '#fffef5'
    ctx.lineWidth = 3
    ctx.setLineDash([6,6])
    ctx.beginPath()
    ctx.moveTo(guess.x,guess.y)
    ctx.lineTo(apex.x,apex.y)
    ctx.stroke()
    ctx.restore()
    playerDot(guess)
    markCenter(apex,1)
  } else playerDot(guess)
}

function render(elapsed=0) {
  if (viewName === 'title') {
    draw(hero,hero.sand.view(REVEAL_SECONDS,true),true)
  } else if (viewName === 'answer') {
    draw(game.item,null,false)
  } else if (viewName === 'reveal') {
    const time = elapsed || (performance.now()-game.started)/1000
    draw(game.item,game.item.sand.view(time,reduced.matches),false,time)
  } else {
    draw(game.item,game.item.sand.view(REVEAL_SECONDS,true,orbit),true)
  }
}

function start() {
  if (viewName !== 'title') return
  const level = Math.floor(Math.random()*colors.length)
  const polygon = generate(level)
  const item = shape(polygon.points,colors[level])
  item.start = polygon.start
  item.answer = null
  item.sand = new Sand(item)
  game = {item, started:null, score:null}
  pointer = null
  orbit.yaw = 0
  orbit.elevation = REST_ELEVATION
  $('confirm').disabled = true
  setView('answer')
  board.focus({preventScroll:true})
}

function confirm() {
  if (viewName !== 'answer' || !game.item.answer) return
  pointer = null
  game.started = performance.now()
  $('sand-progress').value = 0
  setView('reveal')
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(tick)
}
function tick(now) {
  if (viewName !== 'reveal') return
  const elapsed = (now-game.started)/1000
  const progress = revealProgress(elapsed)
  $('sand-progress').value = progress
  if (progress >= 1) {
    finish()
    return
  }
  render(elapsed)
  frame = requestAnimationFrame(tick)
}

function choose(point) {
  game.item.answer = constrain(point,game.item.points)
  $('confirm').disabled = false
  render()
}
function boardPoint(event) {
  const bounds = board.getBoundingClientRect()
  return {x:(event.clientX-bounds.left-metrics.x)/metrics.scale,y:(event.clientY-bounds.top-metrics.y)/metrics.scale}
}
function rotate(dx,dy) {
  orbit.yaw = (orbit.yaw+dx*.012)%(Math.PI*2)
  orbit.elevation = clamp(orbit.elevation+dy*.012,.16,Math.PI/2)
  render()
}
board.addEventListener('pointerdown',event => {
  if (pointer || event.button !== 0 || !['answer','result'].includes(viewName)) return
  if (viewName === 'answer') {
    const point = boardPoint(event)
    if (!contains(point,game.item.points)) return
    choose(point)
  }
  event.preventDefault()
  pointer = {id:event.pointerId,x:event.clientX,y:event.clientY}
  board.setPointerCapture(pointer.id)
})
board.addEventListener('pointermove',event => {
  if (pointer?.id !== event.pointerId) return
  if (viewName === 'answer') choose(boardPoint(event))
  if (viewName === 'result') rotate(event.clientX-pointer.x,event.clientY-pointer.y)
  pointer.x = event.clientX
  pointer.y = event.clientY
})
for (const name of ['pointerup','pointercancel','lostpointercapture']) {
  board.addEventListener(name,event => {
    if (event.pointerId === pointer?.id) pointer = null
  })
}
board.addEventListener('keydown',event => {
  const directions = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
  const direction = directions[event.key]
  if (!direction) return
  event.preventDefault()
  const step = event.shiftKey ? 3 : 10
  if (viewName === 'result') rotate(direction[0]*step,direction[1]*step)
  if (viewName === 'answer') {
    const point = game.item.answer ?? game.item.start
    choose({x:point.x+direction[0]*step,y:point.y+direction[1]*step})
  }
})

const shareURL = () => new URL('./',location.href).href
const shareText = () => '「真ん中どこだ？」で '+game.score+'/100点！ #真ん中どこだ'
function finish() {
  const {answer,center,area} = game.item
  game.score = score(answer,center,area)
  const relative = Math.round(Math.hypot(answer.x-center.x,answer.y-center.y)/Math.sqrt(area)*100)
  $('reveal').innerHTML = '<strong>'+game.score+'<small> / 100点</small></strong><span>ずれ '+relative+'%</span>'
  const url = new URL('https://x.com/intent/post')
  url.search = new URLSearchParams({text:shareText(),url:shareURL()})
  $('share-x').href = url.href
  setView('result')
  board.focus({preventScroll:true})
}
$('start').onclick = start
$('confirm').onclick = confirm
$('again').onclick = () => {
  game = pointer = null
  setView('title')
  $('start').focus({preventScroll:true})
}
setView('title')
