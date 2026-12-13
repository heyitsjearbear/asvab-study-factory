import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  Euler,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three'
import type { BufferGeometry, ColorRepresentation, Material, Texture } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

type V = [number, number, number]
type Paint = ColorRepresentation | Material
const zero: V = [0, 0, 0]
const one: V = [1, 1, 1]

const ear = new Shape()
ear.moveTo(-0.5, -0.4)
ear.quadraticCurveTo(-0.32, 0.05, -0.13, 0.45)
ear.quadraticCurveTo(-0.05, 0.58, 0.04, 0.44)
ear.quadraticCurveTo(0.32, 0.06, 0.5, -0.4)
ear.quadraticCurveTo(0.08, -0.53, -0.5, -0.4)

const geometry = {
  box: new BoxGeometry(1, 1, 1),
  soft: new RoundedBoxGeometry(1, 1, 1, 1, 0.11),
  sphere: new SphereGeometry(0.5, 18, 12),
  cyl: new CylinderGeometry(0.5, 0.5, 1, 20),
  cup: new CylinderGeometry(0.5, 0.37, 1, 18),
  cone: new ConeGeometry(0.5, 1, 16),
  ear: new ExtrudeGeometry(ear, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.085,
    bevelSegments: 2,
    curveSegments: 5,
    steps: 1,
  }),
  hoop: new TorusGeometry(0.43, 0.072, 8, 28),
  wire: new TorusGeometry(0.48, 0.015, 6, 32),
  plane: new PlaneGeometry(1, 1),
}

export class Palette {
  readonly standard = new MeshStandardMaterial({ roughness: 0.83 })
  private emissions = new Map<string, MeshStandardMaterial>()
  private specials = new Set<Material>()

  glow(color: string, intensity = 2) {
    const key = color + intensity
    let material = this.emissions.get(key)
    if (!material) {
      material = new MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: intensity,
        roughness: 0.7,
      })
      this.emissions.set(key, material)
    }
    return material
  }

  artwork(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (context) draw(context)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    const material = new MeshStandardMaterial({ map, roughness: 0.9 })
    this.specials.add(material)
    return material
  }

  radial(color: string, opacity: number, additive = false) {
    const size = 32
    const pixels = new Uint8Array(size * size * 4)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const index = 4 * (y * size + x)
        const radius = Math.hypot((x + 0.5) / (size / 2) - 1, (y + 0.5) / (size / 2) - 1)
        pixels.fill(255, index, index + 3)
        pixels[index + 3] = Math.round(Math.pow(Math.max(0, 1 - radius * radius), 3) * 255)
      }
    }
    const map = new DataTexture(pixels, size, size)
    map.needsUpdate = true
    const material = new MeshBasicMaterial({
      map,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      ...(additive ? { blending: AdditiveBlending } : {}),
    })
    this.specials.add(material)
    return material
  }

  dispose() {
    this.standard.dispose()
    for (const material of [...this.emissions.values(), ...this.specials]) {
      if ('map' in material) (material.map as Texture | null)?.dispose()
      material.dispose()
    }
  }
}

export class Model {
  private matrix = new Matrix4()
  private batches = new Map<
    string,
    { shape: BufferGeometry; paint: Material; transforms: Matrix4[]; colors: Color[] }
  >()

  constructor(readonly palette: Palette) {}

  at(position: V, rotation: V, make: () => void) {
    const previous = this.matrix
    this.matrix = new Matrix4().copy(previous).multiply(this.transform(position, rotation, one))
    make()
    this.matrix = previous
  }

  box(position: V, scale: V, paint: Paint, rotation: V = zero) {
    this.part('box', position, scale, paint, rotation)
  }

  soft(position: V, scale: V, paint: Paint, rotation: V = zero) {
    this.part('soft', position, scale, paint, rotation)
  }

  ball(position: V, scale: V, paint: Paint, rotation: V = zero) {
    this.part('sphere', position, scale, paint, rotation)
  }

  rod(from: V, to: V, width: number, paint: Paint, taper = false) {
    const a = new Vector3(...from)
    const b = new Vector3(...to)
    const direction = b.clone().sub(a)
    const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize())
    const middle = a.addScaledVector(direction, 0.5)
    this.add(
      taper ? 'cup' : 'cyl',
      new Matrix4().compose(middle, rotation, new Vector3(width, direction.length(), width)),
      paint,
    )
  }

  path(points: V[], width: number, paint: Paint) {
    points.forEach((point, index) => {
      if (index === 0) return
      this.rod(points[index - 1], point, width, paint)
      this.ball(point, [width, width, width], paint)
    })
  }

  part(shape: keyof typeof geometry, position: V, scale: V, paint: Paint, rotation: V = zero) {
    this.add(shape, this.transform(position, rotation, scale), paint)
  }

  build(castsShadow = true) {
    const group = new Group()
    for (const { shape, paint, transforms, colors } of this.batches.values()) {
      const mesh = new InstancedMesh(shape, paint, transforms.length)
      transforms.forEach((matrix, index) => mesh.setMatrixAt(index, matrix))
      colors.forEach((color, index) => mesh.setColorAt(index, color))
      mesh.instanceMatrix.needsUpdate = true
      mesh.castShadow = castsShadow && !paint.transparent
      mesh.receiveShadow = !paint.transparent
      group.add(mesh)
    }
    return group
  }

  private transform(position: V, rotation: V, scale: V) {
    return new Matrix4().compose(
      new Vector3(...position),
      new Quaternion().setFromEuler(new Euler(...rotation)),
      new Vector3(...scale),
    )
  }

  private add(name: keyof typeof geometry, local: Matrix4, paint: Paint) {
    const tint = typeof paint === 'object' && 'isMaterial' in paint ? undefined : new Color(paint)
    const material = tint ? this.palette.standard : (paint as Material)
    const key = name + ':' + material.id
    let batch = this.batches.get(key)
    if (!batch) {
      batch = { shape: geometry[name], paint: material, transforms: [], colors: [] }
      this.batches.set(key, batch)
    }
    batch.transforms.push(new Matrix4().multiplyMatrices(this.matrix, local))
    if (tint) batch.colors.push(tint)
  }
}

export type Vec = V
export const flat: Vec = [-Math.PI / 2, 0, 0]
