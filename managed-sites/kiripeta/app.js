import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { makeShape, meshGeometry, splitSolid } from './geometry.js'
import '@fontsource-variable/noto-sans-jp'
import './style.css'

const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const icons = {
  scissors: '<circle cx="6" cy="6" r="3"/><path d="M8 8l13 13M14 14l7-7M8 16l4-4"/><circle cx="6" cy="18" r="3"/>',
  'undo-2': '<path d="M9 14 4 9l5-5M4 9h10a5 5 0 0 1 0 10h-2"/>',
  'redo-2': '<path d="m15 14 5-5-5-5m5 5H10a5 5 0 0 0 0 10h2"/>',
  'trash-2': '<path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  sparkles: '<path d="M9 2c0 5-2 7-7 7 5 0 7 2 7 7 0-5 2-7 7-7-5 0-7-2-7-7Zm9 11c0 3-1 4-4 4 3 0 4 1 4 4 0-3 1-4 4-4-3 0-4-1-4-4ZM19 2v5m-2.5-2.5h5"/>',
  shapes: '<path d="M8 3 3 11h10L8 3Z"/><circle cx="17.5" cy="7" r="3.5"/><rect x="4" y="15" width="7" height="7" rx="1"/><path d="m18 14 4 4-4 4-4-4Z"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm-9 5 9 5 9-5m-9 5v10"/>',
  'scan-line': '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m4-3h8"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  minus: '<path d="M4 12h16"/>',
  hand: '<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6a8 8 0 0 1-15 4l-3-5a1.6 1.6 0 0 1 2.5-2Z"/>',
  move: '<path d="M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4m12-8 4 4-4 4"/>',
  'rotate-3d': '<path d="M20 11a8 8 0 1 0-4 7m4-7V5m0 6h-6M4 13a8 8 0 0 0 4 5m-4-5v6m0-6h6"/>',
  'link-2': '<path d="M9 16H7a4 4 0 0 1 0-8h2m6 0h2a4 4 0 1 1 0 8h-2m-7-4h8"/>',
}
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>'
}
$$('[data-icon]').forEach(element => element.insertAdjacentHTML('afterbegin', icon(element.dataset.icon)))

const shapes = {
  cube: {name: '立方体', color: '#fa857e', bg: '#fff0ee', border: '#ffe2df', y: 1},
  box: {name: '直方体', color: '#85c1f7', bg: '#eef6ff', border: '#dfedff', y: .725},
  prism: {name: '三角柱', color: '#69d2a2', bg: '#eafaf3', border: '#d9f3e7', y: .82},
  pyramid: {name: '四角すい', color: '#ffbd68', bg: '#fff5e9', border: '#ffebd6', y: 1.025},
  cylinder: {name: '円柱', color: '#ab88f0', bg: '#f4eeff', border: '#ede1ff', y: .93},
  cone: {name: '円すい', color: '#ffd262', bg: '#fff8e6', border: '#fff0c9', y: 1.1},
  sphere: {name: '球', color: '#f292ba', bg: '#fff0f7', border: '#ffdfed', y: 1.07},
}
for (const [key, shape] of Object.entries(shapes)) {
  const button = document.createElement('button')
  button.className = 'shape'
  button.style.setProperty('--shape-bg', shape.bg)
  button.style.setProperty('--shape-border', shape.border)
  button.innerHTML = '<img alt="" hidden><span>' + shape.name + '</span>'
  button.addEventListener('click', () => addShape(key))
  $('#shapes').append(button)
}

