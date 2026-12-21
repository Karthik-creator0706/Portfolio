import "./Section.scss"
import React, {useEffect, useState} from 'react'
import {useScheduler} from "/src/hooks/scheduler.js"
import Scrollable from "/src/components/capabilities/Scrollable.jsx"
import {useFeedbacks} from "/src/providers/FeedbacksProvider.jsx"
import {useInput} from "/src/providers/InputProvider.jsx"
import {useViewport} from "/src/providers/ViewportProvider.jsx"
import SectionContent from "/src/components/sections/SectionContent.jsx"
import NavToolFullscreenToggle from "/src/components/nav/tools/NavToolFullscreenToggle.jsx"
import {useNavigation} from "/src/providers/NavigationProvider.jsx"
import {useConstants} from "/src/hooks/constants.js"

const PREWARM_START_DELAY_MS = 1200
const PREWARM_STAGGER_MS = 350
const PREWARM_RETRY_MS = 500

// Section transition timing. These are also handed to the stylesheet as CSS variables (see SectionRenderer), so
// the CSS durations and the JS state changes can't drift apart and cut an animation short.
const HIDE_DELAY_MS = 50
const HIDE_DURATION_MS = 450
const SHOW_DELAY_MS = 50
const SHOW_DURATION_MS = 500
const SETTLE_MS = 40

function Section({ section, index = 0, visible, shouldTransition }) {
    const [status, setStatus] = useState(Section.Status.HIDDEN)
    const [shouldResetScroll, setShouldResetScroll] = useState(false)
    const [isBuilt, setIsBuilt] = useState(false)
    const navigation = useNavigation()
    const constants = useConstants()

    const isHidden = status === Section.Status.HIDDEN
    const willShow = status === Section.Status.WILL_SHOW

    /** Once built, a section stays in the page (hidden with display: none), so coming back to it is instant. **/
    useEffect(() => {
        if(!isHidden)
            setIsBuilt(true)
    }, [isHidden])

    /**
     * Builds hidden sections ahead of time, one per idle moment, once the loading screen is gone and no
     * section change is animating. A navbar click then only has to animate, not build a whole section.
     */
    useEffect(() => {
        let isCancelled = false
        let timeoutId = null
        let idleHandle = null

        const _build = () => {
            if(!isCancelled)
                setIsBuilt(true)
        }

        const _tryBuild = () => {
            if(isCancelled)
                return

            const isLoading = !document.body.classList.contains(constants.HTML_CLASSES.bodyAfterLoading)
            const isAnimating = Boolean(document.querySelector(".layout-slideshow-transitioning"))
            if(isLoading || isAnimating) {
                timeoutId = setTimeout(_tryBuild, PREWARM_RETRY_MS)
                return
            }

            if(window.requestIdleCallback) idleHandle = window.requestIdleCallback(_build, {timeout: 3000})
            else timeoutId = setTimeout(_build, 200)
        }

        timeoutId = setTimeout(_tryBuild, PREWARM_START_DELAY_MS + index * PREWARM_STAGGER_MS)

        return () => {
            isCancelled = true
            clearTimeout(timeoutId)
            if(idleHandle !== null)
                window.cancelIdleCallback?.(idleHandle)
        }
    }, [])

    /**
     * Right after a hidden section is built, lay it out once (never painted: it stays visibility: hidden and the
     * class is removed before the next frame). A section's first layout is dominated by shaping its text, which the
     * browser then caches, so doing it here at idle time keeps the first real visit from stalling.
     */
    useEffect(() => {
        if(!isBuilt)
            return

        let isCancelled = false
        let timeoutId = null
        let idleHandle = null

        const _warmLayout = () => {
            if(isCancelled)
                return

            const sectionEl = document.getElementById(`section-${section.id}`)
            if(!sectionEl || !sectionEl.classList.contains(`section-${Section.Status.HIDDEN}`))
                return

            if(document.querySelector(".layout-slideshow-transitioning")) {
                timeoutId = setTimeout(_schedule, PREWARM_RETRY_MS)
                return
            }

            sectionEl.classList.add("section-prewarm")
            void sectionEl.offsetHeight
            sectionEl.classList.remove("section-prewarm")
        }

        const _schedule = () => {
            if(window.requestIdleCallback) idleHandle = window.requestIdleCallback(_warmLayout, {timeout: 3000})
            else timeoutId = setTimeout(_warmLayout, 200)
        }

        _schedule()

        return () => {
            isCancelled = true
            clearTimeout(timeoutId)
            if(idleHandle !== null)
                window.cancelIdleCallback?.(idleHandle)
        }
    }, [isBuilt])

    useEffect(() => {
        if(!willShow)
            return
        setShouldResetScroll(true)
    }, [willShow])

    useEffect(() => {
        setShouldResetScroll(true)
    }, [navigation.shouldForceScrollToTopCount])

    return (
        <>
            <SectionTransitionManager section={section}
                                      visible={visible}
                                      shouldTransition={shouldTransition}
                                      status={status}
                                      setStatus={setStatus}/>

            {(isBuilt || !isHidden) && (
                <SectionRenderer section={section}
                                 status={status}
                                 shouldResetScroll={shouldResetScroll}
                                 setShouldResetScroll={setShouldResetScroll}/>
            )}

            {!isHidden && (
                <SectionFocusManager section={section}
                                     status={status}/>
            )}
        </>
    )
}

