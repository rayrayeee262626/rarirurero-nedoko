import * as THREE from 'three'

const epsilon = 1e-6
const equal = (a, b) => a.distanceToSquared(b) < epsilon ** 2
const addUnique = (points, point) => {
  if (!points.some(other => equal(point, other))) points.push(point)
}
const centerOf = points => points.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(points.length)

function ring(points, normal) {
  const center = centerOf(points)
  const axis = points[0].clone().sub(center).normalize()
  const tangent = new THREE.Vector3().crossVectors(normal, axis)
  return points.slice().sort((a, b) => {
    const angle = point => {
      const delta = point.clone().sub(center)
      return Math.atan2(delta.dot(tangent), delta.dot(axis))
    }
    return angle(a) - angle(b)
  })
}

function fromGeometry(geometry, isFlat) {
  const triangles = geometry.index ? geometry.toNonIndexed() : geometry
  const positions = triangles.getAttribute('position')
  const groups = []
  for (let i = 0; i < positions.count; i += 3) {
    const points = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(positions, i + j))
    const normal = new THREE.Triangle(...points).getNormal(new THREE.Vector3())
    if (!normal.lengthSq()) continue
    const constant = normal.dot(points[0])
    const flat = isFlat(normal)
    const group = flat && groups.find(face => face.flat && face.normal.dot(normal) > 1 - epsilon && Math.abs(face.constant - constant) < epsilon)
    if (group) points.forEach(point => addUnique(group.points, point))
    else groups.push({ points, normal, constant, flat })
  }
  if (triangles !== geometry) triangles.dispose()
  geometry.dispose()
  return groups.map(({points, normal, flat}) => {
    if (points.length > 3) {
      points = ring(points.filter(point => !equal(point, centerOf(points))), normal)
    }
    return { points: points.map(point => point.toArray()), normal: normal.toArray(), flat, cut: false }
  })
}

export function makeShape(type) {
  const flat = () => true
  switch (type) {
    case 'cube': return fromGeometry(new THREE.BoxGeometry(2, 2, 2), flat)
    case 'box': return fromGeometry(new THREE.BoxGeometry(2.65, 1.45, 1.55), flat)
    case 'prism': {
      const triangle = new THREE.Shape().moveTo(-1.15, -0.82).lineTo(1.15, -0.82).lineTo(0, 1.18).closePath()
      return fromGeometry(new THREE.ExtrudeGeometry(triangle, {depth: 1.75, bevelEnabled: false}).translate(0, 0, -.875), flat)
    }
    case 'pyramid': return fromGeometry(new THREE.ConeGeometry(1.47, 2.05, 4).rotateY(Math.PI / 4), flat)
    case 'cylinder': return fromGeometry(new THREE.CylinderGeometry(1, 1, 1.86, 48), normal => Math.abs(normal.y) > .999)
    case 'cone': return fromGeometry(new THREE.ConeGeometry(1.14, 2.2, 48), normal => normal.y < -.999)
    case 'sphere': return fromGeometry(new THREE.SphereGeometry(1.07, 48, 32), () => false)
    default: throw new Error('Unknown shape')
  }
}

export function meshGeometry(faces) {
  const positions = []
  const normals = []
  const faceIds = []
  const geometry = new THREE.BufferGeometry()
  function triangle(a, b, c, normal, faceId) {
    for (const point of [a, b, c]) {
      positions.push(...point)
      normals.push(...normal)
    }
    faceIds.push(faceId)
  }
  faces.forEach((face, index) => {
    const {points, normal, cut} = face
    const start = positions.length / 3
    if (points.length === 3) triangle(...points, normal, index)
    else {
      const center = centerOf(points.map(point => new THREE.Vector3(...point))).toArray()
      points.forEach((point, i) => triangle(center, point, points[(i + 1) % points.length], normal, index))
    }
    const count = positions.length / 3 - start
    const material = Number(cut)
    const last = geometry.groups.at(-1)
    if (last && last.materialIndex === material) last.count += count
    else geometry.addGroup(start, count, material)
  })
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.userData.faceIds = faceIds
  return geometry
}

export function splitSolid(faces, plane) {
  const positive = []
  const negative = []
  const boundary = []
  let hasPositive = false
  let hasNegative = false
  for (const face of faces) {
    const points = face.points.map(point => new THREE.Vector3(...point))
    const distances = points.map(point => {
      const distance = plane.distanceToPoint(point)
      return Math.abs(distance) < epsilon ? 0 : distance
    })
    const front = []
    const back = []
    points.forEach((point, index) => {
      const next = (index + 1) % points.length
      const distance = distances[index]
      const nextDistance = distances[next]
      if (distance > 0) hasPositive = true
      if (distance < 0) hasNegative = true
      if (distance >= 0) addUnique(front, point)
      if (distance <= 0) addUnique(back, point)
      if (!distance) addUnique(boundary, point)
      if (distance * nextDistance < 0) {
        const crossing = point.clone().lerp(points[next], distance / (distance - nextDistance))
        addUnique(front, crossing)
        addUnique(back, crossing)
        addUnique(boundary, crossing)
      }
    })
    if (front.length >= 3 && distances.some(distance => distance > 0)) positive.push({...face, points: front.map(point => point.toArray())})
    if (back.length >= 3 && distances.some(distance => distance < 0)) negative.push({...face, points: back.map(point => point.toArray())})
  }
  if (!hasPositive || !hasNegative || boundary.length < 3) return null
  const normal = plane.normal.clone()
  const cap = ring(boundary, normal).map(point => point.toArray())
  negative.push({points: cap, normal: normal.toArray(), flat: true, cut: true})
  positive.push({points: [...cap].reverse(), normal: normal.negate().toArray(), flat: true, cut: true})
  return [positive, negative]
}