const viewport = $('#viewport')
let renderer
try {
  renderer = new THREE.WebGLRenderer({alpha: true, antialias: true})
} catch {
  $('#hint span:last-child').textContent = 'このブラウザーでは 3Dを ひらけません'
  document.querySelectorAll('button').forEach(button => { button.disabled = true })
  throw new Error('WebGL is unavailable')
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
viewport.append(renderer.domElement)
renderer.domElement.setAttribute('aria-label', '立体をさわったり、ドラッグしたりできる3Dさぎょうだい')
const scene = new THREE.Scene()
const solids = new THREE.Group()
scene.add(solids)

function light(target) {
  target.add(new THREE.HemisphereLight(0xffffff, 0xc7b4e7, 1.55))
  const key = new THREE.DirectionalLight(0xfff8f3, 2.0)
  key.position.set(-4, 9, 7)
  target.add(key)
}
light(scene)
const camera = new THREE.OrthographicCamera(-6, 6, 4, -4, .05, 150)
const orbit = new OrbitControls(camera, renderer.domElement)
orbit.enablePan = true
orbit.minZoom = .35
orbit.maxZoom = 3.5
orbit.enableDamping = true
orbit.dampingFactor = .14

const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: 'varying vec3 world; void main(){ world = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(world,1.0); }',
  fragmentShader: `
    varying vec3 world;
    void main(){
      vec2 uv = world.xz * 1.3;
      vec2 width = fwidth(uv);
      vec2 dist = abs(fract(uv - .5) - .5) / max(width, vec2(.0001));
      float line = 1. - min(min(dist.x, dist.y), 1.);
      float fade = 1. - smoothstep(4., 15., length(world.xz));
      gl_FragColor = vec4(.70, .61, .85, line * fade * .32);
    }`,
}))
ground.rotation.x = -Math.PI / 2
ground.position.y = -.025
ground.renderOrder = -3
scene.add(ground)

const shadowCanvas = document.createElement('canvas')
shadowCanvas.width = shadowCanvas.height = 128
const context = shadowCanvas.getContext('2d')
const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 63)
gradient.addColorStop(0, 'rgba(78,54,132,.28)')
gradient.addColorStop(.45, 'rgba(101,76,153,.17)')
gradient.addColorStop(1, 'rgba(101,76,153,0)')
context.fillStyle = gradient
context.fillRect(0, 0, 128, 128)
const shadowTexture = new THREE.CanvasTexture(shadowCanvas)
shadowTexture.colorSpace = THREE.SRGBColorSpace
const shadows = new Map()
const bounds = new THREE.Box3()

function makeMesh(type, faces = makeShape(type)) {
  const mesh = new THREE.Mesh(meshGeometry(faces), [
    new THREE.MeshStandardMaterial({color: shapes[type].color, roughness: .78}),
    new THREE.MeshStandardMaterial({color: '#ffe34e', roughness: .76, emissive: '#ffcc21', emissiveIntensity: .13}),
  ])
  mesh.userData = {type, faces}
  return mesh
}

function drawThumbnails() {
  const preview = new THREE.Scene()
  light(preview)
  const eye = new THREE.OrthographicCamera(-1.68, 1.68, 1.68, -1.68, .1, 25)
  eye.position.set(4, 3.4, 6)
  eye.lookAt(0, 0, 0)
  renderer.setSize(96, 96, false)
  Object.keys(shapes).forEach((type, index) => {
    const mesh = makeMesh(type)
    preview.add(mesh)
    renderer.render(preview, eye)
    const image = $$('.shape img')[index]
    image.src = renderer.domElement.toDataURL()
    image.hidden = false
    preview.remove(mesh)
    disposeMesh(mesh)
  })
}

const selection = new THREE.Box3Helper(new THREE.Box3(), 0x9061e5)
selection.material.transparent = true
selection.material.opacity = .75
selection.visible = false
scene.add(selection)
const faceHighlight = new THREE.Group()
scene.add(faceHighlight)
const planeDisplay = new THREE.Group()
const planeMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
  color: 0xb570ff, opacity: .27, transparent: true, side: THREE.DoubleSide, depthWrite: false,
}))
const planeOutline = new THREE.LineSegments(new THREE.EdgesGeometry(planeMesh.geometry), new THREE.LineBasicMaterial({color: 0x8b50df, transparent: true, opacity: .85}))
planeMesh.renderOrder = 4
planeOutline.renderOrder = 5
planeDisplay.add(planeMesh, planeOutline)
planeDisplay.visible = false
scene.add(planeDisplay)

const transform = new TransformControls(camera, renderer.domElement)
transform.setSpace('world')
transform.setSize(.84)
scene.add(transform.getHelper())
transform.addEventListener('dragging-changed', event => {
  orbit.enabled = !event.value
  if (!event.value) {
    commit()
    refresh()
  }
})

