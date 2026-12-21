import React, {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {useScheduler} from "/src/hooks/scheduler.js"
import {useConstants} from "/src/hooks/constants.js"
import {useNavigation} from "/src/providers/NavigationProvider.jsx"

/**
 * @param withIndicator - When true, one highlight element glides between links instead of each link
 * switching its own background on and off.
 */
function Nav({ links, itemComponent, id = null, className = "", tag, data = {}, withIndicator = false }) {
    const scheduler = useScheduler()
    const constants = useConstants()
    const navigation = useNavigation()

    const [clickedLink, setClickedLink] = useState(null)

    const navRef = useRef(null)
    const indicatorRef = useRef(null)
    const didPlaceIndicatorRef = useRef(false)
    const placedForRef = useRef(null)

    const _isActive = (link) => {
        const isClickedLinkAvailable = links.find(link => link.id === clickedLink?.id)
        if(clickedLink && isClickedLinkAvailable)
            return clickedLink.id === link.id
        return link.active
    }

    const activeIndex = links.findIndex(link => _isActive(link))

    const _moveIndicator = (instant) => {
        const nav = navRef.current
        const indicator = indicatorRef.current
        if(!nav || !indicator)
            return

        const linkElements = Array.from(nav.children).filter(child => child !== indicator)
        const activeElement = linkElements[activeIndex]
        if(!activeElement || !activeElement.offsetWidth) {
            indicator.style.opacity = "0"
            return
        }

        // The very first placement (and layout changes) must not animate in from the left edge.
        const shouldSkipTransition = instant || !didPlaceIndicatorRef.current
        indicator.classList.toggle("nav-base-indicator-instant", shouldSkipTransition)
        indicator.style.width = `${activeElement.offsetWidth}px`
        indicator.style.transform = `translate3d(${activeElement.offsetLeft}px, 0, 0)`
        indicator.style.opacity = "1"
        didPlaceIndicatorRef.current = true

        if(shouldSkipTransition) {
            // Force the instant position to apply before transitions are re-enabled.
            void indicator.offsetWidth
            indicator.classList.remove("nav-base-indicator-instant")
        }
    }

    /**
     * Re-measure only when the active link or the link layout changes. Measuring reads offsetWidth, which forces a
     * layout, and the nav re-renders several times during each section change.
     */
    const placementKey = `${activeIndex}|${links.length}|${data?.showLabels}`
    useLayoutEffect(() => {
        if(!withIndicator || placedForRef.current === placementKey)
            return
        placedForRef.current = placementKey
        _moveIndicator(false)
    }, [withIndicator, placementKey])

    /** Link widths change when the window resizes or the web fonts finish loading. **/
    useEffect(() => {
        if(!withIndicator || !navRef.current)
            return

        let isCancelled = false
        const resizeObserver = window.ResizeObserver ?
            new ResizeObserver(() => _moveIndicator(true)) :
            null
        resizeObserver?.observe(navRef.current)
        document.fonts?.ready?.then(() => { if(!isCancelled) _moveIndicator(true) })

        return () => {
            isCancelled = true
            resizeObserver?.disconnect()
        }
    }, [withIndicator, activeIndex])

    const _onLinkClicked = (link) => {
        setClickedLink(link)

        const changeTag = "nav-change-" + tag
        scheduler.clearAllWithTag(changeTag)
        navigation.navigateToSectionWithLink(link.href)

        scheduler.schedule(() => {
            setClickedLink(null)
        }, constants.SECTION_TRANSITION_TOTAL_TIME + 400, changeTag)
    }

    const indicatorClass = withIndicator ? `nav-base-with-indicator` : ``

    return (
        <nav className={`nav-base ${indicatorClass} ${className}`}
             id={id}
             ref={navRef}>
            {links.map((link, key) => {
                const Component = itemComponent
                return (
                    <Component key={key}
                               link={link}
                               active={_isActive(link)}
                               data={data}
                               onClick={() => { _onLinkClicked(link) }}/>
                )
            })}

            {withIndicator && (
                <span className={`nav-base-indicator`}
                      ref={indicatorRef}
                      aria-hidden={true}/>
            )}
        </nav>
    )
}

export default Nav
