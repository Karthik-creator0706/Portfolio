import "./TextTyper.scss"
import React, {useEffect, useRef, useState} from 'react'
import {useUtils} from "/src/hooks/utils.js"
import {useNavigation} from "/src/providers/NavigationProvider.jsx"
import {useConstants} from "/src/hooks/constants.js"

const CURSOR_BLINK_SECONDS = 0.2
const MIN_STEP_SECONDS = 0.016
const LOADING_CHECK_SECONDS = 0.15
const MAX_LOADING_WAIT_SECONDS = 10

/**
 * Types, shows and deletes each string in turn. Driven by timers that fire only when a character or the cursor
 * changes, instead of re-rendering on every animation frame.
 */
function TextTyper({ strings, id, typingSpeed = 0.03, deletingSpeed = 0, displayTime = 2, className = "" }) {
    const utils = useUtils()
    const navigation = useNavigation()
    const constants = useConstants()

    const [currentText, setCurrentText] = useState("")
    const [status, setStatus] = useState(TextTyper.Status.INITIALIZING)
    const [cursorVisible, setCursorVisible] = useState(false)

    const isTransitioningRef = useRef(false)
    isTransitioningRef.current = navigation.isTransitioning()

    useEffect(() => {
        setCurrentText("")
        setCursorVisible(false)
        setStatus(TextTyper.Status.INITIALIZING)

        const parsedStrings = (strings || []).map(string => utils.string.stripHTMLTags(string)).filter(Boolean)
        if(!parsedStrings.length)
            return

        let wordIndex = 0
        let text = ""
        let currentStatus = TextTyper.Status.TYPING
        let shownFor = 0
        let cursor = false
        let timeoutId = null
        let waitedForLoading = 0

        const _setStatus = (newStatus) => {
            currentStatus = newStatus
            setStatus(newStatus)
        }

        const _setCursor = (visible) => {
            if(cursor === visible)
                return
            cursor = visible
            setCursorVisible(visible)
        }

        const _next = (seconds) => {
            timeoutId = setTimeout(_step, Math.max(seconds, MIN_STEP_SECONDS) * 1000)
        }

        const _step = () => {
            if(isTransitioningRef.current) {
                _setCursor(text.length > 0 ? !cursor : false)
                _next(CURSOR_BLINK_SECONDS)
                return
            }

            // Hold the first string until the preloader is gone, so visitors always see it typed from the start.
            const isLoading = !document.body.classList.contains(constants.HTML_CLASSES.bodyAfterLoading)
            if(isLoading && wordIndex === 0 && text.length === 0 && waitedForLoading < MAX_LOADING_WAIT_SECONDS) {
                waitedForLoading += LOADING_CHECK_SECONDS
                _next(LOADING_CHECK_SECONDS)
                return
            }

            const word = parsedStrings[wordIndex]

            if(currentStatus === TextTyper.Status.TYPING) {
                _setCursor(false)
                if(text.length < word.length) {
                    text = word.slice(0, text.length + 1)
                    setCurrentText(text)
                    _next(typingSpeed)
                    return
                }

                shownFor = 0
                _setStatus(TextTyper.Status.SHOWING)
                _next(CURSOR_BLINK_SECONDS)
                return
            }

            if(currentStatus === TextTyper.Status.SHOWING) {
                _setCursor(!cursor)
                shownFor += CURSOR_BLINK_SECONDS
                if(shownFor > displayTime)
                    _setStatus(TextTyper.Status.DELETING)
                _next(CURSOR_BLINK_SECONDS)
                return
            }

            if(currentStatus === TextTyper.Status.DELETING) {
                _setCursor(false)
                text = text.slice(0, -1)
                setCurrentText(text)
                if(!text.length) {
                    wordIndex = (wordIndex + 1) % parsedStrings.length
                    _setStatus(TextTyper.Status.TYPING)
                }
                _next(deletingSpeed)
            }
        }

        _setStatus(TextTyper.Status.TYPING)
        _next(typingSpeed)

        return () => clearTimeout(timeoutId)
    }, [(strings || []).join("|"), typingSpeed, deletingSpeed, displayTime])

    return (
        <div className={`text-typer ${className}`}>
            <TextTyperSpan currentText={currentText}
                           cursorVisible={cursorVisible}
                           status={status}/>
        </div>
    )
}

function TextTyperSpan({ currentText, cursorVisible, status }) {
    const visibleClass = cursorVisible ?
        `text-typer-span-cursor-visible` :
        ``

    const transitionClass = currentText.length === 0 ?
        `text-typer-span-cursor-no-transition` :
        ``

    const mainText = status === TextTyper.Status.SHOWING ?
        currentText :
        currentText.slice(0, -1)

    const lastChar = status === TextTyper.Status.SHOWING ?
        `` :
        currentText.slice(-1)

    return (
        <span className={`text-typer-span`}>
            {mainText}
            {lastChar && <span className="opacity-50">{lastChar}</span>}
            <span className={`text-typer-span-cursor ${visibleClass} ${transitionClass}`}>_</span>
        </span>
    );
}

TextTyper.Status = {
    INITIALIZING: "initializing",
    TYPING: "typing",
    SHOWING: "showing",
    DELETING: "deleting"
}

export default TextTyper