let mode = 'add'
let selected = null
let glueFace = null
let moveMode = 'translate'
const sheetAxis = new THREE.Vector3(0, 0, 1)
const cut = {
  offset: 0,
  rotation: new THREE.Quaternion(),
}
function resetSheet() {
  cut.offset = 0
  cut.rotation.setFromUnitVectors(sheetAxis, new THREE.Vector3(1, .25, .75).normalize())
}
let history = []
let historyIndex = -1
const meshesOf = object => object.isMesh ? [object] : object.children
const leafMeshes = () => solids.children.flatMap(meshesOf)
const rootOf = mesh => mesh.parent === solids ? mesh : mesh.parent
const panel = $('#tool-panel')
const sheetHandle = $('#sheet-handle')
const handlePoint = new THREE.Vector3()

function disposeMesh(mesh) {
  mesh.geometry.dispose()
  mesh.material.forEach(material => material.dispose())
  const shadow = shadows.get(mesh)
  if (shadow) {
    shadow.removeFromParent()
    shadow.geometry.dispose()
    shadow.material.dispose()
    shadows.delete(mesh)
  }
}

function updateShadows() {
  for (const mesh of leafMeshes()) {
    if (!shadows.has(mesh)) {
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: shadowTexture, transparent: true, depthWrite: false}))
      shadow.rotation.x = -Math.PI / 2
      shadow.renderOrder = -1
      scene.add(shadow)
      shadows.set(mesh, shadow)
    }
    const shadow = shadows.get(mesh)
    bounds.setFromObject(mesh, true)
    const center = bounds.getCenter(new THREE.Vector3())
    const size = bounds.getSize(new THREE.Vector3())
    shadow.position.set(center.x + .21, -.017, center.z + .12)
    shadow.scale.set(size.x * 1.6, size.z * 1.6, 1)
    shadow.material.opacity = Math.max(.13, 1 - Math.max(0, bounds.min.y) * .42)
  }
}

function encode(object) {
  return {
    position: object.position.toArray(), quaternion: object.quaternion.toArray(), scale: object.scale.toArray(),
    ...(object.isMesh ? object.userData : {children: object.children.map(encode)}),
  }
}
function decode(data) {
  const object = data.children ? new THREE.Group() : makeMesh(data.type, data.faces)
  object.position.fromArray(data.position)
  object.quaternion.fromArray(data.quaternion)
  object.scale.fromArray(data.scale)
  if (data.children) object.add(...data.children.map(decode))
  return object
}
function commit() {
  const state = solids.children.map(encode)
  const key = JSON.stringify(state)
  if (history[historyIndex]?.key !== key) {
    history = history.slice(0, historyIndex + 1)
    history.push({key, state})
    if (history.length > 40) history.shift()
    historyIndex = history.length - 1
  }
  updateHistory()
}
function updateHistory() {
  $('#undo').disabled = historyIndex < 1
  $('#redo').disabled = historyIndex >= history.length - 1
  $('#clear').disabled = !solids.children.length
}
function restore(index) {
  if (!history[index]) return
  transform.detach()
  leafMeshes().forEach(disposeMesh)
  solids.clear()
  solids.add(...history[index].state.map(decode))
  historyIndex = index
  selected = null
  clearGlueFace()
  refresh()
}
$('#undo').onclick = () => restore(historyIndex - 1)
$('#redo').onclick = () => restore(historyIndex + 1)
const dialog = $('#clear-dialog')
$('#clear').onclick = () => {
  dialog.returnValue = ''
  dialog.showModal()
}
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'clear') return
  transform.detach()
  leafMeshes().forEach(disposeMesh)
  solids.clear()
  selected = null
  clearGlueFace()
  commit()
  refresh()
  hint('ぜんぶ けしたよ。あたらしい かたちを おこう！')
})

function hint(message) { $('#hint span:last-child').textContent = message }

