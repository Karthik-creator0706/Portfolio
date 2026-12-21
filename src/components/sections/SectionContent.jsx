import "./SectionContent.scss"
import React, {memo} from 'react'
import SectionHeader from "/src/components/sections/SectionHeader.jsx"
import SectionBody from "/src/components/sections/SectionBody.jsx"

/**
 * Memoized: a section's content only depends on its data, so navigation state changes (which re-render every
 * Section) don't re-render every card of every section. Components inside that read a context still update.
 */
const SectionContent = memo(function SectionContent({ section }) {
    return (
        <div className={`section-content`}>
            <div className={`section-content-border-decoration section-content-border-decoration-top-left`}/>

            <div className={`section-content-elements-wrapper`}>
                <SectionHeader section={section}/>
                <SectionBody section={section}/>
            </div>
        </div>
    )
})

export default SectionContent