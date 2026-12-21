/**
 * @description The WebGL "full-stack core": three stacked layers joined by moving data packets, orbited by
 * rings and set in a particle field. This file is loaded on demand so three.js stays out of the main bundle.
 */

import * as THREE from "three"

const MOBILE_WIDTH = 768
const LAYER_COUNT = 3
const LAYER_SPACING = 1.05
const LAYER_RADIUS = 1.55
const PACKET_COUNT = 16
const PACKET_TRAVEL = 1.45
const POSE_SPEED = 2.6
const SPIN_SPEED = 0.14
const SPIN_BOOST = 2.4
const SPIN_BOOST_DECAY = 1.6

// Rendering budget: the scene sits behind the whole UI, so it must never compete with scrolling and clicks.
const MAX_FPS = 60
// While the visitor scrolls, hovers a card or changes section, the page itself needs the GPU, so the backdrop
// briefly drops to 30fps. Its motion is slow enough that this is hard to notice, and it frees the GPU for the UI.
const INTERACTION_FPS = 30
// With no input for a few seconds nothing on screen follows the visitor, so the slow ambient motion runs at 30fps,
// roughly halving the scene's idle GPU cost. Any pointer movement brings 60fps straight back for the parallax.
const IDLE_FPS = 30
const IDLE_AFTER_MS = 3000
const BUSY_AFTER_SCROLL_MS = 450
const BUSY_AFTER_CARD_HOVER_MS = 300
const BUSY_AFTER_SECTION_CHANGE_MS = 1100
const INTERACTIVE_CARD_SELECTOR = [
    ".article-cards-item", ".article-facts-item", ".article-info-list-item", ".article-portfolio-item",
    ".article-skills-item", ".article-stack-item", ".article-testimonials-item", ".article-thread-item-content",
    ".article-timeline-item-info-for-timelines", ".article-portfolio-ring"
].join(",")
// Render at the screen's real sharpness (up to 2x). Only a device that keeps struggling is stepped down, and never
// below 1x, so the scene is never blurrier than a standard-resolution screen.
const MAX_PIXEL_RATIO = 2
const MIN_PIXEL_RATIO = 1
const PIXEL_RATIO_STEP = 0.25
const SLOW_FRAME_MS = 30
const FAST_FRAME_MS = 18
// About 0.75s at 60fps: a struggling device steps down quickly instead of stuttering for the first few seconds.
const FRAME_SAMPLE_SIZE = 45
// Devices with few cores or little memory usually have an integrated GPU, so they start a step lower.
const WEAK_DEVICE_PIXEL_RATIO = 1.5

const _isWeakDevice = () => {
    const cores = navigator.hardwareConcurrency || 8
    const memory = navigator.deviceMemory || 8
    return cores <= 4 || memory <= 4
}

const POSE_HERO = {x: 2.75, y: 0.05, z: 0, scale: 1.08}
// On wide screens the About text leaves more room, so the stack sits a little further right.
const POSE_HERO_WIDE = {x: 3.7, y: 0.05, z: 0, scale: 1.08}
const HERO_WIDE_MIN_WIDTH = 1200
// Screen pixels to push the About stack down. Converted to scene units from the camera's view height at the stack's depth.
const HERO_DROP_PX = 10
const CAMERA_FOV = 42
const CAMERA_DISTANCE = 9.5
const _heroPoseCache = {key: null, pose: null}

const _getHeroPose = (width) => {
    const base = width >= HERO_WIDE_MIN_WIDTH ? POSE_HERO_WIDE : POSE_HERO
    const height = window.innerHeight || 1
    const key = base === POSE_HERO_WIDE ? "wide-" + height : "normal-" + height
    if(_heroPoseCache.key !== key) {
        const viewHeight = 2 * CAMERA_DISTANCE * Math.tan(CAMERA_FOV * Math.PI / 360)
        _heroPoseCache.key = key
        _heroPoseCache.pose = {...base, y: base.y - HERO_DROP_PX * viewHeight / height}
    }
    return _heroPoseCache.pose
}
const POSES_DESKTOP = [
    {x: 4.1, y: 1.0, z: -2.2, scale: 0.86},
    {x: -4.1, y: -0.7, z: -2.6, scale: 0.86},
    {x: 3.9, y: -1.0, z: -3.0, scale: 0.9},
    {x: -3.9, y: 1.0, z: -2.4, scale: 0.84},
]
const POSE_MOBILE_HERO = {x: 0, y: 1.75, z: -2.2, scale: 0.72}
const POSE_MOBILE = {x: 0, y: 0.4, z: -4.5, scale: 0.8}

