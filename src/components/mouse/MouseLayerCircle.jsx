import "./MouseLayerCircle.scss"
import React, {forwardRef} from 'react'

/**
 * The circle itself is static markup: MouseLayer moves, scales and fades it directly through the forwarded ref.
 */
const MouseLayerCircle = forwardRef(function MouseLayerCircle({ faIcon }, ref) {
    return (
        <div className={`mouse-layer-circle`}
             id={`mouse-layer-circle`}
             ref={ref}
             style={{opacity: 0}}>
            <MouseLayerCircleIcon faIcon={faIcon}/>
        </div>
    )
})

function MouseLayerCircleIcon({ faIcon }) {
    const hiddenClass = faIcon ?
        `` :
        `mouse-layer-circle-fa-icon-hidden`

    const displayClass = faIcon
        || `fa-solid fa-circle`

    return (
        <i className={`mouse-layer-circle-fa-icon ${hiddenClass} ${displayClass}`}/>
    )
}

export default MouseLayerCircle
