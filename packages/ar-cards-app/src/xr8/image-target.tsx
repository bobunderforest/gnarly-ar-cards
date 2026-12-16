import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Quaternion, Vector3, type Group } from 'three'
import { subscribeImageTarget } from './image-target-events.ts'
import { easeInBack, easeOutBack } from '../anim/easings.ts'

const LOST_HOLD_SECONDS = 1
const SMOOTHING_SPEED = 20
const SETTLED_DISTANCE_IN_CARD_HEIGHTS = 0.005
const SETTLED_ANGLE_RADIANS = 0.01
const APPEAR_SECONDS = 0.5
const DISAPPEAR_SECONDS = 0.35
const SMALLEST_VISIBLE_SCALE = 0.0001
const OVERSHOOT_PEAK_PROGRESS = 0.57
const PROGRESS_SEARCH_STEPS = 16

type AppearanceAnimation = {
  direction: 'appearing' | 'disappearing' | 'idle'
  progress: number
}

const appearProgressForScale = (scale: number) => {
  let low = 0
  let high = OVERSHOOT_PEAK_PROGRESS
  for (let step = 0; step < PROGRESS_SEARCH_STEPS; step++) {
    const middle = (low + high) / 2
    if (easeOutBack(middle) < scale) low = middle
    else high = middle
  }
  return low
}

type Pose = {
  position: Vector3
  rotation: Quaternion
  scale: number
}

const snapTo = (group: Group, pose: Pose) => {
  group.position.copy(pose.position)
  group.quaternion.copy(pose.rotation)
  group.scale.setScalar(pose.scale)
}

type ImageTargetState = {
  isFound: boolean
  size: { width: number; height: number } | null
}

const ImageTargetContext = createContext<ImageTargetState>({
  isFound: false,
  size: null,
})

export const useImageTarget = () => useContext(ImageTargetContext)

export function ShowOnceFound({ children }: { children: React.ReactNode }) {
  const { isFound } = useImageTarget()
  const [wasFound, setWasFound] = useState(false)
  if (isFound && !wasFound) setWasFound(true)
  return wasFound ? children : null
}

type Props = {
  name: string
  debug?: boolean
  children?: React.ReactNode
}

export function ImageTarget({ name, debug, children }: Props) {
  const ref = useRef<Group>(null)
  const appearance = useRef<Group>(null)
  const appearanceAnimation = useRef<AppearanceAnimation>({
    direction: 'idle',
    progress: 1,
  })
  const latestPose = useRef<Pose>({
    position: new Vector3(),
    rotation: new Quaternion(),
    scale: 1,
  })
  const isGlidingFromHeldPose = useRef(false)
  const [state, setState] = useState<ImageTargetState>({
    isFound: false,
    size: null,
  })

  const finishHiding = () => {
    isGlidingFromHeldPose.current = false
    if (ref.current) ref.current.visible = false
    setState((s) => ({ ...s, isFound: false }))
  }

  useFrame((_, delta) => {
    const animation = appearanceAnimation.current
    if (animation.direction !== 'idle' && appearance.current) {
      const isAppearing = animation.direction === 'appearing'
      const duration = isAppearing ? APPEAR_SECONDS : DISAPPEAR_SECONDS
      animation.progress = Math.min(1, animation.progress + delta / duration)
      const scale = isAppearing
        ? easeOutBack(animation.progress)
        : 1 - easeInBack(animation.progress)
      appearance.current.scale.setScalar(
        Math.max(scale, SMALLEST_VISIBLE_SCALE),
      )
      if (animation.progress === 1) {
        animation.direction = 'idle'
        if (!isAppearing) finishHiding()
      }
    }
  })

  useFrame((_, delta) => {
    const group = ref.current
    if (!group?.visible || !isGlidingFromHeldPose.current) return
    const pose = latestPose.current
    const easing = 1 - Math.exp(-SMOOTHING_SPEED * delta)
    group.position.lerp(pose.position, easing)
    group.quaternion.slerp(pose.rotation, easing)
    group.scale.setScalar(group.scale.x + (pose.scale - group.scale.x) * easing)

    const hasSettled =
      group.position.distanceTo(pose.position) <
        SETTLED_DISTANCE_IN_CARD_HEIGHTS * pose.scale &&
      group.quaternion.angleTo(pose.rotation) < SETTLED_ANGLE_RADIANS
    if (hasSettled) {
      snapTo(group, pose)
      isGlidingFromHeldPose.current = false
    }
  })

  useEffect(() => {
    let pendingHide: ReturnType<typeof setTimeout> | null = null
    const cancelPendingHide = () => {
      if (pendingHide) clearTimeout(pendingHide)
      pendingHide = null
    }
    const startDisappearing = () => {
      pendingHide = null
      appearanceAnimation.current = { direction: 'disappearing', progress: 0 }
    }

    const startAppearing = (fromScale: number) => {
      appearanceAnimation.current = {
        direction: 'appearing',
        progress: appearProgressForScale(fromScale),
      }
      appearance.current?.scale.setScalar(
        Math.max(fromScale, SMALLEST_VISIBLE_SCALE),
      )
    }

    const unsubscribe = subscribeImageTarget(name, (event, detail) => {
      const group = ref.current
      if (!group) return

      if (event === 'lost') {
        cancelPendingHide()
        pendingHide = setTimeout(startDisappearing, LOST_HOLD_SECONDS * 1000)
        return
      }

      cancelPendingHide()
      const { position: p, rotation: r, scale } = detail
      const pose = latestPose.current
      pose.position.set(p.x, p.y, p.z)
      pose.rotation.set(r.x, r.y, r.z, r.w)
      pose.scale = scale

      const wasHidden = !group.visible
      const refoundWhileHeld = event === 'found' && !wasHidden
      if (refoundWhileHeld) isGlidingFromHeldPose.current = true
      if (!isGlidingFromHeldPose.current) snapTo(group, pose)
      group.visible = true

      if (wasHidden) startAppearing(0)
      else if (appearanceAnimation.current.direction === 'disappearing')
        startAppearing(appearance.current?.scale.x ?? 0)

      if (event === 'found') {
        const size =
          detail.scaledWidth && detail.scaledHeight
            ? { width: detail.scaledWidth, height: detail.scaledHeight }
            : null
        setState({ isFound: true, size })
      }
    })

    return () => {
      cancelPendingHide()
      unsubscribe()
    }
  }, [name])

  return (
    <group ref={ref} visible={false}>
      <ImageTargetContext.Provider value={state}>
        {debug && state.size && (
          <mesh>
            <planeGeometry args={[state.size.width, state.size.height]} />
            <meshBasicMaterial
              color="#7611b6"
              transparent
              opacity={0.4}
              depthWrite={false}
            />
          </mesh>
        )}
        <group ref={appearance}>{children}</group>
      </ImageTargetContext.Provider>
    </group>
  )
}