const _getPose = (sectionIndex, width) => {
    const isMobile = width < MOBILE_WIDTH
    if(sectionIndex <= 0)
        return isMobile ? POSE_MOBILE_HERO : _getHeroPose(width)
    if(isMobile)
        return POSE_MOBILE
    return POSES_DESKTOP[(sectionIndex - 1) % POSES_DESKTOP.length]
}

export const createScene = (canvas, {animate = true} = {}) => {
    const isWeakDevice = _isWeakDevice()
    // On a 2x+ screen the pixels are already small enough that MSAA is barely visible but costs a lot of GPU time.
    const antialias = (window.devicePixelRatio || 1) < 2 && !isWeakDevice
    const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias, powerPreference: "high-performance"})
    renderer.setClearColor(0x000000, 0)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x060a14, 0.055)

    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100)
    camera.position.set(0, 0.4, CAMERA_DISTANCE)

    const keyLight = new THREE.PointLight(0xffffff, 60, 30)
    keyLight.position.set(4, 5, 6)
    const accentLight = new THREE.PointLight(0xffffff, 40, 30)
    accentLight.position.set(-5, -3, 4)
    scene.add(new THREE.AmbientLight(0xffffff, 0.45), keyLight, accentLight)

    const primaryMaterials = []
    const accentMaterials = []

    const core = new THREE.Group()
    scene.add(core)

    // The stack: one hexagonal slab per layer, each drawn as glass plus a glowing outline.
    const slabGeometry = new THREE.CylinderGeometry(LAYER_RADIUS, LAYER_RADIUS, 0.16, 6)
    const slabEdges = new THREE.EdgesGeometry(slabGeometry)
    const layers = Array.from({length: LAYER_COUNT}, (_, index) => {
        const slabMaterial = new THREE.MeshStandardMaterial({transparent: true, opacity: 0.3, metalness: 0.5, roughness: 0.25})
        const edgeMaterial = new THREE.LineBasicMaterial({transparent: true, opacity: 0.95})
        const isPrimary = index % 2 === 0
        ;(isPrimary ? primaryMaterials : accentMaterials).push(slabMaterial, edgeMaterial)

        const layer = new THREE.Group()
        layer.add(new THREE.Mesh(slabGeometry, slabMaterial), new THREE.LineSegments(slabEdges, edgeMaterial))
        layer.position.y = (index - (LAYER_COUNT - 1) / 2) * LAYER_SPACING
        core.add(layer)
        return layer
    })

    // Data packets running between the layers.
    const packetMaterial = new THREE.MeshBasicMaterial()
    accentMaterials.push(packetMaterial)
    const packetGeometry = new THREE.SphereGeometry(0.045, 10, 10)
    const packets = Array.from({length: PACKET_COUNT}, (_, index) => {
        const mesh = new THREE.Mesh(packetGeometry, packetMaterial)
        const angle = index / PACKET_COUNT * Math.PI * 2
        const radius = 0.45 + (index % 3) * 0.3
        mesh.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
        core.add(mesh)
        return {mesh, offset: index / PACKET_COUNT, speed: 0.22 + (index % 4) * 0.05}
    })

    // Orbit rings with a node riding each one.
    const ringMaterial = new THREE.MeshBasicMaterial({transparent: true, opacity: 0.55})
    const nodeMaterial = new THREE.MeshBasicMaterial()
    primaryMaterials.push(ringMaterial, nodeMaterial)
    const ringGeometry = new THREE.TorusGeometry(2.4, 0.009, 8, 160)
    const nodeGeometry = new THREE.IcosahedronGeometry(0.075, 0)
    const rings = [[1.25, 0.2], [1.85, -0.5]].map(([tiltX, tiltZ], index) => {
        const ring = new THREE.Group()
        const node = new THREE.Mesh(nodeGeometry, nodeMaterial)
        node.position.x = 2.4
        ring.add(new THREE.Mesh(ringGeometry, ringMaterial), node)
        ring.rotation.set(tiltX, 0, tiltZ)
        core.add(ring)
        return {ring, speed: index === 0 ? 0.5 : -0.35}
    })

    const shellMaterial = new THREE.LineBasicMaterial({transparent: true, opacity: 0.1})
    primaryMaterials.push(shellMaterial)
    const shellGeometry = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(3, 1))
    const shell = new THREE.LineSegments(shellGeometry, shellMaterial)
    core.add(shell)

    // The room: drifting particles and a grid fading into the fog.
    const particleCount = window.innerWidth < MOBILE_WIDTH ? 500 : isWeakDevice ? 800 : 1300
    const particlePositions = new Float32Array(particleCount * 3)
    for(let i = 0; i < particleCount * 3; i += 3) {
        particlePositions[i] = (Math.random() - 0.5) * 26
        particlePositions[i + 1] = (Math.random() - 0.5) * 15
        particlePositions[i + 2] = (Math.random() - 0.5) * 16 - 2
    }
    const particleGeometry = new THREE.BufferGeometry()
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3))
    const particleMaterial = new THREE.PointsMaterial({size: 0.03, transparent: true, opacity: 0.7, depthWrite: false})
    primaryMaterials.push(particleMaterial)
    const particles = new THREE.Points(particleGeometry, particleMaterial)
    scene.add(particles)

    const grid = new THREE.GridHelper(44, 44)
    grid.position.y = -4.2
    grid.material.transparent = true
    grid.material.opacity = 0.16
    primaryMaterials.push(grid.material)
    scene.add(grid)

    let width = 0
    let height = 0
    let sectionIndex = 0
    let spinBoost = 0
    let pointerX = 0
    let pointerY = 0
    let frameId = null
    let previousTime = null
    let totalTime = 0
    let lastFrameTime = null
    let pixelRatioCap = isWeakDevice ? WEAK_DEVICE_PIXEL_RATIO : null
    let isPaused = false
    let frameSampleTotal = 0
    let frameSampleCount = 0
    let isPageVisible = !document.hidden
    let hasLeftPreloader = false
    let busyUntil = 0
    let lastInputTime = performance.now()

    const _markBusy = (milliseconds) => {
        busyUntil = Math.max(busyUntil, performance.now() + milliseconds)
    }

    const _applyPose = (amount) => {
        const pose = _getPose(sectionIndex, width)
        core.position.x += (pose.x - core.position.x) * amount
        core.position.y += (pose.y - core.position.y) * amount
        core.position.z += (pose.z - core.position.z) * amount
        core.scale.setScalar(core.scale.x + (pose.scale - core.scale.x) * amount)
    }

    const _update = (delta) => {
        totalTime += delta
        spinBoost *= Math.exp(-delta * SPIN_BOOST_DECAY)
        _applyPose(1 - Math.exp(-delta * POSE_SPEED))

        const spin = delta * (SPIN_SPEED + spinBoost)
        layers.forEach((layer, index) => {
            layer.rotation.y += spin * (index % 2 === 0 ? 1 : -0.7)
        })
        shell.rotation.y -= spin * 0.4
        shell.rotation.x += delta * 0.03

        packets.forEach(packet => {
            const progress = (totalTime * packet.speed + packet.offset) % 1
            packet.mesh.position.y = (progress * 2 - 1) * PACKET_TRAVEL
            packet.mesh.scale.setScalar(Math.sin(progress * Math.PI) + 0.15)
        })

        rings.forEach(({ring, speed}) => {
            ring.rotation.y += delta * speed
        })

        particles.rotation.y += delta * 0.008
        core.rotation.x += (pointerY * 0.16 + 0.12 - core.rotation.x) * Math.min(1, delta * 3)
        core.rotation.z += (pointerX * -0.08 - core.rotation.z) * Math.min(1, delta * 3)
        camera.position.x += (pointerX * 0.45 - camera.position.x) * Math.min(1, delta * 2)
        camera.position.y += (0.4 - pointerY * 0.3 - camera.position.y) * Math.min(1, delta * 2)
        camera.lookAt(0, 0, 0)
    }

    const _render = () => renderer.render(scene, camera)

    const _getMaxPixelRatio = () => {
        const deviceRatio = Math.max(window.devicePixelRatio || 1, MIN_PIXEL_RATIO)
        return Math.max(MIN_PIXEL_RATIO, Math.min(deviceRatio, MAX_PIXEL_RATIO, pixelRatioCap ?? Infinity))
    }

    // If the device keeps missing frames, step the resolution down a little; step it back up once frames are fast.
    // Frames are ignored while the loading screen is up, since its own animations would make any device look slow.
    const _sampleFrame = (frameMs) => {
        if(!hasLeftPreloader)
            hasLeftPreloader = !document.querySelector(".preloader-window")
        if(!hasLeftPreloader) {
            frameSampleTotal = 0
            frameSampleCount = 0
            return
        }

        frameSampleTotal += frameMs
        frameSampleCount++
        if(frameSampleCount < FRAME_SAMPLE_SIZE)
            return

        const average = frameSampleTotal / frameSampleCount
        frameSampleTotal = 0
        frameSampleCount = 0
        const current = renderer.getPixelRatio()
        pixelRatioCap = null
        const best = _getMaxPixelRatio()

        let next = current
        if(average > SLOW_FRAME_MS) next = Math.max(MIN_PIXEL_RATIO, current - PIXEL_RATIO_STEP)
        else if(average < FAST_FRAME_MS) next = Math.min(best, current + PIXEL_RATIO_STEP)

        pixelRatioCap = next
        if(next !== current) {
            renderer.setPixelRatio(next)
            renderer.setSize(width, height, false)
        }
    }

    const _loop = (time) => {
        frameId = requestAnimationFrame(_loop)

        // Cap the frame rate so 120/144 Hz screens don't double the GPU work for a background, and drop to
        // INTERACTION_FPS while the UI is busy.
        const isBusy = time < busyUntil
        const isIdle = time - lastInputTime > IDLE_AFTER_MS
        const targetFps = isBusy ? INTERACTION_FPS : isIdle ? IDLE_FPS : MAX_FPS
        if(lastFrameTime !== null && time - lastFrameTime < 1000 / targetFps - 4)
            return

        // Busy frames are slow on purpose, so they must not count as the device struggling.
        if(lastFrameTime !== null && !isBusy && !isIdle)
            _sampleFrame(time - lastFrameTime)
        lastFrameTime = time

        const delta = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.05)
        previousTime = time
        _update(delta)
        _render()
    }

    const _onVisibilityChange = () => {
        isPageVisible = !document.hidden
        _restartLoop()
    }

    // Runs the loop only while the tab is visible and nothing (a modal, the gallery) covers the scene.
    const _restartLoop = () => {
        if(!animate)
            return

        cancelAnimationFrame(frameId)
        frameId = null
        previousTime = null
        lastFrameTime = null
        frameSampleTotal = 0
        frameSampleCount = 0
        if(isPageVisible && !isPaused)
            frameId = requestAnimationFrame(_loop)
    }

    const _onResize = () => {
        width = window.innerWidth
        height = window.innerHeight
        renderer.setPixelRatio(_getMaxPixelRatio())
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        if(!animate) {
            _applyPose(1)
            _update(0)
            _render()
        }
    }

    const _onPointerMove = (event) => {
        pointerX = event.clientX / window.innerWidth * 2 - 1
        pointerY = event.clientY / window.innerHeight * 2 - 1
        lastInputTime = performance.now()
        if(event.target?.closest?.(INTERACTIVE_CARD_SELECTOR))
            _markBusy(BUSY_AFTER_CARD_HOVER_MS)
    }

    const _onScrollOrWheel = () => {
        lastInputTime = performance.now()
        _markBusy(BUSY_AFTER_SCROLL_MS)
    }

    let resizeFrameId = null
    const _onResizeThrottled = () => {
        if(resizeFrameId === null)
            resizeFrameId = requestAnimationFrame(() => {
                resizeFrameId = null
                _onResize()
            })
    }

    window.addEventListener("resize", _onResizeThrottled, {passive: true})
    document.addEventListener("visibilitychange", _onVisibilityChange)
    _onResize()
    _applyPose(1)

    if(animate) {
        window.addEventListener("pointermove", _onPointerMove, {passive: true})
        window.addEventListener("wheel", _onScrollOrWheel, {passive: true})
        window.addEventListener("touchmove", _onScrollOrWheel, {passive: true})
        window.addEventListener("scroll", _onScrollOrWheel, {passive: true, capture: true})
        if(isPageVisible)
            frameId = requestAnimationFrame(_loop)
    }

    return {
        setSection: (index) => {
            if(index === sectionIndex)
                return
            sectionIndex = index
            if(animate) {
                _markBusy(BUSY_AFTER_SECTION_CHANGE_MS)
                spinBoost = SPIN_BOOST
                return
            }
            _applyPose(1)
            _update(0)
            _render()
        },

        setPaused: (paused) => {
            if(paused === isPaused)
                return
            isPaused = paused
            _restartLoop()
        },

        setPalette: ({primary, accent, background}) => {
            primaryMaterials.forEach(material => { material.color.set(primary) })
            accentMaterials.forEach(material => { material.color.set(accent) })
            keyLight.color.set(primary)
            accentLight.color.set(accent)
            scene.fog.color.set(background)
            if(!animate) _render()
        },

        destroy: () => {
            cancelAnimationFrame(frameId)
            cancelAnimationFrame(resizeFrameId)
            window.removeEventListener("resize", _onResizeThrottled)
            document.removeEventListener("visibilitychange", _onVisibilityChange)
            window.removeEventListener("pointermove", _onPointerMove)
            window.removeEventListener("wheel", _onScrollOrWheel)
            window.removeEventListener("touchmove", _onScrollOrWheel)
            window.removeEventListener("scroll", _onScrollOrWheel, {capture: true})
            scene.traverse(object => {
                object.geometry?.dispose()
                object.material?.dispose()
            })
            renderer.dispose()
        }
    }
}
