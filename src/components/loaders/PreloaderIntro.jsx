import "./PreloaderIntro.scss"
import React, {useEffect, useRef, useState} from 'react'
import {useScheduler} from "/src/hooks/scheduler.js"

const IntroPhase = {
    WORD:       { id: 1, time: 3000 },
    SETTLE:     { id: 2, time: 4100 },
}

const INTRO_DURATION = 7100
const PARTICLES_DUST_AREA_PER_PARTICLE = 700
const PARTICLES_ASSEMBLE_DELAY = 400
const PARTICLES_ASSEMBLE_DURATION = 800
const PARTICLES_MAX_STAGGER = 500
const PORTRAIT_REVEAL_TIME = PARTICLES_ASSEMBLE_DELAY + PARTICLES_ASSEMBLE_DURATION + PARTICLES_MAX_STAGGER
const PORTRAIT_REVEAL_DURATION = 500
const WORD_FINAL_VERTICAL_POSITION = 0.72

function PreloaderIntro({ intro, onFinish }) {
    const scheduler = useScheduler()

    const [phaseId, setPhaseId] = useState(0)

    const tag = "preloader-intro"
    const name = (intro.name || "").toUpperCase()
    const word = (intro.word || "").toUpperCase()
    const pivotIndex = name.includes("I") ? name.indexOf("I") : Math.floor(name.length / 2)
    const tagline = intro.tagline || ""
    const skipLabel = intro.skipLabel || ""

    useEffect(() => {
        Object.values(IntroPhase).forEach(phase => {
            scheduler.schedule(() => {
                setPhaseId(phase.id)
            }, phase.time, tag)
        })

        scheduler.schedule(onFinish, INTRO_DURATION, tag)

        window.addEventListener("keydown", onFinish)
        window.addEventListener("pointerdown", onFinish)

        return () => {
            scheduler.clearAllWithTag(tag)
            window.removeEventListener("keydown", onFinish)
            window.removeEventListener("pointerdown", onFinish)
        }
    }, [null])

    const phaseClass = `preloader-intro-phase-${phaseId}`

    return (
        <div className={`preloader-intro ${phaseClass}`}>
            <div className={`preloader-intro-orb`}/>

            <PreloaderIntroParticles active={phaseId >= IntroPhase.SETTLE.id}
                                     portraitUrl={intro.portraitUrl}/>

            <div className={`preloader-intro-ambient`}/>

            <div className={`preloader-intro-center`}>
                <div className={`preloader-intro-words`}>
                    <PreloaderIntroWord text={name}
                                        pivotIndex={pivotIndex}
                                        className={`preloader-intro-word-name`}/>

                    <PreloaderIntroWord text={word}
                                        className={`preloader-intro-word-final`}/>
                </div>

                <div className={`preloader-intro-tagline`}
                     dangerouslySetInnerHTML={{__html: tagline}}/>
            </div>

            <div className={`preloader-intro-skip`}>{skipLabel}</div>
        </div>
    )
}

function PreloaderIntroWord({ text, pivotIndex, className }) {
    const letters = text.split("")

    const _getSideClass = (key) => {
        if(pivotIndex === undefined)
            return ``
        if(key === pivotIndex)
            return `preloader-intro-letter-pivot`
        return key < pivotIndex ? `preloader-intro-letter-left` : `preloader-intro-letter-right`
    }

    return (
        <div className={`preloader-intro-word ${className}`}>
            {letters.map((letter, key) => (
                <span className={`preloader-intro-letter-clip`} key={key}>
                    <span className={`preloader-intro-letter ${_getSideClass(key)}`}
                          style={{"--index": key, "--distance": Math.abs(key - pivotIndex)}}>
                        {letter}
                    </span>

                    {key === pivotIndex && (
                        <>
                            <span className={`preloader-intro-spotlight`}/>
                            <span className={`preloader-intro-dot`}/>
                        </>
                    )}
                </span>
            ))}
        </div>
    )
}

