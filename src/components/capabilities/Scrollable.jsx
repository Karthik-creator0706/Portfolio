import "./Scrollable.scss"
import React, {useEffect, useRef} from 'react'
import {useConstants} from "/src/hooks/constants.js"

/**
 * A native scroll container. It used to swap in smooth-scrollbar on desktop, but scroll-jacking felt floaty on
 * trackpads and high-refresh mice, ran every scroll step in JavaScript, and broke Ctrl+F jumps and screen readers.
 * Native scrolling is composited by the browser, so it stays smooth even while the 3D background renders.
 * The scrollbar itself is styled in CSS (see .scrollbar-decorator and Scrollable.scss).
 */
function Scrollable({ children, id, shouldResetScroll, setShouldResetScroll, className = "" }) {
    const constants = useConstants()
    const scrollableRef = useRef(null)

    useEffect(() => {
        if(!shouldResetScroll)
            return

        // Synchronous: this runs while the section is still in its start position (WILL_SHOW), so the reset is
        // never visible as a jump.
        if(scrollableRef.current)
            scrollableRef.current.scrollTop = 0

        setShouldResetScroll(false)
    }, [shouldResetScroll])

    return (
        <div className={`scrollable-wrapper ${constants.HTML_CLASSES.scrollbarDecorator} ${className}`}>
            {/* tabIndex -1: the section focuses this element on show so arrow keys and Page Up/Down scroll it. */}
            <div className={`scrollable`}
                 id={id}
                 ref={scrollableRef}
                 tabIndex={-1}>
                <div className={`scrollable-content`}>
                    {children}
                </div>
            </div>
        </div>
    )
}

export default Scrollable
