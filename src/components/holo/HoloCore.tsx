import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

const CYAN = '#38d9ff'
const VIOLET = '#8a70ff'
const VOLT = '#c6ff3d'

const shellVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

// Fresnel rim, fine scan lines and one slow sweep band: the hologram surface.
const shellFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uRim;
  uniform vec3 uCore;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    float fresnel = pow(1.0 - abs(vNormal.z), 2.2);
    float lines = 0.5 + 0.5 * sin(vWorld.y * 46.0 - uTime * 2.4);
    float sweepAt = mod(uTime * 0.45, 3.2) - 1.6;
    float sweep = smoothstep(0.22, 0.0, abs(vWorld.y - sweepAt));
    vec3 color = mix(uCore, uRim, fresnel);
    float alpha = fresnel * 0.85 + lines * 0.07 + sweep * 0.35;
    gl_FragColor = vec4(color + sweep * 0.4, alpha);
  }
`

const beamVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const beamFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float fade = pow(1.0 - vUv.y, 1.6);
    float flicker = 0.85 + 0.15 * sin(uTime * 3.0 + vUv.x * 40.0);
    gl_FragColor = vec4(uColor, fade * 0.2 * flicker);
  }
`

function ringPoints(count: number, radius: number, offset = 0) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + offset
    return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
  })
}

/** Kyara as a hub with its 16 specialist agents: 6 on the inner orbit, 10 on the outer. */
function AgentMesh() {
  const root = useRef<THREE.Group>(null)
  const core = useRef<THREE.Mesh>(null)
  const innerOrbit = useRef<THREE.Group>(null)
  const outerOrbit = useRef<THREE.Group>(null)
  const dust = useRef<THREE.Points>(null)
  const pads = useRef<THREE.Group>(null)
  const pointer = useRef({ x: 0, y: 0 })

  const innerNodes = useMemo(() => ringPoints(6, 1.9), [])
  const outerNodes = useMemo(() => ringPoints(10, 2.9, 0.3), [])

  const spokes = useMemo(() => {
    const positions = new Float32Array(innerNodes.length * 6)
    innerNodes.forEach((node, index) => positions.set([0, 0, 0, node.x, node.y, node.z], index * 6))
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geometry
  }, [innerNodes])

  const dustGeometry = useMemo(() => {
    const count = 420
    const positions = new Float32Array(count * 3)
    for (let index = 0; index < count; index += 1) {
      const radius = 3.4 + Math.random() * 2.6
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions.set(
        [radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi) * 0.7, radius * Math.sin(phi) * Math.sin(theta)],
        index * 3,
      )
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geometry
  }, [])

  const shellMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: shellVertex,
        fragmentShader: shellFragment,
        uniforms: {
          uTime: { value: 0 },
          uRim: { value: new THREE.Color(CYAN) },
          uCore: { value: new THREE.Color(VIOLET) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )

  const beamMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: beamVertex,
        fragmentShader: beamFragment,
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(CYAN) } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )

  useEffect(() => {
    const track = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', track, { passive: true })
    return () => {
      window.removeEventListener('pointermove', track)
      spokes.dispose()
      dustGeometry.dispose()
      shellMaterial.dispose()
      beamMaterial.dispose()
    }
  }, [spokes, dustGeometry, shellMaterial, beamMaterial])

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime
    shellMaterial.uniforms.uTime.value = time
    beamMaterial.uniforms.uTime.value = time

    if (core.current) {
      core.current.rotation.x = time * 0.22
      core.current.rotation.y = time * 0.31
    }
    if (innerOrbit.current) innerOrbit.current.rotation.y = time * 0.32
    if (outerOrbit.current) outerOrbit.current.rotation.y = -time * 0.16
    if (dust.current) dust.current.rotation.y = time * 0.02
    if (pads.current) {
      pads.current.children.forEach((pad, index) => {
        const pulse = 1 + 0.05 * Math.sin(time * 1.6 - index * 0.9)
        pad.scale.setScalar(pulse)
      })
    }
    if (root.current) {
      const ease = Math.min(delta * 3, 1)
      root.current.rotation.y += (pointer.current.x * 0.45 - root.current.rotation.y) * ease
      root.current.rotation.x += (pointer.current.y * 0.22 - root.current.rotation.x) * ease
      root.current.position.y = 0.25 + Math.sin(time * 0.8) * 0.08
    }
  })

  return (
    <>
      <group ref={root}>
        {/* Core */}
        <mesh ref={core}>
          <icosahedronGeometry args={[0.72, 1]} />
          <meshBasicMaterial color={CYAN} wireframe transparent opacity={0.9} />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.34, 2]} />
          <meshBasicMaterial color={VOLT} transparent opacity={0.92} />
        </mesh>
        <mesh material={shellMaterial}>
          <sphereGeometry args={[1.12, 48, 48]} />
        </mesh>

        {/* Inner orbit: 6 agents wired to the core */}
        <group rotation={[0.5, 0, 0.2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.9, 0.006, 8, 160]} />
            <meshBasicMaterial color={CYAN} transparent opacity={0.45} />
          </mesh>
          <group ref={innerOrbit}>
            <lineSegments geometry={spokes}>
              <lineBasicMaterial color={CYAN} transparent opacity={0.28} />
            </lineSegments>
            {innerNodes.map((node, index) => (
              <mesh key={index} position={node}>
                <sphereGeometry args={[0.085, 20, 20]} />
                <meshBasicMaterial color={CYAN} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Outer orbit: 10 agents */}
        <group rotation={[-0.35, 0, -0.16]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.9, 0.005, 8, 200]} />
            <meshBasicMaterial color={VIOLET} transparent opacity={0.5} />
          </mesh>
          <group ref={outerOrbit}>
            {outerNodes.map((node, index) => (
              <mesh key={index} position={node}>
                <octahedronGeometry args={[0.075, 0]} />
                <meshBasicMaterial color={VOLT} />
              </mesh>
            ))}
          </group>
        </group>
      </group>

      {/* Projector base and light cone */}
      <group position={[0, -3.05, 0]}>
        <group ref={pads} rotation={[-Math.PI / 2, 0, 0]}>
          {[0.7, 1.3, 1.9].map((radius) => (
            <mesh key={radius}>
              <ringGeometry args={[radius, radius + 0.025, 96]} />
              <meshBasicMaterial color={CYAN} transparent opacity={0.55} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, 1.5, 0]} material={beamMaterial}>
          <cylinderGeometry args={[2.3, 0.7, 3, 64, 1, true]} />
        </mesh>
      </group>

      <points ref={dust} geometry={dustGeometry}>
        <pointsMaterial color="#b9c8ff" size={0.028} sizeAttenuation transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  )
}

export default function HoloCore({ active }: { active: boolean }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.3, 9.2], fov: 40 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <AgentMesh />
    </Canvas>
  )
}
