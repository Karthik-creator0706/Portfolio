import "./LayoutImageCache.scss"
import React, {useEffect, useMemo, useState} from 'react'
import {useUtils} from "/src/hooks/utils.js"

/**
 * Warms the browser cache with every image the portfolio uses. It waits until the page is idle, so these
 * downloads never compete with what the visitor is actually looking at.
 */
function LayoutImageCache({ profile, settings, sections }) {
    const utils = useUtils()
    const [isIdle, setIsIdle] = useState(false)

    useEffect(() => {
        // On data saver or a slow connection, don't download every image up front: each one loads when it's shown.
        const connection = navigator.connection
        const isConstrained = connection?.saveData || /(^|-)2g$|^3g$/.test(connection?.effectiveType || "")
        if(isConstrained)
            return

        let handle = null
        let timeoutId = null
        const _start = () => {
            if(window.requestIdleCallback) handle = window.requestIdleCallback(() => setIsIdle(true), {timeout: 4000})
            else timeoutId = setTimeout(() => setIsIdle(true), 1500)
        }

        if(document.readyState === "complete") _start()
        else window.addEventListener("load", _start, {once: true})

        return () => {
            window.removeEventListener("load", _start)
            if(handle !== null) window.cancelIdleCallback?.(handle)
            clearTimeout(timeoutId)
        }
    }, [])

    const filtered = useMemo(() => {
        const imagesToCache = [
            profile.profileCardLogoUrl,
            profile.profileCardLogoUrlLight,
            profile.profilePictureUrl,
            ...(settings.imagesToCache || [])
        ]

        for(const section of sections) {
            const articles = section.data?.articles || []
            articles.forEach(article => {
                const items = article.items || []
                items.forEach(item => {
                    imagesToCache.push(item.img)
                })
            })
        }

        return [...new Set(imagesToCache.filter(image => image && !image.includes('{theme}')))]
    }, [profile, settings, sections])

    if(!isIdle)
        return null

    return (
        <div className={`layout-image-cache`}>
            {filtered.map((src, key) => (
                <img key={src}
                     src={utils.file.resolvePath(src)}
                     className={`cache-image`}
                     decoding={`async`}
                     alt={``}
                     aria-hidden="true"/>
            ))}
        </div>
    )
}

export default LayoutImageCache
