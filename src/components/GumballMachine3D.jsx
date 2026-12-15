
import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from '@react-three/drei'

import {
  playDispenseRollSound,
  playHoHoHoSound,
} from '../utils/santaAudio.js'

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const MODEL_PATH = '/models/gumball_machine_2.glb'
const MODEL_ZOOM = 18
const SHOW_ASSIGNMENT_CARD = true
const HIDE_STAND = true
const ANIM_DURATION_SEC = 3.5

const BALL_COLORS = [
  '#e63946',
  '#4361ee',
  '#2a9d8f',
  '#f4a261',
  '#9b5de5',
  '#ff006e',
  '#ffbe0b',
  '#06d6a0',
]

function getRandomBallColor(excludeColor = null) {
  const availableColors = BALL_COLORS.filter(
    (color) => color !== excludeColor
  )

  return availableColors[
    Math.floor(Math.random() * availableColors.length)
  ]
}

// --------------------------------------------------
// ERROR BOUNDARY
// --------------------------------------------------

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = {
      hasError: false,
      message: '',
    }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Could not load 3D gumball machine.',
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
            color: '#1e1b18',
            textAlign: 'center',
          }}
        >
          <p style={{ margin: '0 0 0.4rem', fontWeight: 600 }}>
            3D Model Unavailable
          </p>

          <p style={{ margin: 0, fontSize: '0.875rem', opacity: 0.8 }}>
            {this.state.message}
          </p>
        </div>
      )
    }

    return this.props.children
  }
}

// --------------------------------------------------
// MODEL HELPERS
// --------------------------------------------------

function stripStandMeshes(root) {
  const meshes = []

  root.traverse((obj) => {
    if (!obj.isMesh) return

    const box = new THREE.Box3().setFromObject(obj)
    const center = new THREE.Vector3()
    const size = new THREE.Vector3()

    box.getCenter(center)
    box.getSize(size)

    meshes.push({ obj, box, center, size })
  })

  if (meshes.length === 0) return

  const standKeywords = [
    'stand',
    'pole',
    'leg',
    'tripod',
    'pedestal',
    'column',
  ]

  meshes.forEach(({ obj }) => {
    const label = `${obj.name || ''} ${
      obj.parent?.name || ''
    } ${obj.material?.name || ''}`.toLowerCase()

    if (standKeywords.some((word) => label.includes(word))) {
      obj.visible = false
    }
  })

  const remaining = meshes.filter(({ obj }) => obj.visible)

  if (remaining.length > 1) {
    const totalBox = new THREE.Box3()

    remaining.forEach(({ box }) => totalBox.union(box))

    const totalSize = new THREE.Vector3()
    totalBox.getSize(totalSize)

    const standCutoffY = totalBox.min.y + totalSize.y * 0.55

    remaining.forEach(({ obj, center, size }) => {
      const isNarrowLowerPart =
        center.y < standCutoffY &&
        Math.max(size.x, size.z) < totalSize.y * 0.35

      if (isNarrowLowerPart) {
        obj.visible = false
      }
    })
  }
}

// --------------------------------------------------
// 3D GUMBALL MODEL
// --------------------------------------------------

