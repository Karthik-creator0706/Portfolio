/**
 * @author Karthik
 * @date 2026-09-01
 * @description This provider tracks the viewport size and scroll position, and provides utility functions to manage breakpoints and layout constraints.
 * The scroll position is read live from the window instead of being kept in state: storing it in state re-rendered the
 * whole app on every scroll event. Components that must react to scrolling subscribe with useWindowScroll().
 */

import React, {createContext, useContext, useEffect, useMemo, useState} from 'react'
import {useUtils} from "/src/hooks/utils.js"
import {useScheduler} from "/src/hooks/scheduler.js"
import {useData} from "/src/providers/DataProvider.jsx"

let cachedMobileBreakpoint = null

function ViewportProvider({ children }) {
    const data = useData()
    const utils = useUtils()
    const scheduler = useScheduler()

    const bootstrapBreakpoints = utils.css.BREAKPOINTS
    const tag = "viewport-provider"

    const [innerWidth, setInnerWidth] = useState(window.innerWidth)
    const [innerHeight, setInnerHeight] = useState(window.innerHeight)
    const [didCreateListeners, setDidCreateListeners] = useState(false)
    const [clipboardText, setClipboardText] = useState(null)

    useEffect(() => {
        let resizeFrameId = null

        const _applySize = () => {
            resizeFrameId = null
            setInnerWidth(window.innerWidth)
            setInnerHeight(window.innerHeight)
        }

        // Coalesces the burst of resize events into a single update per frame.
        const _onResize = () => {
            if(resizeFrameId === null)
                resizeFrameId = requestAnimationFrame(_applySize)
        }

        window.addEventListener('resize', _onResize, {passive: true})
        _applySize()
        setDidCreateListeners(true)

        if(utils.device.isTouchDevice() && utils.device.isAndroid())
             document.body.classList.add("body-android")

        return () => {
            window.removeEventListener('resize', _onResize)
            cancelAnimationFrame(resizeFrameId)
            scheduler.clearAllWithTag(tag)
            setDidCreateListeners(false)
        }
    }, [])

    const isBreakpoint = (breakpoint) => {
        return innerWidth >= bootstrapBreakpoints[breakpoint]
    }

    const getBreakpoint = () => {
        const width = innerWidth
        if (width < bootstrapBreakpoints.sm) return 'xs'
        if (width < bootstrapBreakpoints.md) return 'sm'
        if (width < bootstrapBreakpoints.lg) return 'md'
        if (width < bootstrapBreakpoints.xl) return 'lg'
        if (width < bootstrapBreakpoints.xxl) return 'xl'
        return 'xxl'
    }

    const isMobileLayout = () => {
        // The variable never changes at runtime; reading it forces a style recalculation, so do it only once.
        if(!cachedMobileBreakpoint)
            cachedMobileBreakpoint = utils.css.getRootSCSSVariable("--max-breakpoint-for-tabbed-interface")
        return !isBreakpoint(cachedMobileBreakpoint)
    }

    const isDesktopLayout = () => {
        return !isMobileLayout()
    }

    const getValueFromBreakpointHash = (hash) => {
        for(let i in hash)
            if(isBreakpoint(i)) return hash[i]
        return hash['default']
    }

    const getCustomBreakpoint = (breakpointHash) => {
        const matchedKey = Object.keys(breakpointHash)
            .map(Number)
            .filter(bp => innerWidth >= bp)
            .sort((a, b) => b - a)[0]
        return breakpointHash[matchedKey] || null
    }

    const getLayoutConstraints = () => {
        return {
            canToggleFullscreen: data.getSettings().templateSettings.fullscreenEnabled && !isMobileLayout() && !utils.device.isIOS() && !utils.device.isSafari(),
            shouldAddFooterOffset: utils.device.isIOS() && utils.device.isChrome()
        }
    }

    const copyToClipboard = async (text) => {
        if(isCopiedToClipboard(text))
            return

        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text)
            window.lastCopiedToClipboardText = text
            setClipboardText(text)
            return
        }

        const textArea = document.createElement("textarea")
        textArea.value = text
        textArea.style.position = "absolute"
        textArea.style.visibility = "hidden"
        document.body.append(textArea)
        textArea.select()

        try {
            document.execCommand('copy')
            window.lastCopiedToClipboardText = text
            setClipboardText(text)
        }
        catch (error) {}
        finally {
            textArea.remove()
        }
    }

    const isCopiedToClipboard = (text) => {
        return clipboardText === text
    }

    const value = useMemo(() => ({
        get scrollX() { return window.scrollX },
        get scrollY() { return window.scrollY },
        innerWidth,
        innerHeight,

        isBreakpoint,
        getBreakpoint,
        isMobileLayout,
        isDesktopLayout,
        getValueFromBreakpointHash,
        getLayoutConstraints,
        getCustomBreakpoint,
        copyToClipboard,
        isCopiedToClipboard
    }), [innerWidth, innerHeight, clipboardText])

    return (
        <ViewportContext.Provider value={value}>
            {didCreateListeners && (
                <>{children}</>
            )}
        </ViewportContext.Provider>
    )
}

const ViewportContext = createContext(null)

/**
 * @return {{
 *    scrollX: Number,
 *    scrollY: Number,
 *    innerWidth: Number,
 *    innerHeight: Number,
 *
 *    isBreakpoint: Function,
 *    getBreakpoint: Function,
 *    isMobileLayout: Function,
 *    isDesktopLayout: Function,
 *    getValueFromBreakpointHash: Function,
 *    getLayoutConstraints: Function,
 *    getCustomBreakpoint: Function,
 *    copyToClipboard: Function,
 *    isCopiedToClipboard: Function
 * }}
 */
export const useViewport = () => useContext(ViewportContext)

/**
 * Calls the listener with window.scrollY at most once per frame while the window scrolls (and once on mount).
 * The listener is passive, so it never delays scrolling.
 * @param {Function} listener
 * @param {Array} deps
 */
export const useWindowScroll = (listener, deps = []) => {
    useEffect(() => {
        let frameId = null
        const _run = () => {
            frameId = null
            listener(window.scrollY)
        }

        const _onScroll = () => {
            if(frameId === null)
                frameId = requestAnimationFrame(_run)
        }

        window.addEventListener('scroll', _onScroll, {passive: true})
        _run()

        return () => {
            window.removeEventListener('scroll', _onScroll)
            cancelAnimationFrame(frameId)
        }
    }, deps)
}

export default ViewportProvider
