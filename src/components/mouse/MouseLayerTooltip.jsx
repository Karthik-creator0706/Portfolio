import "./MouseLayerTooltip.scss"
import React, {forwardRef, useEffect, useImperativeHandle, useState} from 'react'
import Tooltip from "/src/components/generic/Tooltip.jsx"

const TOOLTIP_ID = `mouse-layer-tooltip`

/**
 * Shows the hovered element's data-tooltip label. MouseLayer positions it through the forwarded ref.
 */
const MouseLayerTooltip = forwardRef(function MouseLayerTooltip({ targetElementParameters }, ref) {
    const [displayingLabel, setDisplayingLabel] = useState("")

    useImperativeHandle(ref, () => document.getElementById(TOOLTIP_ID), [])

    /** @listens targetElementParameters **/
    useEffect(() => {
        const dataTooltip = targetElementParameters?.dataTooltip || null
        if(dataTooltip !== "hidden")
            setDisplayingLabel(dataTooltip)
    }, [targetElementParameters])

    return (
        <Tooltip id={TOOLTIP_ID}
                 label={displayingLabel || ""}/>
    )
})

export default MouseLayerTooltip
