import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { Group, OrthographicCamera, PointLight, Vector3 } from 'three'
import { stages } from '../domain/types'
import { makeAvatar } from './avatar'
import { makeTabby } from './tabby'
import { createCat, createCrew, lineScale, startsFactoryProcessing, walkY, walkZ } from './movement'
import { makeSleeper, makeWorker } from './characters'
import {
  lineAngle,
  lineOrigin,
  lineWorkers,
  makeBelt,
  makeCube,
  makeLine,
  stationCube,
  stationXs,
  workingLight,
} from './factory'
import { furnish } from './furniture'
import { flat, Model, Palette } from './models'
import type { RoomProps } from './props'

function Camera() {
  const { camera, size } = useThree()
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return
    const aspect = Math.max(0.5, size.width / size.height)
    const width = Math.max(13.14, aspect * 8.65)
    const height = width / aspect
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.position.set(5.1, 7.01, 13.9)
    camera.lookAt(0.01, 2.12, 0.14)
    camera.updateProjectionMatrix()
  }, [camera, size])
  return null
}

function RenderFallback() {
  return (
    <div
      role="img"
      aria-label="Study Factory 3D room preview unavailable on this device"
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        color: '#cdb8d4',
        background: 'radial-gradient(ellipse at 40% 37%, #664858, #242036 75%)',
      }}
    >
      <span>3D room preview unavailable</span>
    </div>
  )
}

const beltRunTime = 1.25

