import "./MouseLayerTooltip.scss"
import React, {useEffect, useState} from 'react'
import Tooltip from "/src/components/generic/Tooltip.jsx"

const VIEWPORT_MARGIN = 8
const TARGET_GAP = 8

function MouseLayerTooltip({ x, y, offset, targetElementParameters, animationTicks }) {
    const [displayingLabel, setDisplayingLabel] = useState("")

    /** @listens animationTicks **/
    useEffect(() => {
        const tooltipDiv = document.getElementById('mouse-layer-tooltip')
        if(!tooltipDiv)
            return

        _updatePosition(tooltipDiv)
        _detectLabel()
    }, [animationTicks])

    const _updatePosition = (tooltipDiv) => {
        const tooltipBounds = tooltipDiv.getBoundingClientRect()
        const maxX = window.innerWidth - tooltipBounds.width - VIEWPORT_MARGIN
        const targetX = Math.max(VIEWPORT_MARGIN, Math.min(x - tooltipBounds.width/2, maxX))
        const targetYAbove = y - tooltipBounds.height - offset/2 - TARGET_GAP
        const targetYBelow = y + offset/2 + TARGET_GAP

        const shouldPlaceBelow = targetYAbove < VIEWPORT_MARGIN
        const targetY = shouldPlaceBelow ? targetYBelow : targetYAbove

        tooltipDiv.classList.toggle("custom-tooltip-below", shouldPlaceBelow)
        tooltipDiv.style.setProperty("--tooltip-arrow-offset", `${x - targetX}px`)
        tooltipDiv.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`
    }

    const _detectLabel = () => {
        const dataTooltip = targetElementParameters?.dataTooltip || null
        if(dataTooltip !== "hidden") {
            setDisplayingLabel(dataTooltip)
        }
    }

    return (
        <Tooltip id={`mouse-layer-tooltip`}
                 label={displayingLabel || ""}/>
    )
}

export default MouseLayerTooltip