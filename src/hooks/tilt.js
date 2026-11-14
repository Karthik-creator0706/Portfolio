/**
 * @description Gives every card a 3D tilt that follows the mouse. One delegated listener writes CSS variables
 * straight to the hovered card, so moving the mouse never re-renders React.
 */

import {useEffect} from "react"

const TILT_TARGETS = [
    ".article-cards-item",
    ".article-facts-item",
    ".article-info-list-item",
    ".article-portfolio-item",
    ".article-skills-item",
    ".article-stack-item",
    ".article-testimonials-item",
    ".article-thread-item-content",
    ".article-timeline-item-info-for-timelines"
].join(",")

const MAX_TILT_DEGREES = 7

export const useTilt = () => {
    useEffect(() => {
        const canTilt = window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        if(!canTilt)
            return

        let card = null
        let frameId = null
        let lastEvent = null

        const _reset = (target) => {
            target.style.setProperty("--tilt-x", "0deg")
            target.style.setProperty("--tilt-y", "0deg")
        }

        const _apply = () => {
            frameId = null
            if(!card || !lastEvent)
                return

            const rect = card.getBoundingClientRect()
            const x = (lastEvent.clientX - rect.left) / rect.width
            const y = (lastEvent.clientY - rect.top) / rect.height

            card.style.setProperty("--tilt-x", `${(0.5 - y) * MAX_TILT_DEGREES}deg`)
            card.style.setProperty("--tilt-y", `${(x - 0.5) * MAX_TILT_DEGREES}deg`)
            card.style.setProperty("--light-x", `${x * 100}%`)
            card.style.setProperty("--light-y", `${y * 100}%`)
        }

        const _onPointerMove = (event) => {
            const target = event.target.closest?.(TILT_TARGETS) || null
            if(card && card !== target)
                _reset(card)

            card = target
            lastEvent = event
            if(card && frameId === null)
                frameId = requestAnimationFrame(_apply)
        }

        window.addEventListener("pointermove", _onPointerMove, {passive: true})

        return () => {
            window.removeEventListener("pointermove", _onPointerMove)
            cancelAnimationFrame(frameId)
        }
    }, [])
}