function World({ stage, eventId, eventAction, mood, reducedMotion, shirt, ambient }: RoomProps) {
  const palette = useMemo(() => new Palette(), [])
  useEffect(() => () => palette.dispose(), [palette])
  const props = useMemo(() => {
    const staticModel = new Model(palette)
    const room = furnish(staticModel)
    const contact = new Model(palette)
    contact.part('plane', [0, 0, 0], [1.08, 1.52, 1], palette.radial('#311c37', 0.76), flat)
    return {
      room,
      belt: makeBelt(palette),
      contact: contact.build(false),
      cat: createCat(),
      tabby: makeTabby(palette),
      crew: createCrew(),
      time: 0,
      nextCat: 3,
      nextDesk: 1,
      nextMeow: 16,
      landscape: staticModel.build(),
      line: makeLine(palette),
      sleeper: makeSleeper(palette),
      kittens: lineWorkers.map(({ job }) => makeWorker(palette, job)),
      heroCube: makeCube(palette, '#ffad42', 0.28),
      spareCube: makeCube(palette, '#74bce6', 0.18),
      light: workingLight(palette),
    }
  }, [palette])
  const avatar = useMemo(() => makeAvatar(palette, shirt), [palette, shirt])
  const deskLight = useRef<PointLight>(null)
  const cube = useRef<Group>(null)
  const destination = Math.max(0, stages.indexOf(stage))
  const target = useMemo(() => new Vector3(...stationCube(destination)), [destination])
  const active = mood === 'working' || mood === 'waiting'
  const transit = useRef({ from: target.clone(), time: beltRunTime, milestone: 1.5, eventId, mood })

  useLayoutEffect(() => {
    if (!cube.current) return
    const state = transit.current
    if (!reducedMotion && active && startsFactoryProcessing(state.eventId, eventId, eventAction)) {
      state.from.copy(cube.current.position)
      state.time = 0
    } else {
      cube.current.position.copy(target)
      cube.current.rotation.y = 0.1
      state.time = beltRunTime
    }
    if (mood === 'milestone' && state.mood !== 'milestone' && !reducedMotion) state.milestone = 0
    else if (mood !== 'milestone' || reducedMotion) state.milestone = 1.5
    state.eventId = eventId
    state.mood = mood
  }, [target, eventId, eventAction, active, mood, reducedMotion])

  useFrame((_, delta) => {
    const dt = reducedMotion ? 0 : Math.min(delta, 0.1)
    const { cat, tabby, sleeper, contact, crew, room, belt, light } = props
    const time = props.time += dt
    room.pose(time, reducedMotion)
    avatar.pose(time, mood, reducedMotion)
    if (deskLight.current) deskLight.current.intensity = reducedMotion ? 6.4 : 6.4 + 0.23 * Math.sin(time * 1.2)
    if (dt) cat.step(dt)
    const sleeping = reducedMotion || cat.action === 'sleep'
    sleeper.visible = sleeping
    sleeper.position.set(3.61, 1.045, 1.85)
    sleeper.rotation.y = 0.2
    sleeper.scale.set(1.09, 1.09 + (reducedMotion ? 0 : Math.sin(time * 1.65) * 0.025), 1.09)
    tabby.root.visible = !sleeping
    contact.visible = !sleeping && cat.action !== 'jump'
    if (!sleeping) {
      tabby.root.position.set(cat.x, cat.y, cat.z)
      tabby.root.rotation.y = cat.yaw
      tabby.root.rotation.x = cat.action === 'jump' ? -0.33 * Math.sin(cat.progress * Math.PI * 2) : 0
      contact.position.set(cat.x, cat.y + 0.012, cat.z)
      contact.rotation.y = cat.yaw
      const action = cat.action === 'groom' || cat.action === 'stretch' ? cat.action : 'idle'
      tabby.pose(time, cat.stride, cat.walking, cat.sitting, action, cat.progress)
    }
    if (ambient && !reducedMotion) {
      if (time > props.nextCat && (sleeping || cat.action === 'walk' || cat.action === 'sit')) {
        ambient(cat.action === 'walk' ? 'step' : 'purr')
        props.nextCat = time + 4 + Math.random() * 7
      }
      if (time > props.nextMeow) {
        ambient('meow')
        props.nextMeow = time + 23 + Math.random() * 31
      }
      if (active && time > props.nextDesk) {
        const pointer = time % 7.6
        ambient(pointer > 4.5 && pointer < 6.4 ? 'mouse' : 'typing')
        props.nextDesk = time + 2 + Math.random() * 4
      }
    }
    for (let i = 0; i < crew.length; i++) {
      const worker = crew[i]
      const kitten = props.kittens[i]
      worker.step(dt, time, destination, mood)
      const bounce = transit.current.milestone - i * 0.1
      const jump = reducedMotion || bounce < 0 || bounce > 0.65 ? 0 : Math.sin(bounce * Math.PI / 0.65) * 0.21
      kitten.root.position.set(worker.x, walkY + jump, walkZ)
      kitten.root.rotation.y = reducedMotion ? 0 : worker.yaw
      kitten.pose(reducedMotion ? 0 : time * (1 + i * 0.037) + i * 1.37, worker.stride,
        reducedMotion ? 0 : worker.walking, reducedMotion ? 0 : worker.working)
    }
    if (reducedMotion) {
      light.scale.setScalar(1)
      return
    }
    const state = transit.current
    state.time += dt
    state.milestone += dt
    if (cube.current) {
      const blend = Math.min(1, state.time / 0.72)
      const ease = blend * blend * (3 - 2 * blend)
      cube.current.position.lerpVectors(state.from, target, ease)
      cube.current.position.y += Math.sin(Math.PI * blend) * 0.31 + Math.sin(time * 2.1) * 0.025
      cube.current.rotation.y = 0.1 + time * 0.4
    }
    const processing = active && state.time < beltRunTime
    if (processing) belt.position.x = (belt.position.x + dt * 0.62) % 0.196
    light.scale.y = processing ? 1.4 + Math.sin(state.time * 9) * 0.36 : 1

  })

  return (
    <>
      <Camera />
      <ambientLight color="#ffdeec" intensity={0.69} />
      <hemisphereLight color="#b1b7ee" groundColor="#876175" intensity={0.8} />
      <directionalLight
        castShadow
        position={[1, 8, 4]}
        color="#ffd3a8"
        intensity={1.65}
        shadow-mapSize={[1536, 1536]}
        shadow-autoUpdate={false}
        shadow-needsUpdate
        shadow-bias={-0.00025}
        shadow-normalBias={0.025}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-radius={3}
      />
      <pointLight position={[-4.59, 3.15, -2.42]} color="#ffa35d" intensity={16} distance={4.6} decay={2} />
      <pointLight position={[-4.4, 0.82, -2.21]} color="#554bff" intensity={12} distance={5.4} decay={2} />
      <pointLight ref={deskLight} position={[-1.47, 2.35, -2.25]} color="#ff9a60" intensity={6.4} distance={3.3} decay={2} />
      <pointLight position={[3.4, 1.85, -0.63]} color="#e09aff" intensity={9.5} distance={5.2} decay={2} />
      <primitive object={props.landscape} />
      <primitive object={props.room.root} />
      <primitive object={avatar.root} position={[-1.02, 0.24, -1.56]} rotation={[0, -2.18, 0]} />
      <primitive object={props.sleeper} />
      <primitive object={props.tabby.root} />
      <primitive object={props.contact} />
      <group position={lineOrigin} rotation={[0, lineAngle, 0]} scale={[lineScale, 1, 1]}>
        <primitive object={props.line} />
        <primitive object={props.belt} />
        {lineWorkers.map(({ job }, index) => (
          <primitive key={job} object={props.kittens[index].root} />
        ))}
        <group position={[stationXs[destination], 0.421, 0.491]}>
          <primitive object={props.light} />
        </group>
        <group ref={cube} name="Learning cube">
          <primitive object={props.heroCube} />
          <pointLight
            position={[0, 0.118, 0.085]}
            color="#ffad53"
            intensity={0.69}
            distance={1.4}
            decay={1.72}
          />
        </group>
        <group position={[stationXs[5] - 0.14, 0.704, -0.23]} rotation={[0, 0.19, 0]}>
          <primitive object={props.spareCube} />
        </group>
      </group>
    </>
  )
}

export default function Room(props: RoomProps): ReactNode {
  return (
    <Canvas
      orthographic
      camera={{ near: 0.1, far: 80, zoom: 1 }}
      dpr={[1, 1.5]}
      shadows="percentage"
      fallback={<RenderFallback />}
      frameloop={props.reducedMotion ? 'demand' : 'always'}
      gl={{ antialias: true, alpha: true, powerPreference: 'default' }}
    >
      <World {...props} />
    </Canvas>
  )
}
