import "./SectionHeader.scss"
import React, {useEffect, useState} from 'react'
import {useViewport} from "/src/providers/ViewportProvider.jsx"
import {useParser} from "/src/hooks/parser.js"
import {useUtils} from "/src/hooks/utils.js"

function SectionHeader({ section }) {
    const viewport = useViewport()
    const parser = useParser()
    const utils = useUtils()

    const isMobileLayout = viewport.isMobileLayout()
    const parsedTitle = parser.parseSectionTitle(section)

    const titleClass = !isMobileLayout ?
        `lead-4` :
        ``

    const ghostWord = utils.string.stripHTMLTags(parsedTitle.navTitle || "")
    const ghostWords = Array.from({length: 8}, () => ghostWord)

    return (
        <header className={`section-header`}>
            <div className={`section-header-ghost`}
                 aria-hidden={true}>
                <div>
                    {ghostWords.map((word, key) => <span key={key}>{word}</span>)}
                </div>
            </div>

            {parsedTitle.prefix && (
                <div className={`section-header-prefix lead-2 mb-2`}>
                    <i className={`fa-solid fa-cubes`}/>
                    <span dangerouslySetInnerHTML={{__html: parsedTitle.prefix}}/>
                </div>
            )}

            <h2 className={`section-header-title ${titleClass} h3`}
                dangerouslySetInnerHTML={{__html: parsedTitle.title}}/>
        </header>
    )
}

export default SectionHeader