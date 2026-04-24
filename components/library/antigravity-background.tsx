"use client"

/**
 * AntigravityBackground — Phase-19 WebGL ambient layer.
 *
 * A "magnetic ring" particle field rendered with React Three Fiber,
 * based on the Antigravity reference component from the brief. The
 * particles orbit the cursor on interaction and slowly drift when
 * idle, giving the Biblioteca Virtual a premium, alive feel without
 * distracting from the book cards.
 *
 * Integration contract:
 *   - Mounted as `position:absolute inset-0 z-0 pointer-events-none`
 *     from the consumer (VirtualLibraryHub).
 *   - Renders nothing when `prefers-reduced-motion` is set — we fall
 *     back to a soft gradient so the page still feels intentional.
 *   - The Canvas itself uses `frameloop="demand"` **disabled** (we
 *     animate every frame) but we cap `dpr` to 1.5 so mid-range GPUs
 *     don't melt.
 *
 * Accessibility: the whole field is `aria-hidden` — it's purely
 * decorative and screen readers should skip it entirely.
 */

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"

interface AntigravityProps {
  count?: number
  magnetRadius?: number
  ringRadius?: number
  waveSpeed?: number
  waveAmplitude?: number
  particleSize?: number
  lerpSpeed?: number
  color?: string
  autoAnimate?: boolean
  particleVariance?: number
  rotationSpeed?: number
  depthFactor?: number
  pulseSpeed?: number
  particleShape?: "capsule" | "sphere" | "box" | "tetrahedron"
  fieldStrength?: number
}

/* -------------------------------------------------------------------------- */
/*                             Inner R3F component                            */
/* -------------------------------------------------------------------------- */

/**
 * AntigravityInner lives inside <Canvas>. It owns the instanced mesh
 * and mutates `InstancedMesh.instanceMatrix` directly on every frame.
 * Keeping it as a child component (rather than inlining) is what lets
 * us call `useThree` / `useFrame` without leaking outside the R3F
 * reconciler's scope.
 */
