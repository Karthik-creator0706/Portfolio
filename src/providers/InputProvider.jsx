/**
 * @author Karthik
 * @date 2026-09-01
 * @description This provider is responsible for managing user input events such as keyboard and mouse interactions.
 * Mouse movement is deliberately kept out of React state: storing it there re-rendered every consumer (including
 * every visible section) on each pixel the mouse moved. Read it on demand with getMouseMoveStatus() instead.
 */

import React, {createContext, useContext, useEffect, useMemo, useRef, useState} from 'react'
import {useUtils} from "/src/hooks/utils.js"
import {useScheduler} from "/src/hooks/scheduler.js"

function InputProvider({ children }) {
    const utils = useUtils()
    const scheduler = useScheduler()

    const tag = "input-provider"

    const [lastKeyPressed, setLastKeyPressed] = useState({id: null, count: -1})

    const [mouseDownStatus, setMouseDownStatus] = useState({clientX: null, clientY: null, count: -1})
    const [mouseUpStatus, setMouseUpStatus] = useState({clientX: null, clientY: null, count: -1})
    const [isClicked, setIsClicked] = useState(false)
    const [lastMouseTarget, setLastMouseTarget] = useState(null)
    const mouseMoveStatusRef = useRef({clientX: null, clientY: null, target: null, count: -1})

    const [didCreateListeners, setDidCreateListeners] = useState(false)

    useEffect(() => {
        _createListeners()
        return () => _destroyListeners()
    }, [])

    const _createListeners = () => {
        window.addEventListener('keydown', _onKeyDown)
        window.addEventListener("mousedown", _onMouseDown)
        window.addEventListener("mousemove", _onMouseMove, {passive: true})
        window.addEventListener("mouseup", _onMouseUp)
        setDidCreateListeners(true)
    }

    const _destroyListeners = () => {
        window.removeEventListener('keydown', _onKeyDown)
        window.removeEventListener("mousedown", _onMouseDown)
        window.removeEventListener("mousemove", _onMouseMove)
        window.removeEventListener("mouseup", _onMouseUp)

        scheduler.clearAllWithTag(tag)
        setDidCreateListeners(false)
    }

    const _onKeyDown = (event) => {
        window.__keyPressCount = window.__keyPressCount || 0
        window.__keyPressCount++

        setLastKeyPressed({
            id: event.key,
            count: window.__keyPressCount
        })
    }

    const _onMouseDown = (e) => {
        if (e.button !== 0) return

        setIsClicked(true)
        setMouseDownStatus(_generateMouseEventBundle(e))
        setLastMouseTarget(e.target)
    }

    const _onMouseMove = (e) => {
        const status = mouseMoveStatusRef.current
        status.clientX = e.clientX
        status.clientY = e.clientY
        status.target = e.target
        status.count++
        window.lastMouseEventTarget = e.target
    }

    const _onMouseUp = (e) => {
        setIsClicked(false)
        setMouseUpStatus(_generateMouseEventBundle(e))
        setLastMouseTarget(e.target)

        scheduler.clearAllWithTag("input-collision-check")
        scheduler.schedule(() => {
            const shouldReset = !utils.dom.isInsideElement(e.target, e.clientX, e.clientY)
            if(shouldReset) {
                setLastMouseTarget(null)
            }
        }, 120, "input-collision-check")
    }

    const _generateMouseEventBundle = (e) => {
        window.lastMouseEventTarget = e.target
        window.__mouseEventCount = window.__mouseEventCount || 0
        window.__mouseEventCount++

        return {
            clientX: e.clientX,
            clientY: e.clientY,
            count: window.__mouseEventCount
        }
    }

    const value = useMemo(() => ({
        lastKeyPressed,

        lastMouseTarget,
        mouseDownStatus,
        mouseUpStatus,
        isClicked,
        getMouseMoveStatus: () => mouseMoveStatusRef.current,
    }), [lastKeyPressed, lastMouseTarget, mouseDownStatus, mouseUpStatus, isClicked])

    return (
        <InputContext.Provider value={value}>
            {didCreateListeners && (
                <>{children}</>
            )}
        </InputContext.Provider>
    )
}

const InputContext = createContext(null)

/**
 * @return {{
 *    lastKeyPressed: {id: String, count: Number},
 *
 *    lastMouseTarget: Element,
 *    mouseDownStatus: {clientX: Number, clientY: Number},
 *    mouseUpStatus: {clientX: Number, clientY: Number},
 *    isClicked: {Boolean},
 *    getMouseMoveStatus: () => {clientX: Number, clientY: Number, target: Element, count: Number}
 * }}
 */
export const useInput = () => useContext(InputContext)

export default InputProvider
