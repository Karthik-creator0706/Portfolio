import "./NumberAnimation.scss"
import React, {useEffect, useRef, useState} from 'react'

const FRAME_MS_AT_30FPS = 1000 / 30
const MIN_DURATION_MS = 400

/**
 * Counts up to targetValue. Counting starts only once the number is actually on screen, so sections that are
 * built ahead of time in the background still show the count-up when the visitor opens them.
 * The count runs on requestAnimationFrame with an ease-out curve and writes straight to the DOM, so it costs no
 * React re-renders while the section is still sliding in.
 */
function NumberAnimation({ targetValue, id, initialValue = 0, updateDelay = 10, format = `{n}`, className = "" }) {
    const [isOnScreen, setIsOnScreen] = useState(!window.IntersectionObserver)
    const currentValueRef = useRef(initialValue)
    const spanRef = useRef(null)

    const _format = (value) => format.replace(/{n}/g, value.toString())

    /** Waits until the number is visible (hidden sections are display: none, so they never intersect). **/
    useEffect(() => {
        if(isOnScreen || !spanRef.current)
            return

        const observer = new IntersectionObserver(entries => {
            if(entries.some(entry => entry.isIntersecting)) {
                setIsOnScreen(true)
                observer.disconnect()
            }
        })

        observer.observe(spanRef.current)
        return () => observer.disconnect()
    }, [isOnScreen])

    useEffect(() => {
        if(!isOnScreen)
            return

        const _apply = (value) => {
            currentValueRef.current = value
            if(spanRef.current)
                spanRef.current.innerHTML = _format(value)
        }

        const from = currentValueRef.current
        const distance = targetValue - from
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        if(distance <= 0 || reducedMotion) {
            _apply(targetValue)
            return
        }

        // Same overall length as the old interval-based counter (updateDelay steps at 30fps).
        const duration = Math.max(MIN_DURATION_MS, updateDelay * FRAME_MS_AT_30FPS)
        let startTime = null
        let frameId = null

        const _tick = (time) => {
            startTime = startTime ?? time
            const progress = Math.min(1, (time - startTime) / duration)
            const eased = 1 - Math.pow(1 - progress, 3)
            _apply(Math.round(from + distance * eased))
            if(progress < 1)
                frameId = requestAnimationFrame(_tick)
        }

        frameId = requestAnimationFrame(_tick)
        return () => cancelAnimationFrame(frameId)
    }, [targetValue, isOnScreen])

    return (
        <span className={`number-animation ${className}`}
              ref={spanRef}
              dangerouslySetInnerHTML={{__html: _format(currentValueRef.current)}}/>
    )
}

export default NumberAnimation