function AntigravityInner({
  count = 220,
  magnetRadius = 10,
  ringRadius = 10,
  waveSpeed = 0.4,
  waveAmplitude = 1,
  particleSize = 1.6,
  lerpSpeed = 0.1,
  color = "#9b6bff",
  autoAnimate = true,
  particleVariance = 1,
  rotationSpeed = 0.08,
  depthFactor = 1,
  pulseSpeed = 3,
  particleShape = "capsule",
  fieldStrength = 10,
}: AntigravityProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const { viewport } = useThree()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const lastMousePos = useRef({ x: 0, y: 0 })
  const lastMouseMoveTime = useRef(0)
  const virtualMouse = useRef({ x: 0, y: 0 })

  const particles = useMemo(() => {
    const temp: Array<{
      t: number
      factor: number
      speed: number
      mx: number
      my: number
      mz: number
      cx: number
      cy: number
      cz: number
      vx: number
      vy: number
      vz: number
      randomRadiusOffset: number
    }> = []
    const width = viewport.width || 100
    const height = viewport.height || 100
    for (let i = 0; i < count; i++) {
      const t = Math.random() * 100
      const factor = 20 + Math.random() * 100
      const speed = 0.01 + Math.random() / 200
      const x = (Math.random() - 0.5) * width
      const y = (Math.random() - 0.5) * height
      const z = (Math.random() - 0.5) * 20
      const randomRadiusOffset = (Math.random() - 0.5) * 2
      temp.push({
        t,
        factor,
        speed,
        mx: x,
        my: y,
        mz: z,
        cx: x,
        cy: y,
        cz: z,
        vx: 0,
        vy: 0,
        vz: 0,
        randomRadiusOffset,
      })
    }
    return temp
    // We intentionally re-seed particles when the viewport changes so
    // field coverage stays consistent across resize events.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, viewport.width, viewport.height])

  useFrame((state) => {
    const mesh = meshRef.current
    if (!mesh) return
    const { viewport: v, pointer: m } = state
    const mouseDist = Math.sqrt(
      Math.pow(m.x - lastMousePos.current.x, 2) +
        Math.pow(m.y - lastMousePos.current.y, 2)
    )
    if (mouseDist > 0.001) {
      lastMouseMoveTime.current = Date.now()
      lastMousePos.current = { x: m.x, y: m.y }
    }

    let destX = (m.x * v.width) / 2
    let destY = (m.y * v.height) / 2
    if (autoAnimate && Date.now() - lastMouseMoveTime.current > 2000) {
      const time = state.clock.getElapsedTime()
      destX = Math.sin(time * 0.5) * (v.width / 4)
      destY = Math.cos(time * 0.5 * 2) * (v.height / 4)
    }

    const smoothFactor = 0.05
    virtualMouse.current.x += (destX - virtualMouse.current.x) * smoothFactor
    virtualMouse.current.y += (destY - virtualMouse.current.y) * smoothFactor
    const targetX = virtualMouse.current.x
    const targetY = virtualMouse.current.y
    const globalRotation = state.clock.getElapsedTime() * rotationSpeed

    particles.forEach((particle, i) => {
      // eslint-disable-next-line prefer-const
      let { t, mx, my, mz, randomRadiusOffset } = particle
      t = particle.t += particle.speed / 2
      const projectionFactor = 1 - particle.cz / 50
      const projectedTargetX = targetX * projectionFactor
      const projectedTargetY = targetY * projectionFactor
      const dx = mx - projectedTargetX
      const dy = my - projectedTargetY
      const dist = Math.sqrt(dx * dx + dy * dy)
      const targetPos = { x: mx, y: my, z: mz * depthFactor }

      if (dist < magnetRadius) {
        const angle = Math.atan2(dy, dx) + globalRotation
        const wave = Math.sin(t * waveSpeed + angle) * (0.5 * waveAmplitude)
        const deviation = randomRadiusOffset * (5 / (fieldStrength + 0.1))
        const currentRingRadius = ringRadius + wave + deviation
        targetPos.x = projectedTargetX + currentRingRadius * Math.cos(angle)
        targetPos.y = projectedTargetY + currentRingRadius * Math.sin(angle)
        targetPos.z =
          mz * depthFactor + Math.sin(t) * (1 * waveAmplitude * depthFactor)
      }

      particle.cx += (targetPos.x - particle.cx) * lerpSpeed
      particle.cy += (targetPos.y - particle.cy) * lerpSpeed
      particle.cz += (targetPos.z - particle.cz) * lerpSpeed
      dummy.position.set(particle.cx, particle.cy, particle.cz)
      dummy.lookAt(projectedTargetX, projectedTargetY, particle.cz)
      dummy.rotateX(Math.PI / 2)

      const currentDistToMouse = Math.sqrt(
        Math.pow(particle.cx - projectedTargetX, 2) +
          Math.pow(particle.cy - projectedTargetY, 2)
      )
      const distFromRing = Math.abs(currentDistToMouse - ringRadius)
      const scaleFactor = Math.max(0, Math.min(1, 1 - distFromRing / 10))
      const finalScale =
        scaleFactor *
        (0.8 + Math.sin(t * pulseSpeed) * 0.2 * particleVariance) *
        particleSize
      dummy.scale.set(finalScale, finalScale, finalScale)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined as unknown as THREE.BufferGeometry, undefined as unknown as THREE.Material, count]}
    >
      {particleShape === "capsule" && (
        <capsuleGeometry args={[0.1, 0.4, 4, 8]} />
      )}
      {particleShape === "sphere" && <sphereGeometry args={[0.2, 16, 16]} />}
      {particleShape === "box" && <boxGeometry args={[0.3, 0.3, 0.3]} />}
      {particleShape === "tetrahedron" && <tetrahedronGeometry args={[0.3]} />}
      <meshBasicMaterial color={color} transparent opacity={0.85} />
    </instancedMesh>
  )
}

/* -------------------------------------------------------------------------- */
/*                               Public wrapper                               */
/* -------------------------------------------------------------------------- */

/**
 * AntigravityBackground is the *consumer-facing* export. It:
 *
 *   1. Gates the heavy R3F tree behind `prefers-reduced-motion` so
 *      users who opt out of animation get a calm gradient instead.
 *   2. Defers mount until the component is in the DOM — avoids
 *      hydration mismatches (R3F touches the canvas APIs on mount).
 *   3. Constrains DPR to [1, 1.5] so mid-range laptops don't thrash.
 */
export function AntigravityBackground(props: AntigravityProps) {
  const [ready, setReady] = useState(false)
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    setReady(true)
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  if (!ready || reduced) {
    // Soft gradient fallback so the page still has "weight" on
    // reduced-motion or before hydration.
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(60% 55% at 50% 45%, color-mix(in oklab, var(--sidebar-brand) 18%, transparent) 0%, transparent 70%)",
        }}
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none"
    >
      <Canvas
        camera={{ position: [0, 0, 50], fov: 35 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <AntigravityInner {...props} />
      </Canvas>
    </div>
  )
}