function initialShape(type, x, z, turn) {
  const mesh = makeMesh(type)
  mesh.position.set(x, shapes[type].y, z)
  mesh.rotation.y = turn
  solids.add(mesh)
}
initialShape('cube', -2.45, .45, -.12)
initialShape('cylinder', .38, -1.28, 0)
initialShape('cone', 2.56, .64, 0)

function addShape(type) {
  const mesh = makeMesh(type)
  const target = orbit.target
  const existing = leafMeshes().map(item => item.getWorldPosition(new THREE.Vector3()))
  const position = new THREE.Vector3(target.x, shapes[type].y, target.z)
  const occupied = () => existing.some(point => Math.hypot(position.x - point.x, position.z - point.z) < 2.65)
  for (let step = 0; occupied(); step++) {
    const ring = 1 + Math.floor(step / 8)
    const angle = step * Math.PI / 4
    position.set(target.x + Math.cos(angle) * 2.95 * ring, shapes[type].y, target.z + Math.sin(angle) * 2.95 * ring)
  }
  mesh.position.copy(position)
  solids.add(mesh)
  selected = mesh
  setMode('move')
  commit()
  hint(shapes[type].name + 'を おいたよ！')
}

function setMode(value) {
  mode = value
  clearGlueFace()
  resetSheet()
  $$('.dock button').forEach(button => {
    const active = button.dataset.mode === mode
    button.classList.toggle('active', active)
    button.setAttribute('aria-pressed', String(active))
  })
  refresh()
}
$$('.dock button').forEach(button => {
  button.onclick = () => {
    setMode(button.dataset.mode)
    if (mode === 'add') $('.shape').focus({preventScroll: true})
  }
})

function slider(key, label, min, max, step, value, unit) {
  return '<label><span>' + label + '</span><input type="range" data-key="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '"><output>' + value + unit + '</output></label>'
}
function activeButton(key, label) {
  return '<button data-transform="' + key + '" class="' + (moveMode === key ? 'active' : '') + '" aria-pressed="' + (moveMode === key) + '">' + label + '</button>'
}
function refresh() {
  const root = selected
  transform.detach()
  planeDisplay.visible = Boolean(mode === 'cut' && selected)
  sheetHandle.hidden = !planeDisplay.visible
  panel.classList.toggle('cut-panel', mode === 'cut')
  selection.visible = Boolean(selected && (mode === 'move' || mode === 'cut'))
  panel.hidden = !selected || !['cut', 'move'].includes(mode)
  $('#count').textContent = 'かたち ' + solids.children.length + 'こ'
  updateHistory()
  if (mode === 'add') hint('なにもないところを ドラッグで くるくる')
  if (mode === 'move') {
    hint(selected ? '矢じるしや わっかを ドラッグ' : 'うごかす かたちを タップ')
    if (!root) return
    transform.setMode(moveMode)
    transform.attach(root)
    panel.innerHTML = '<h3>' + (root.isGroup ? 'くっついた かたち' : shapes[selected.userData.type].name) + '</h3><div class="segmented">'
      + activeButton('translate', 'いどう') + activeButton('rotate', 'まわす')
      + '<button class="danger" id="remove">けす</button></div>'
      + slider('scale', '大きさ', 15, 500, 1, Math.round(root.scale.x * 100), '%')
    panel.querySelectorAll('[data-transform]').forEach(button => {
      button.onclick = () => { moveMode = button.dataset.transform; refresh() }
    })
    panel.querySelector('#remove').onclick = removeSelected
    const size = panel.querySelector('input')
    size.oninput = () => {
      root.scale.setScalar(Number(size.value) / 100)
      size.nextElementSibling.value = size.value + '%'
    }
    size.onchange = commit
  }
  if (mode === 'cut') {
    hint(selected ? 'シートを ドラッグで くるくる' : 'きりたい かたちを タップ')
    if (!selected) return
    panel.innerHTML = slider('offset', 'ばしょ', -100, 100, 1, cut.offset, '%')
      + '<button class="primary" id="perform-cut">' + icon('scissors') + ' ここで きる</button>'
    const offset = panel.querySelector('input')
    offset.setAttribute('aria-label', 'シートの ばしょ')
    offset.oninput = () => {
      cut.offset = Number(offset.value)
      offset.nextElementSibling.value = offset.value + '%'
      updatePlane()
    }
    panel.querySelector('#perform-cut').onclick = performCut
    updatePlane()
  }
  if (mode === 'glue') hint('くっつけたい たいらな 面を タップ')
}

