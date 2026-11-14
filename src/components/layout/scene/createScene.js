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

const POSE_HERO = {x: 2.75, y: 0.05, z: 0, scale: 1.08}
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
        return isMobile ? POSE_MOBILE_HERO : POSE_HERO
    if(isMobile)
        return POSE_MOBILE
    return POSES_DESKTOP[(sectionIndex - 1) % POSES_DESKTOP.length]
}

export const createScene = (canvas, {animate = true} = {}) => {
    const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: "high-performance"})
    renderer.setClearColor(0x000000, 0)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x060a14, 0.055)

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    camera.position.set(0, 0.4, 9.5)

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
    const particleCount = window.innerWidth < MOBILE_WIDTH ? 500 : 1300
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

    const _loop = (time) => {
        const delta = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.05)
        previousTime = time
        _update(delta)
        _render()
        frameId = requestAnimationFrame(_loop)
    }

    const _onResize = () => {
        width = window.innerWidth
        height = window.innerHeight
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < MOBILE_WIDTH ? 1.5 : 1.75))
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
    }

    window.addEventListener("resize", _onResize)
    _onResize()
    _applyPose(1)

    if(animate) {
        window.addEventListener("pointermove", _onPointerMove, {passive: true})
        frameId = requestAnimationFrame(_loop)
    }

    return {
        setSection: (index) => {
            if(index === sectionIndex)
                return
            sectionIndex = index
            if(animate) {
                spinBoost = SPIN_BOOST
                return
            }
            _applyPose(1)
            _update(0)
            _render()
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
            window.removeEventListener("resize", _onResize)
            window.removeEventListener("pointermove", _onPointerMove)
            scene.traverse(object => {
                object.geometry?.dispose()
                object.material?.dispose()
            })
            renderer.dispose()
        }
    }
}
