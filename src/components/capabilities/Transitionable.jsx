import "./Transitionable.scss"
import React, {useEffect, useRef, useState} from 'react'
import {useScheduler} from "/src/hooks/scheduler.js"

/**
 * Re-renders its children with a staggered "pop" whenever refreshFlag changes.
 * The stagger is pure CSS (each item gets an animation-delay from its index), so a refresh costs one React render
 * instead of one timer and one re-render per item while the section is animating.
 */
function Transitionable({ children, id, refreshFlag, delayBetweenItems = 100, className = "", animation = "transitionable-item-animation-pop" }) {
    const scheduler = useScheduler()

    const [renderingChildren, setRenderingChildren] = useState([])
    const [transitionsEnabled, setTransitionsEnabled] = useState(false)
    const [refreshCount, setRefreshCount] = useState(0)
    const currentRefreshFlagRef = useRef(null)

    useEffect(() => {
        const previousRefreshFlag = currentRefreshFlagRef.current
        if(previousRefreshFlag === refreshFlag)
            return

        const previousFlagSplit = previousRefreshFlag?.split("::")
        const currentFlagSplit = refreshFlag?.split("::")

        let forceNoTransition = false
        if(previousFlagSplit && currentFlagSplit && previousFlagSplit.length >= 2 && currentFlagSplit.length >= 2 && previousFlagSplit[0] === currentFlagSplit[0])
            forceNoTransition = true

        currentRefreshFlagRef.current = refreshFlag

        let shouldTransition = transitionsEnabled
        if(refreshCount > 1) shouldTransition = !forceNoTransition
        setTransitionsEnabled(shouldTransition)

        scheduler.clearAllWithTag(id)
        if(shouldTransition) {
            setRenderingChildren([])
            scheduler.schedule(() => {
                setRenderingChildren(children)
                setRefreshCount(count => count + 1)
            }, TRANSITIONABLE_REFRESH_DELAY, id)
        }
        else {
            setRenderingChildren(children)
            setRefreshCount(count => count + 1)
        }
    }, [refreshFlag])

    return (
        <div className={`transitionable-wrapper`}>
            <div className={`transitionable ${className}`}>
                {renderingChildren.map((child, index) => (
                    <div className={`transitionable-item ${transitionsEnabled ? animation : ``}`}
                         style={transitionsEnabled ? {animationDelay: `${30 + delayBetweenItems * index}ms`} : undefined}
                         key={child?.key ?? index}>
                        {child}
                    </div>
                ))}
            </div>
        </div>
    )
}

Transitionable.Animations = {
    POP: "transitionable-item-animation-pop",
}

const TRANSITIONABLE_REFRESH_DELAY = 50

export default Transitionable