function GumballModel({
  isAnimating,
  replayTick,
  incomingBallTick,
  incomingBallColor,
  outgoingBallColor,
  onBoundsReady,
  onRollComplete,
}) {
  const { scene } = useGLTF(MODEL_PATH)

  const outerRef = useRef()
  const dispensedBallRef = useRef()
  const incomingBallRef = useRef()

  const incomingElapsedRef = useRef(0)
  const incomingActiveRef = useRef(false)

  const animElapsedRef = useRef(0)
  const completedCurrentRunRef = useRef(false)

  const {
    normalizedScene,
    fittedSize,
    knobMeshes,
    baseKnobRotations,
  } = useMemo(() => {
    const cloned = scene.clone(true)

    if (HIDE_STAND) {
      stripStandMeshes(cloned)
    }

    const foundKnobs = []
    const foundBaseRots = []

    const knobKeywords = [
      'knob',
      'crank',
      'handle',
      'lever',
      'turn',
    ]

    cloned.traverse((obj) => {
      if (!obj.isMesh) return

      const label = `${obj.name || ''} ${
        obj.parent?.name || ''
      }`.toLowerCase()

      if (knobKeywords.some((word) => label.includes(word))) {
        foundKnobs.push(obj)
        foundBaseRots.push(obj.rotation.clone())
      }
    })

    const box = new THREE.Box3().setFromObject(cloned)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()

    box.getSize(size)
    box.getCenter(center)

    const maxDim = Math.max(size.x, size.y, size.z) || 1
    const targetHeight = 2.8 * MODEL_ZOOM
    const autoScale = targetHeight / maxDim

    cloned.scale.setScalar(autoScale)

    cloned.position.set(
      -center.x * autoScale,
      -center.y * autoScale,
      -center.z * autoScale
    )

    const scaledBox = new THREE.Box3().setFromObject(cloned)
    const scaledSize = new THREE.Vector3()

    scaledBox.getSize(scaledSize)

    return {
      normalizedScene: cloned,
      fittedSize: scaledSize,
      knobMeshes: foundKnobs,
      baseKnobRotations: foundBaseRots,
    }
  }, [scene])

  // Inform the parent about the model dimensions.
  useEffect(() => {
    onBoundsReady?.(fittedSize)
  }, [fittedSize, onBoundsReady])

  // Start incoming ball animation whenever wishlist is saved.
  useEffect(() => {
    if (!incomingBallTick) return

    incomingElapsedRef.current = 0
    incomingActiveRef.current = true

    if (incomingBallRef.current) {
      incomingBallRef.current.visible = true
    }
  }, [incomingBallTick])

  // Reset outgoing ball animation for every new roll or replay.
  useEffect(() => {
    if (!isAnimating) return

    animElapsedRef.current = 0
    completedCurrentRunRef.current = false
  }, [replayTick, isAnimating])

  // Animation loop.
  useFrame((_, delta) => {
    const group = outerRef.current
    const outgoingBall = dispensedBallRef.current
    const incomingBall = incomingBallRef.current

    if (!group) return

    const safeDelta = Math.min(delta, 0.05)

    // ----------------------------------------------
    // INCOMING BALL
    // ----------------------------------------------

    if (
      incomingActiveRef.current &&
      incomingBall &&
      fittedSize
    ) {
      incomingElapsedRef.current += safeDelta

      const duration = 1.25

      const progress = Math.min(
        incomingElapsedRef.current / duration,
        1
      )

      const eased = 1 - Math.pow(1 - progress, 3)

      const startY = fittedSize.y * 0.23
      const endY = fittedSize.y * 0.08

      const startZ = -fittedSize.z * 0.58
      const endZ = -fittedSize.z * 0.20

      incomingBall.visible = true

      incomingBall.position.set(
        Math.sin(eased * Math.PI) * fittedSize.x * 0.08,
        THREE.MathUtils.lerp(startY, endY, eased),
        THREE.MathUtils.lerp(startZ, endZ, eased)
      )

      incomingBall.rotation.x += safeDelta * 8
      incomingBall.rotation.z += safeDelta * 5

      if (progress >= 1) {
        incomingActiveRef.current = false
        incomingBall.visible = false
      }
    }

    // ----------------------------------------------
    // OUTGOING BALL AND MACHINE ANIMATION
    // ----------------------------------------------

    if (isAnimating) {
      animElapsedRef.current += safeDelta

      const t = animElapsedRef.current

      if (t < ANIM_DURATION_SEC) {
        const p = t / ANIM_DURATION_SEC

        const turnAngle =
          Math.sin(p * Math.PI) * Math.PI * 2

        knobMeshes.forEach((knob, idx) => {
          const baseRot = baseKnobRotations[idx]

          if (baseRot) {
            knob.rotation.z = baseRot.z + turnAngle
          }
        })

        const decay = 1 - p

        group.rotation.y = Math.sin(p * Math.PI) * 0.1

        group.position.x =
          Math.sin(t * 42) * fittedSize.x * 0.015 * decay

        if (outgoingBall && fittedSize) {
          outgoingBall.visible = true

          const startY = fittedSize.y * 0.15
          const startZ = -fittedSize.z * 0.45

          const dropOffset =
            -p * fittedSize.y * 0.14 +
            Math.abs(Math.sin(p * Math.PI * 2.5)) *
              fittedSize.y *
              0.04 *
              (1 - p)

          const rollOutZ =
            startZ - p * fittedSize.z * 0.35

          outgoingBall.position.set(
            0,
            startY + dropOffset,
            rollOutZ
          )

          outgoingBall.rotation.x -= safeDelta * 10
        }

        return
      }

      if (!completedCurrentRunRef.current) {
        completedCurrentRunRef.current = true
        onRollComplete?.()
      }
    }

    // ----------------------------------------------
    // RESET MACHINE POSITION
    // ----------------------------------------------

    group.position.x *= 0.82
    group.rotation.y *= 0.85

    knobMeshes.forEach((knob, idx) => {
      const baseRot = baseKnobRotations[idx]

      if (baseRot) {
        knob.rotation.z +=
          (baseRot.z - knob.rotation.z) * 0.2
      }
    })

    if (outgoingBall) {
      outgoingBall.visible = false
    }
  })

  const ballRadius = fittedSize
    ? fittedSize.x * 0.035
    : 1.2

  return (
    <group ref={outerRef}>
      <primitive object={normalizedScene} />

      {/* OUTGOING BALL */}
      <mesh ref={dispensedBallRef} visible={false}>
        <sphereGeometry args={[ballRadius, 24, 24]} />

        <meshStandardMaterial
          color={outgoingBallColor}
          roughness={0.22}
          metalness={0.12}
        />
      </mesh>

      {/* INCOMING BALL */}
      <mesh ref={incomingBallRef} visible={false}>
        <sphereGeometry args={[ballRadius, 24, 24]} />

        <meshStandardMaterial
          color={incomingBallColor}
          roughness={0.22}
          metalness={0.12}
        />
      </mesh>
    </group>
  )
}