function PreloaderIntroParticles({ active, portraitUrl }) {
    const canvasRef = useRef(null)
    const portraitRef = useRef(null)

    /** @constructs **/
    useEffect(() => {
        if(!portraitUrl)
            return

        const image = new Image()
        image.onload = () => { portraitRef.current = image }
        const themeId = document.documentElement.getAttribute("data-theme") || "dark"
        image.src = portraitUrl.replace("{theme}", themeId)
    }, [null])

    /**
     * @listens active
     */
    useEffect(() => {
        if(!active)
            return

        const canvas = canvasRef.current
        const context = canvas.getContext("2d", {alpha: true})
        const width = window.innerWidth
        const height = window.innerHeight

        const pixelRatio = window.devicePixelRatio || 1

        canvas.width = width * pixelRatio
        canvas.height = height * pixelRatio
        context.scale(pixelRatio, pixelRatio)

        const dustColor = getComputedStyle(canvas).getPropertyValue("--intro-dust").trim()
        const fadeStart = parseFloat(getComputedStyle(canvas).getPropertyValue("--intro-portrait-fade"))
        const frame = _getPortraitFrame(width, height, fadeStart)
        const dust = _createDust(width, height)
        const particles = _createPortraitParticles(portraitRef.current, frame, width, height)
        const portrait = _createPortraitLayer(portraitRef.current, frame, pixelRatio)

        const startTime = performance.now()
        let frameId = null

        const draw = (now) => {
            const elapsed = now - startTime
            const fadeIn = Math.min(elapsed / 500, 1)

            context.clearRect(0, 0, width, height)
            context.fillStyle = dustColor

            dust.forEach(particle => {
                const twinkle = 0.5 + Math.sin(elapsed / 400 + particle.phase) * 0.5
                context.globalAlpha = fadeIn * particle.alpha * twinkle
                context.fillRect(particle.x, particle.y, particle.size, particle.size)
            })

            const reveal = portrait ?
                Math.max(0, Math.min((elapsed - PORTRAIT_REVEAL_TIME) / PORTRAIT_REVEAL_DURATION, 1)) :
                0

            if(reveal < 1) particles.forEach(particle => {
                const progress = (elapsed - PARTICLES_ASSEMBLE_DELAY - particle.delay) / PARTICLES_ASSEMBLE_DURATION
                const clamped = Math.max(0, Math.min(progress, 1))
                const eased = 1 - Math.pow(1 - clamped, 3)

                context.globalAlpha = fadeIn * particle.opacity * (0.25 + eased * 0.75)
                context.fillStyle = particle.color
                context.fillRect(
                    particle.startX + (particle.x - particle.startX) * eased,
                    particle.startY + (particle.y - particle.startY) * eased,
                    particle.size,
                    particle.size
                )
            })

            if(reveal > 0) {
                context.globalAlpha = reveal
                context.drawImage(portrait, frame.left, frame.top, frame.size, frame.size)
            }

            frameId = requestAnimationFrame(draw)
        }

        frameId = requestAnimationFrame(draw)
        return () => { cancelAnimationFrame(frameId) }
    }, [active])

    return (
        <canvas ref={canvasRef}
                className={`preloader-intro-particles`}/>
    )
}

const _createDust = (width, height) => {
    const count = Math.round(width * height / PARTICLES_DUST_AREA_PER_PARTICLE)

    return Array.from({length: count}, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() < 0.15 ? 2 : 1,
        alpha: 0.2 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2
    }))
}

const _getPortraitFrame = (width, height, fadeStart) => {
    const size = Math.min(height * 0.62, width * 0.9)

    return {
        size,
        fadeStart,
        left: (width - size) / 2,
        top: Math.max(0, height * WORD_FINAL_VERTICAL_POSITION - size * 0.98)
    }
}

const _drawPortraitSquare = (context, image, size) => {
    const cropSize = Math.min(image.naturalWidth, image.naturalHeight)

    context.drawImage(
        image,
        (image.naturalWidth - cropSize) / 2,
        (image.naturalHeight - cropSize) / 2,
        cropSize,
        cropSize,
        0,
        0,
        size,
        size
    )
}

const _createPortraitLayer = (image, frame, pixelRatio) => {
    if(!image)
        return null

    const size = Math.round(frame.size * pixelRatio)
    const radius = size / 2

    const layer = document.createElement("canvas")
    layer.width = size
    layer.height = size

    const context = layer.getContext("2d")
    context.imageSmoothingQuality = "high"
    _drawPortraitSquare(context, image, size)

    const gradient = context.createRadialGradient(radius, radius, radius * frame.fadeStart, radius, radius, radius)
    gradient.addColorStop(0, "rgba(0, 0, 0, 1)")
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)")

    context.globalCompositeOperation = "destination-in"
    context.fillStyle = gradient
    context.fillRect(0, 0, size, size)

    return layer
}

const _createPortraitParticles = (image, frame, width, height) => {
    if(!image)
        return []

    const {size, left, top, fadeStart} = frame
    const cell = Math.max(4, size / 110)
    const samples = Math.round(size / cell)

    const sampler = document.createElement("canvas")
    sampler.width = samples
    sampler.height = samples

    const context = sampler.getContext("2d", {willReadFrequently: true})
    _drawPortraitSquare(context, image, samples)

    const pixels = context.getImageData(0, 0, samples, samples).data
    const particles = []

    for(let row = 0; row < samples; row++) {
        for(let column = 0; column < samples; column++) {
            const index = (row * samples + column) * 4
            const red = pixels[index]
            const green = pixels[index + 1]
            const blue = pixels[index + 2]
            const distance = Math.hypot(column - samples / 2, row - samples / 2) / (samples / 2)

            if(distance >= 1)
                continue

            particles.push({
                x: left + column * cell,
                y: top + row * cell,
                startX: Math.random() * width,
                startY: Math.random() * height,
                size: cell + 0.5,
                color: `rgb(${red}, ${green}, ${blue})`,
                opacity: 1 - Math.max(0, (distance - fadeStart) / (1 - fadeStart)),
                delay: Math.random() * PARTICLES_MAX_STAGGER
            })
        }
    }

    return particles
}

export default PreloaderIntro
