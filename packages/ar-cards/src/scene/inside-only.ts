import {
  BackSide,
  DoubleSide,
  FrontSide,
  Mesh,
  MeshBasicMaterial,
  type Material,
  type Object3D,
} from 'three'

const BEFORE_VISIBLE_SURFACES = -1

const createInvisibleOutsideMaterial = () =>
  new MeshBasicMaterial({ side: BackSide, colorWrite: false })

const frontFacesOnly = (material: Material) => {
  const copy = material.clone()
  copy.side = FrontSide
  copy.shadowSide = material.shadowSide ?? DoubleSide
  return copy
}

const meshesOf = (root: Object3D) => {
  const meshes: Mesh[] = []
  root.traverse((child) => {
    if (child instanceof Mesh) meshes.push(child)
  })
  return meshes
}

const createOutsideOccluder = (mesh: Mesh, material: Material) => {
  const occluder = mesh.clone(false)
  occluder.name = ''
  occluder.material = material
  occluder.renderOrder = BEFORE_VISIBLE_SURFACES
  occluder.morphTargetInfluences = mesh.morphTargetInfluences
  occluder.position.set(0, 0, 0)
  occluder.quaternion.identity()
  occluder.scale.set(1, 1, 1)
  return occluder
}

const showInsideOfMesh = (mesh: Mesh, outsideMaterial: Material) => {
  const originalMaterial = mesh.material
  const insideMaterials = [originalMaterial].flat().map(frontFacesOnly)
  const occluder = createOutsideOccluder(mesh, outsideMaterial)
  mesh.material = Array.isArray(originalMaterial)
    ? insideMaterials
    : insideMaterials[0]!
  mesh.add(occluder)

  return () => {
    mesh.remove(occluder)
    mesh.material = originalMaterial
    insideMaterials.forEach((material) => material.dispose())
  }
}

export const showInsideOnly = (root: Object3D) => {
  const outsideMaterial = createInvisibleOutsideMaterial()
  const restoreMeshes = meshesOf(root).map((mesh) =>
    showInsideOfMesh(mesh, outsideMaterial),
  )
  return () => {
    restoreMeshes.forEach((restore) => restore())
    outsideMaterial.dispose()
  }
}
