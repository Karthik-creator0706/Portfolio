import "./MouseLayer.scss"
import React, {useEffect, useRef, useState} from 'react'
import MouseLayerCircle from "/src/components/mouse/MouseLayerCircle.jsx"
import MouseLayerTooltip from "/src/components/mouse/MouseLayerTooltip.jsx"
import {useConstants} from "/src/hooks/constants.js"
import {useInput} from "/src/providers/InputProvider.jsx"

const CIRCLE_SIZE_IN_PIXELS = 75
const MIN_SCALE = 1.0
const MAX_SCALE = 3.0
const MIN_OPACITY = 0.1
const MAX_OPACITY = 0.6
// How long the cursor circle lingers after the mouse stops (0.5s felt like it vanished mid-read).
const MAX_IDLE_TIME_IN_SECONDS = 1.5
const FOLLOW_SPEED = 0.22
const VIEWPORT_MARGIN = 8
const TARGET_GAP = 8

/**
 * The animated cursor. Everything that changes per frame is written straight to the DOM from one
 * requestAnimationFrame loop, and the loop goes to sleep once the circle has settled. React only re-renders
 * when the hovered target (and therefore the icon or tooltip label) actually changes.
 */
function MouseLayer({ active, isBlockedByOverlay, hidden }) {
    const input = useInput()
    const constants = useConstants()

    const [targetElementParameters, setTargetElementParameters] = useState(null)

    const circleRef = useRef(null)
    const tooltipRef = useRef(null)
    const stateRef = useRef({
        x: null, y: null, scale: 1, opacity: 0,
        idleFor: 0, lastMoveCount: -1, lastTarget: null,
        isClicked: false, hidden: false, blocked: false,
        params: null, frameId: null, lastTime: null
    })
    const wakeRef = useRef(() => {})

    /** @listens hidden|isBlockedByOverlay **/
    useEffect(() => {
        const state = stateRef.current
        state.hidden = Boolean(hidden)
        state.blocked = Boolean(isBlockedByOverlay)
        if(state.blocked) {
            state.lastTarget = null
            state.params = null
            setTargetElementParameters(null)
        }
        wakeRef.current()
    }, [hidden, isBlockedByOverlay])

    /** @listens targetElementParameters - re-measure the tooltip once its new label has rendered **/
    useEffect(() => {
        wakeRef.current()
    }, [targetElementParameters])

    /** @constructs **/
    useEffect(() => {
        if(!active)
            return

        const state = stateRef.current

        const _generateParameters = (target) => {
            if(!target || !target.matches || state.blocked)
                return null

            let parameters = null
            if(target.matches("a"))
                parameters = {type: "link"}
            if(target.matches("button"))
                parameters = {type: "button"}
            if(target.getAttribute('data-tooltip'))
                parameters = {type: "custom"}

            const trackable = constants.TRACKABLE_CLASSES.find(item => target.classList.contains(item.name))
            parameters = parameters || (trackable ? {...trackable} : null)
            if(!parameters)
                return null

            parameters.dataTooltip = target.getAttribute('data-tooltip') || null
            return parameters
        }

        const _setParams = (params) => {
            const previous = state.params
            const isSame = previous === params || (previous && params &&
                previous.type === params.type &&
                previous.faIcon === params.faIcon &&
                previous.dataTooltip === params.dataTooltip)

            state.params = params
            if(!isSame)
                setTargetElementParameters(params)
        }

        const _tween = (current, target, multiplier, breakpoint) => {
            const diff = target - current
            return Math.abs(diff) > breakpoint ? current + diff * multiplier : target
        }

        const _updateTooltip = () => {
            const tooltipDiv = tooltipRef.current
            if(!tooltipDiv || !state.params?.dataTooltip)
                return

            const bounds = tooltipDiv.getBoundingClientRect()
            const offset = CIRCLE_SIZE_IN_PIXELS * state.scale / 3
            const maxX = window.innerWidth - bounds.width - VIEWPORT_MARGIN
            const targetX = Math.max(VIEWPORT_MARGIN, Math.min(state.x - bounds.width / 2, maxX))
            const targetYAbove = state.y - bounds.height - offset / 2 - TARGET_GAP
            const targetYBelow = state.y + offset / 2 + TARGET_GAP
            const shouldPlaceBelow = targetYAbove < VIEWPORT_MARGIN
            const targetY = shouldPlaceBelow ? targetYBelow : targetYAbove

            tooltipDiv.classList.toggle("custom-tooltip-below", shouldPlaceBelow)
            tooltipDiv.style.setProperty("--tooltip-arrow-offset", `${state.x - targetX}px`)
            tooltipDiv.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`
        }

        const _loop = (time) => {
            state.frameId = null
            const dt = state.lastTime === null ? 1 : Math.min((time - state.lastTime) / 16.67, 4)
            state.lastTime = time

            const mouse = input.getMouseMoveStatus()
            if(mouse.clientX === null)
                return

            if(state.x === null) {
                state.x = mouse.clientX
                state.y = mouse.clientY
            }

            const didMove = mouse.count !== state.lastMoveCount
            state.lastMoveCount = mouse.count

            // Hovered target: only touch React when it really changes.
            if(mouse.target !== state.lastTarget && !(state.isClicked && state.params?.faIcon)) {
                state.lastTarget = mouse.target
                _setParams(_generateParameters(mouse.target))
            }

            const followAmount = 1 - Math.pow(1 - FOLLOW_SPEED, dt)
            state.x = _tween(state.x, mouse.clientX, followAmount, 0.5)
            state.y = _tween(state.y, mouse.clientY, followAmount, 0.5)

            const isPositioned = state.x === mouse.clientX && state.y === mouse.clientY
            state.idleFor = didMove || !isPositioned ? 0 : state.idleFor + dt / 60

            let targetScale = state.params ? MIN_SCALE + (MAX_SCALE - MIN_SCALE) / 2 : MIN_SCALE
            if(state.isClicked) targetScale = MAX_SCALE
            if(state.hidden) targetScale = 0

            const shouldFadeOut = state.idleFor > MAX_IDLE_TIME_IN_SECONDS && !state.params
            let targetOpacity = shouldFadeOut ? 0 : MIN_OPACITY
            if(state.params) targetOpacity = (MAX_OPACITY - MIN_OPACITY) / 2
            if(state.isClicked) targetOpacity += (MAX_OPACITY - MIN_OPACITY) / 2
            if(state.hidden) targetOpacity = 0

            const easeAmount = 1 - Math.pow(0.8, dt)
            state.scale = _tween(state.scale, targetScale, easeAmount, 0.01)
            state.opacity = _tween(state.opacity, targetOpacity, easeAmount, 0.005)

            const circleDiv = circleRef.current
            if(circleDiv) {
                circleDiv.style.transform = `translate3d(${state.x - CIRCLE_SIZE_IN_PIXELS / 2}px, ${state.y - CIRCLE_SIZE_IN_PIXELS / 2}px, 0) scale(${state.scale / 3})`
                circleDiv.style.opacity = state.opacity.toString()
                circleDiv.classList.toggle('mouse-layer-circle-highlight', Boolean(state.params))
            }

            _updateTooltip()

            const isSettled = isPositioned &&
                state.scale === targetScale &&
                state.opacity === targetOpacity &&
                (state.opacity === 0 || state.params)

            if(!isSettled)
                state.frameId = requestAnimationFrame(_loop)
            else
                state.lastTime = null
        }

        const _wake = () => {
            if(state.frameId === null)
                state.frameId = requestAnimationFrame(_loop)
        }

        const _onMouseDown = (e) => {
            if(e.button !== 0) return
            state.isClicked = true
            _wake()
        }

        const _onMouseUp = () => {
            state.isClicked = false
            state.idleFor = MAX_IDLE_TIME_IN_SECONDS
            // The element under the cursor may have changed after the click (menus, modals...).
            state.lastTarget = null
            _wake()
        }

        wakeRef.current = _wake
        window.addEventListener("mousemove", _wake, {passive: true})
        window.addEventListener("mousedown", _onMouseDown, {passive: true})
        window.addEventListener("mouseup", _onMouseUp, {passive: true})
        window.addEventListener("scroll", _wake, {passive: true, capture: true})
        _wake()

        return () => {
            window.removeEventListener("mousemove", _wake)
            window.removeEventListener("mousedown", _onMouseDown)
            window.removeEventListener("mouseup", _onMouseUp)
            window.removeEventListener("scroll", _wake, {capture: true})
            if(state.frameId !== null)
                cancelAnimationFrame(state.frameId)
            state.frameId = null
            state.lastTime = null
            state.x = null
            state.y = null
            wakeRef.current = () => {}
        }
    }, [active])

    const hiddenClass = hidden ? `invisible` : ``

    return (
        <>
            {active && (
                <div className={`mouse-layer ${hiddenClass}`}>
                    <MouseLayerCircle ref={circleRef}
                                      faIcon={targetElementParameters?.faIcon || null}/>

                    <MouseLayerTooltip ref={tooltipRef}
                                       targetElementParameters={targetElementParameters}/>
                </div>
            )}
        </>
    )
}

export default MouseLayer