// --------------------------------------------------
// CAMERA
// --------------------------------------------------

function FitCameraToModel({ fittedSize, controlsRef }) {
  const { camera, size } = useThree()

  const isMobile = size.width < 768

  useEffect(() => {
    if (!fittedSize) return

    const fovRad = THREE.MathUtils.degToRad(
      camera.fov || 40
    )

    const heightMultiplier = isMobile ? 0.55 : 0.42

    const dist =
      (fittedSize.y * heightMultiplier) /
      Math.tan(fovRad / 2)

    camera.position.set(
      0,
      fittedSize.y * 0.22,
      -dist
    )

    camera.updateProjectionMatrix()

    if (controlsRef.current) {
      if (isMobile) {
        controlsRef.current.target.set(0, 8, 0)
      } else {
        controlsRef.current.target.set(-15, 8, 8)
      }

      controlsRef.current.update()
    }
  }, [fittedSize, camera, controlsRef, isMobile])

  return null
}

useGLTF.preload(MODEL_PATH)

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function GumballMachine3D({
  registrationStatus,
  assignmentData,
  revealing,
  onReveal,
  incomingBallTick = 0,
}) {
  // Animation states
  const [dispensing, setDispensing] = useState(false)
  const [replaying, setReplaying] = useState(false)
  const [hasCompletedReveal, setHasCompletedReveal] = useState(false)

  // Animation counters
  const [replayTick, setReplayTick] = useState(0)

  // Model and UI states
  const [fittedSize, setFittedSize] = useState(null)
  const [cardMinimized, setCardMinimized] = useState(false)
  const [soundMuted, setSoundMuted] = useState(false)

  // Random ball colors
  const [incomingBallColor, setIncomingBallColor] = useState(
    () => getRandomBallColor()
  )

  const [outgoingBallColor, setOutgoingBallColor] = useState(
    () => getRandomBallColor()
  )

  const timerRef = useRef(null)
  const controlsRef = useRef()

  // ----------------------------------------------
  // DERIVED STATES
  // ----------------------------------------------

  const isClosed = registrationStatus === 'closed'

  const isRevealed = Boolean(
    isClosed && assignmentData?.revealed
  )

  const isAnimating = dispensing || revealing || replaying

  const hasAssignmentCard =
    isRevealed && hasCompletedReveal

  // ----------------------------------------------
  // CLEANUP
  // ----------------------------------------------

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  // ----------------------------------------------
  // INCOMING BALL COLOR
  // ----------------------------------------------

  useEffect(() => {
    if (!incomingBallTick) return

    setIncomingBallColor(() => getRandomBallColor())
  }, [incomingBallTick])

  // ----------------------------------------------
  // SHOW PREVIOUSLY REVEALED ASSIGNMENT
  // ----------------------------------------------

  useEffect(() => {
    if (
      isRevealed &&
      !dispensing &&
      !revealing &&
      !replaying
    ) {
      setHasCompletedReveal(true)
    }
  }, [
    isRevealed,
    dispensing,
    revealing,
    replaying,
  ])

  // ----------------------------------------------
  // TIMER
  // ----------------------------------------------

  function scheduleEnd(setter, ms = ANIM_DURATION_SEC * 1000 + 150) {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }

    timerRef.current = setTimeout(() => {
      setter(false)
      timerRef.current = null
    }, ms)
  }

  // ----------------------------------------------
  // ANIMATION COMPLETE
  // ----------------------------------------------

  function handleRollComplete() {
    playHoHoHoSound(soundMuted)
    setHasCompletedReveal(true)
  }

  // ----------------------------------------------
  // DISPENSE NEW ASSIGNMENT
  // ----------------------------------------------

  async function handleBecomeSanta() {
    if (isAnimating || isRevealed) return

    // Generate a random outgoing color different from incoming.
    setOutgoingBallColor(
      getRandomBallColor(incomingBallColor)
    )

    setDispensing(true)

    setReplayTick((n) => n + 1)

    playDispenseRollSound(soundMuted)

    try {
      await onReveal?.()
    } finally {
      scheduleEnd(setDispensing)
    }
  }

  // ----------------------------------------------
  // REPLAY ANIMATION ONLY
  // ----------------------------------------------

  function handleReplayVisual() {
    if (isAnimating || !isRevealed) return

    // New random color for every replay.
    setOutgoingBallColor(
      getRandomBallColor(incomingBallColor)
    )

    setReplayTick((n) => n + 1)

    setReplaying(true)

    playDispenseRollSound(soundMuted)

    scheduleEnd(setReplaying)
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <section
      className="room-card gumball-section"
      aria-label="3D Secret Santa Gumball Machine"
    >
      <h2>Secret Santa Gumball Machine</h2>

      <div className="gumball-3d-stage">
        <div className="gumball-canvas-wrap">
          <CanvasErrorBoundary>
            <Canvas
              dpr={[1, 2]}
              camera={{
                position: [0, 1, -15],
                fov: 40,
                near: 0.1,
                far: 5000,
              }}
              gl={{
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.15,
              }}
            >
              <hemisphereLight
                args={['#ffffff', '#d6cfc4', 1.7]}
              />

              <directionalLight
                position={[4, 7, -6]}
                intensity={2.2}
                color="#fffbeb"
              />

              <directionalLight
                position={[-5, 3, -4]}
                intensity={1.2}
                color="#e0f2fe"
              />

              <Environment resolution={256} frames={1}>
                <Lightformer
                  form="rect"
                  intensity={2.2}
                  color="#ffffff"
                  scale={[8, 4, 1]}
                  position={[0, 5, -3]}
                  rotation={[Math.PI / 3, 0, 0]}
                />

                <Lightformer
                  form="rect"
                  intensity={1.5}
                  color="#fef3c7"
                  scale={[5, 4, 1]}
                  position={[5, 2, -3]}
                  rotation={[0, (Math.PI * 2) / 3, 0]}
                />

                <Lightformer
                  form="rect"
                  intensity={1.4}
                  color="#e0f2fe"
                  scale={[5, 4, 1]}
                  position={[-5, 2, -3]}
                  rotation={[0, -(Math.PI * 2) / 3, 0]}
                />
              </Environment>

              <Suspense fallback={null}>
                <GumballModel
                  isAnimating={isAnimating}
                  replayTick={replayTick}
                  incomingBallTick={incomingBallTick}
                  incomingBallColor={incomingBallColor}
                  outgoingBallColor={outgoingBallColor}
                  onBoundsReady={setFittedSize}
                  onRollComplete={handleRollComplete}
                />
              </Suspense>

              <FitCameraToModel
                fittedSize={fittedSize}
                controlsRef={controlsRef}
              />

              <OrbitControls
                ref={controlsRef}
                enablePan={false}
                minDistance={20}
                maxDistance={65}
              />
            </Canvas>
          </CanvasErrorBoundary>
        </div>

        {/* -------------------------------------- */}
        {/* ASSIGNMENT CARD */}
        {/* -------------------------------------- */}

        {SHOW_ASSIGNMENT_CARD && (
          <div
            className={`lux-floating-card ${
              cardMinimized
                ? 'lux-floating-card--compact'
                : ''
            }`}
          >
            <div
              className={`lux-card-top ${
                cardMinimized
                  ? 'lux-card-top--compact'
                  : ''
              }`}
            >
              {!cardMinimized && (
                <span className="lux-chip">
                  ✦ Atelier Match
                </span>
              )}

              <div
                style={{
                  display: 'flex',
                  gap: '0.4rem',
                }}
              >
                <button
                  type="button"
                  className="lux-pill-btn"
                  onClick={() => setSoundMuted((m) => !m)}
                  title={
                    soundMuted ? 'Unmute sounds' : 'Mute sounds'
                  }
                >
                  {soundMuted ? '🔇 Muted' : '🔔 Sound'}
                </button>

                <button
                  type="button"
                  className="lux-pill-btn"
                  onClick={() =>
                    setCardMinimized((prev) => !prev)
                  }
                >
                  {cardMinimized ? 'Show' : 'Hide'}
                </button>
              </div>
            </div>

            {!cardMinimized && (
              <div
                className="gumball-base"
                style={{
                  background: 'none',
                  boxShadow: 'none',
                  padding: 0,
                }}
              >
                {!isClosed ? (
                  <div className="lux-cta-well">
                    <p className="lux-cta-copy">
                      Wishes are still being gathered. Once the
                      admin closes registration, turn the crank
                      to reveal your match.
                    </p>
                  </div>
                ) : !hasAssignmentCard ? (
                  <div className="lux-cta-well">
                    <p className="lux-cta-copy">
                      Registration is closed and your wish ball
                      is ready to dispense.
                    </p>

                    <button
                      type="button"
                      className="primary-button"
                      style={{ width: '100%' }}
                      onClick={handleBecomeSanta}
                      disabled={isAnimating}
                    >
                      {isAnimating
                        ? 'Dispensing your wish ball...'
                        : 'Become a Secret Santa'}
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="lux-recipient-well">
                      <p className="lux-recipient-label">
                        YOUR ASSIGNED RECIPIENT
                      </p>

                      <div className="lux-recipient-header">
                        <h3 className="lux-recipient-name">
                          {assignmentData.recipient_name}
                        </h3>

                        <button
                          type="button"
                          className="lux-pill-btn"
                          onClick={handleReplayVisual}
                          disabled={isAnimating}
                        >
                          {replaying ? 'Rolling...' : '↻ Replay'}
                        </button>
                      </div>
                    </div>

                    <p className="lux-wishlist-title">
                      Wishlist Notes
                    </p>

                    {Array.isArray(assignmentData.wishlist) &&
                    assignmentData.wishlist.length > 0 ? (
                      <ul className="lux-wishlist-list">
                        {assignmentData.wishlist.map(
                          (item, idx) => (
                            <li
                              key={idx}
                              className="lux-wishlist-card"
                            >
                              <strong className="lux-wishlist-q">
                                {item.question}
                              </strong>

                              <p className="lux-wishlist-a">
                                {item.answer}
                              </p>
                            </li>
                          )
                        )}
                      </ul>
                    ) : (
                      <p className="lux-cta-copy">
                        No wishlist answers submitted.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