function SectionRenderer({ section, status, shouldResetScroll, setShouldResetScroll}) {
    const viewport = useViewport()
    const layoutConstraints = viewport.getLayoutConstraints()
    const canToggleFullscreen = layoutConstraints.canToggleFullscreen

    const statusClassName = `section-${status}`

    return (
        <section className={`section ${statusClassName}`}
                 id={`section-${section.id}`}
                 style={SECTION_TIMING_STYLE}>
            {canToggleFullscreen && (
                <NavToolFullscreenToggle className={`section-fullscreen-toggle`}/>
            )}

            <Scrollable id={`scrollable-${section.id}`}
                        className={`section-scrollable`}
                        shouldResetScroll={shouldResetScroll}
                        setShouldResetScroll={setShouldResetScroll}>
                <SectionContent section={section}/>
            </Scrollable>
        </section>
    )
}

const SECTION_TIMING_STYLE = {
    "--section-hide-duration": `${HIDE_DURATION_MS}ms`,
    "--section-show-duration": `${SHOW_DURATION_MS}ms`,
}

function SectionTransitionManager({ section, visible, shouldTransition, status, setStatus }) {
    const scheduler = useScheduler()

    const schedulerTag = section?.id + "-transition"

    useEffect(() => {
        if(!shouldTransition) {
            if(visible) _showInstantly()
            else _hideInstantly()
        }
        else {
            if(visible) _tweenIn()
            else _tweenOut()
        }
    }, [visible])

    const _hideInstantly = () => {
        scheduler.clearAllWithTag(schedulerTag)
        setStatus(Section.Status.HIDDEN)
    }

    const _showInstantly = () => {
        scheduler.clearAllWithTag(schedulerTag)
        setStatus(Section.Status.SHOWN)
    }

    const _tweenOut = () => {
        scheduler.clearAllWithTag(schedulerTag)
        setStatus(Section.Status.WILL_HIDE)
        scheduler.schedule(() => { setStatus(Section.Status.HIDING) }, HIDE_DELAY_MS, schedulerTag)
        scheduler.schedule(() => { setStatus(Section.Status.HIDDEN) }, HIDE_DELAY_MS + HIDE_DURATION_MS + SETTLE_MS, schedulerTag)
    }

    const _tweenIn = () => {
        scheduler.clearAllWithTag(schedulerTag)
        setStatus(Section.Status.WILL_SHOW)
        // A couple of frames in WILL_SHOW are enough for the start position (and scroll reset) to apply.
        scheduler.schedule(() => { setStatus(Section.Status.SHOWING) }, SHOW_DELAY_MS, schedulerTag)
        scheduler.schedule(() => { setStatus(Section.Status.SHOWN) }, SHOW_DELAY_MS + SHOW_DURATION_MS + SETTLE_MS, schedulerTag)
    }
}

function SectionFocusManager({ section, status }) {
    const feedbacks = useFeedbacks()
    const input = useInput()
    const viewport = useViewport()

    const isFocusingForbidden = viewport.isMobileLayout() ||
        feedbacks.isBlockedByOverlay() ||
        status !== Section.Status.SHOWN

    useEffect(() => {
        if(status === Section.Status.SHOWN) _focus()
        else if(status !== Section.Status.HIDDEN) _blur()
    }, [status])

    useEffect(() => {
        if(status !== Section.Status.SHOWN)
            return

        const keyId = input.lastKeyPressed?.id
        if(keyId === "ArrowUp" || keyId === "ArrowDown")
            _focus(true)
    }, [input.lastKeyPressed])

    const _getScrollableElement = () => {
        const sectionEl = document.getElementById(`section-${section.id}`)
        if(!sectionEl)
            return null

        return document.getElementById(`section-${section.id}`).querySelector('.scrollable')
    }

    const _focus = () => {
        const sectionScrollableEl = _getScrollableElement()
        if(!sectionScrollableEl)
            return

        if(!isFocusingForbidden)
            sectionScrollableEl.focus()
    }

    const _blur = () => {
        const sectionScrollableEl = _getScrollableElement()
        if(!sectionScrollableEl)
            return

        if(!isFocusingForbidden)
            sectionScrollableEl.blur()
    }
}

Section.Status = {
    SHOWING: "showing",
    SHOWN: "shown",
    HIDING: "hiding",
    HIDDEN: "hidden",
    WILL_HIDE: "will-hide",
    WILL_SHOW: "will-show"
}

export default Section