function removeSelected() {
  if (!selected) return
  const root = selected
  transform.detach()
  meshesOf(root).forEach(disposeMesh)
  root.removeFromParent()
  selected = null
  commit()
  refresh()
}

function updatePlane() {
  selected.updateWorldMatrix(true, true)
  const normal = sheetAxis.clone().applyQuaternion(cut.rotation)
  const point = new THREE.Vector3()
  let min = Infinity
  let max = -Infinity
  for (const mesh of meshesOf(selected)) {
    const vertices = mesh.geometry.getAttribute('position')
    for (let i = 0; i < vertices.count; i++) {
      const distance = point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).dot(normal)
      min = Math.min(min, distance)
      max = Math.max(max, distance)
    }
  }
  bounds.setFromObject(selected, true)
  const center = bounds.getCenter(new THREE.Vector3())
  const offset = THREE.MathUtils.lerp(min, max, (cut.offset + 100) / 200)
  center.addScaledVector(normal, offset - center.dot(normal))
  planeDisplay.position.copy(center)
  planeDisplay.quaternion.copy(cut.rotation)
  planeDisplay.scale.setScalar(Math.max(.6, bounds.getSize(new THREE.Vector3()).length() * 1.18))
  return new THREE.Plane().setFromNormalAndCoplanarPoint(normal, center)
}

function buildCutMesh(original, faces) {
  const box = new THREE.Box3()
  const point = new THREE.Vector3()
  for (const face of faces) {
    for (const vertex of face.points) box.expandByPoint(point.fromArray(vertex))
  }
  const center = box.getCenter(new THREE.Vector3())
  const piece = makeMesh(original.userData.type, faces.map(face => ({
    ...face, points: face.points.map(vertex => point.fromArray(vertex).sub(center).toArray()),
  })))
  original.matrixWorld.decompose(piece.position, piece.quaternion, piece.scale)
  piece.position.copy(center.applyMatrix4(original.matrixWorld))
  return piece
}

function performCut() {
  if (!selected) return
  const worldPlane = updatePlane()
  const original = selected
  const displacement = bounds.getSize(new THREE.Vector3()).length() * .115
  const sides = [[], []]
  const splitMeshes = []
  const point = new THREE.Vector3()
  for (const mesh of meshesOf(original)) {
    const localPlane = worldPlane.clone().applyMatrix4(mesh.matrixWorld.clone().invert())
    const faces = mesh.userData.faces
    const pieces = splitSolid(faces, localPlane)
    if (pieces) {
      pieces.forEach((part, index) => sides[index].push({mesh, faces: part}))
      splitMeshes.push(mesh)
      continue
    }
    // A solid that the sheet misses belongs wholly to one side.
    let furthest = 0
    for (const face of faces) {
      for (const vertex of face.points) {
        const distance = localPlane.distanceToPoint(point.fromArray(vertex))
        if (Math.abs(distance) > Math.abs(furthest)) furthest = distance
      }
    }
    sides[furthest < 0 ? 1 : 0].push({mesh})
  }
  if (sides.some(side => !side.length)) {
    hint('シートが かたちの 中を とおるように うごかそう')
    return
  }
  sides.forEach((side, index) => {
    const pieces = side.map(({mesh, faces}) => {
      if (!faces) {
        solids.attach(mesh)
        return mesh
      }
      const piece = buildCutMesh(mesh, faces)
      solids.add(piece)
      return piece
    })
    const result = pieces.length === 1 ? pieces[0] : groupShapes(pieces)
    result.position.addScaledVector(worldPlane.normal, (index === 0 ? 1 : -1) * displacement)
  })
  original.removeFromParent()
  splitMeshes.forEach(disposeMesh)
  selected = null
  commit()
  refresh()
  hint('ふたつに きれたよ！ もういちど きるには かたちを タップ')
}

