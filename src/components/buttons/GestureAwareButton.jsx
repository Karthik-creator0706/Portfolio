import "./GestureAwareButton.scss"
import React, {useRef} from 'react'

const DOUBLE_DISPATCH_GUARD_MS = 150

/**
 * A link-styled button that handles taps and clicks without the browser's default navigation. The click
 * handler is called in the same frame as the input (it used to wait for an extra re-render), and a tap and
 * its emulated click within 150ms only count once.
 */
function GestureAwareButton({ children, className = "", onClick = null, tooltip = "", disabled = false, hrefToolTip = null, ariaLabel = null, active = false }) {
    const isTouchedRef = useRef(false)
    const lastDispatchAtRef = useRef(0)

    const _onTouchStart = () => {
        isTouchedRef.current = true
    }

    const _onTouchMove = () => {
        isTouchedRef.current = false
    }

    const _onTouchEnd = () => {
        if(isTouchedRef.current)
            _dispatchClick()
        isTouchedRef.current = false
    }

    const _onClick = (e) => {
        e.preventDefault()
        e.stopPropagation()
        _dispatchClick()
    }

    // Without an href an <a> isn't focusable, so keyboard users couldn't reach the nav. Enter/Space activate it.
    const _onKeyDown = (e) => {
        if(e.key !== "Enter" && e.key !== " ")
            return
        e.preventDefault()
        _dispatchClick()
    }

    const _dispatchClick = () => {
        const now = Date.now()
        if(now - lastDispatchAtRef.current <= DOUBLE_DISPATCH_GUARD_MS)
            return

        lastDispatchAtRef.current = now
        onClick && onClick()
    }

    return (
        <a  className={`gesture-aware-button ${className}`}
            data-tooltip={tooltip}
            role={`button`}
            tabIndex={0}
            aria-label={ariaLabel || (tooltip ? String(tooltip).replace(/<[^>]*>/g, "") : undefined)}
            aria-current={active ? "page" : undefined}
            href={hrefToolTip}
            onKeyDown={_onKeyDown}
            onTouchStart={_onTouchStart}
            onTouchMove={_onTouchMove}
            onTouchEnd={_onTouchEnd}
            onClick={_onClick}
            draggable={false}>
            {children}
        </a>
    )
}

export default GestureAwareButton
