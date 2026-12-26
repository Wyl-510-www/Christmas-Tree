'use strict'

// Give each layer an independent sequence so changing one leaves the rest intact.
function seededRandom(seed) {
  return () => {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
}

function surfaceGeometry(position, {color, uv, index, normal} = {}) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  if (color) geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
  if (uv) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  if (index) geometry.setIndex(index)
  if (normal) geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  else geometry.computeVertexNormals()
  return geometry
}