function clearGlueFace() {
  glueFace = null
  for (const child of [...faceHighlight.children]) {
    child.removeFromParent()
    child.geometry.dispose()
    child.material.dispose()
  }
}
function worldFace(mesh, face) {
  mesh.updateWorldMatrix(true, false)
  const points = face.points.map(point => new THREE.Vector3(...point).applyMatrix4(mesh.matrixWorld))
  const center = points.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(points.length)
  const normal = new THREE.Vector3(...face.normal).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld))
  return {points, center, normal}
}
function pickGlue(mesh, face) {
  if (!face.flat) {
    hint('まるい ところは くっつかないよ。たいらな 面を タップ')
    return
  }
  if (!glueFace) {
    glueFace = {mesh, face}
    const {points, normal} = worldFace(mesh, face)
    const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points.map(point => point.addScaledVector(normal, .012))),
      new THREE.LineBasicMaterial({color: 0x8247df, depthTest: false}))
    line.renderOrder = 8
    faceHighlight.add(line)
    hint('べつの かたちの たいらな 面を タップ')
    return
  }
  const moving = rootOf(glueFace.mesh)
  const fixed = rootOf(mesh)
  if (moving === fixed) {
    clearGlueFace()
    hint('面の えらびなおし。くっつけたい 面を タップ')
    return
  }
  const source = worldFace(glueFace.mesh, glueFace.face)
  const target = worldFace(mesh, face)
  const turn = new THREE.Quaternion().setFromUnitVectors(source.normal, target.normal.clone().negate())
  moving.quaternion.premultiply(turn)
  moving.position.sub(source.center).applyQuaternion(turn).add(target.center)
  selected = groupShapes([fixed, moving])
  setMode('move')
  commit()
  hint('ぺたっ！ ひとつの かたちに なったよ')
}

function groupShapes(objects) {
  const group = new THREE.Group()
  const union = new THREE.Box3()
  const objectBox = new THREE.Box3()
  for (const object of objects) union.union(objectBox.setFromObject(object, true))
  union.getCenter(group.position)
  solids.add(group)
  for (const object of objects) {
    for (const mesh of [...meshesOf(object)]) group.attach(mesh)
    if (object.isGroup) object.removeFromParent()
  }
  return group
}

const ray = new THREE.Raycaster()
const pointers = new Map()
const canvas = renderer.domElement
let sheetDrag = null

function aimRay(event) {
  solids.updateWorldMatrix(true, true)
  const rect = canvas.getBoundingClientRect()
  ray.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1), camera)
}

function rotateSheet(dx, dy) {
  const angle = Math.hypot(dx, dy) * Math.PI / Math.max(150, viewport.clientHeight * .48)
  if (!angle) return
  const axis = new THREE.Vector3(dy, dx, 0).normalize().applyQuaternion(camera.quaternion)
  cut.rotation.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, angle)).normalize()
  updatePlane()
  hint('シートを ドラッグで くるくる')
}

function positionSheetHandle() {
  if (!planeDisplay.visible) return
  handlePoint.copy(planeDisplay.position).project(camera)
  sheetHandle.style.left = ((handlePoint.x + 1) * 50) + '%'
  sheetHandle.style.top = ((1 - handlePoint.y) * 50) + '%'
}

function startSheetDrag(event) {
  if (sheetDrag) {
    event.stopImmediatePropagation()
    return
  }
  if (!planeDisplay.visible || event.button !== 0 || pointers.size) return
  if (event.currentTarget === canvas) {
    aimRay(event)
    planeMesh.updateWorldMatrix(true, false)
    const sheet = ray.intersectObject(planeMesh, false)[0]
    if (!sheet) return
    const solid = ray.intersectObjects(leafMeshes(), false)[0]
    if (solid && rootOf(solid.object) !== selected) return
  }
  event.preventDefault()
  event.stopImmediatePropagation()
  const target = event.currentTarget
  target.setPointerCapture(event.pointerId)
  sheetDrag = {id: event.pointerId, x: event.clientX, y: event.clientY}
  orbit.enabled = false
  viewport.classList.add('sheet-dragging')
}

function moveSheetDrag(event) {
  if (event.pointerId !== sheetDrag?.id || !planeDisplay.visible) return
  rotateSheet(event.clientX - sheetDrag.x, event.clientY - sheetDrag.y)
  sheetDrag.x = event.clientX
  sheetDrag.y = event.clientY
}

function finishSheetDrag(event) {
  if (event.pointerId !== sheetDrag?.id) return
  sheetDrag = null
  orbit.enabled = true
  viewport.classList.remove('sheet-dragging')
}

for (const target of [canvas, sheetHandle]) {
  target.addEventListener('pointerdown', startSheetDrag, true)
  target.addEventListener('pointermove', moveSheetDrag)
  target.addEventListener('pointerup', finishSheetDrag)
  target.addEventListener('pointercancel', finishSheetDrag)
  target.addEventListener('lostpointercapture', finishSheetDrag)
}
sheetHandle.addEventListener('keydown', event => {
  const direction = {ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]}[event.key]
  if (!direction) return
  event.preventDefault()
  rotateSheet(direction[0] * 8, direction[1] * 8)
})

canvas.addEventListener('pointerdown', event => {
  if (pointers.size) for (const pointer of pointers.values()) pointer.multiple = true
  pointers.set(event.pointerId, {x: event.clientX, y: event.clientY, multiple: pointers.size > 0, gizmo: transform.dragging})
})
canvas.addEventListener('pointercancel', event => pointers.delete(event.pointerId))
canvas.addEventListener('pointerup', event => {
  const start = pointers.get(event.pointerId)
  pointers.delete(event.pointerId)
  if (!start || start.multiple || start.gizmo || event.button !== 0 || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return
  aimRay(event)
  const hit = ray.intersectObjects(leafMeshes(), false)[0]
  if (mode === 'glue') {
    if (hit) pickGlue(hit.object, hit.object.userData.faces[hit.object.geometry.userData.faceIds[hit.faceIndex]])
    else {
      clearGlueFace()
      hint('くっつけたい たいらな 面を タップ')
    }
    return
  }
  if (hit && mode === 'add') {
    selected = rootOf(hit.object)
    setMode('move')
    return
  }
  const nextSelection = hit ? rootOf(hit.object) : null
  if (nextSelection !== selected) resetSheet()
  selected = nextSelection
  refresh()
})

function resetCamera() {
  camera.position.set(5.8, 7.15, 12.8)
  camera.zoom = 1
  orbit.target.set(0, .55, 0)
  camera.updateProjectionMatrix()
  orbit.update()
}
function zoom(factor) {
  camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, orbit.minZoom, orbit.maxZoom)
  camera.updateProjectionMatrix()
}
$('#home').onclick = resetCamera
$('#zoom-in').onclick = () => zoom(1.2)
$('#zoom-out').onclick = () => zoom(1 / 1.2)

window.addEventListener('keydown', event => {
  if (event.target.matches('input, textarea') || dialog.open) return
  if ((event.ctrlKey || event.metaKey) && ['z', 'y'].includes(event.key.toLowerCase())) {
    event.preventDefault()
    restore(historyIndex + (event.shiftKey || event.key.toLowerCase() === 'y' ? 1 : -1))
  }
  if (event.key === 'Delete' && mode === 'move') removeSelected()
  if (event.key === 'Escape') {
    selected = null
    clearGlueFace()
    refresh()
  }
})

drawThumbnails()
resetCamera()
new ResizeObserver(() => {
  const width = viewport.clientWidth
  const height = viewport.clientHeight
  if (!width || !height) return
  const aspect = width / height
  const horizontal = Math.max(5.25, 3.8 * aspect)
  camera.left = -horizontal
  camera.right = horizontal
  camera.top = horizontal / aspect
  camera.bottom = -horizontal / aspect
  camera.updateProjectionMatrix()
  renderer.setSize(width, height, false)
}).observe(viewport)
commit()
setMode('add')
renderer.setAnimationLoop(() => {
  orbit.update()
  scene.updateMatrixWorld(true)
  if (selection.visible && selected) selection.box.setFromObject(selected, true)
  updateShadows()
  renderer.render(scene, camera)
  positionSheetHandle()
})
