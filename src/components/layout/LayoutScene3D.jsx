import "./LayoutScene3D.scss"
import React, {useEffect, useRef} from 'react'
import {useData} from "/src/providers/DataProvider.jsx"
import {useNavigation} from "/src/providers/NavigationProvider.jsx"
import {useTheme} from "/src/providers/ThemeProvider.jsx"
import {useFeedbacks} from "/src/providers/FeedbacksProvider.jsx"
import {useUtils} from "/src/hooks/utils.js"

function LayoutScene3D() {
    const data = useData()
    const navigation = useNavigation()
    const theme = useTheme()
    const utils = useUtils()
    const feedbacks = useFeedbacks()
    const isCovered = Boolean(feedbacks?.isBlockedByOverlay())
    const isCoveredRef = useRef(isCovered)
    isCoveredRef.current = isCovered

    const canvasRef = useRef(null)
    const sceneRef = useRef(null)

    const sectionIndex = Math.max(0, data.getSections().findIndex(section => section.id === navigation.targetSection?.id))
    const themeId = theme.getSelectedTheme()?.id

    const sectionIndexRef = useRef(sectionIndex)
    sectionIndexRef.current = sectionIndex

    const _applyPalette = () => {
        sceneRef.current?.setPalette({
            primary: utils.css.getRootSCSSVariable("--scene-primary"),
            accent: utils.css.getRootSCSSVariable("--theme-primary"),
            background: utils.css.getRootSCSSVariable("--theme-background"),
        })
    }

    /** @constructs **/
    useEffect(() => {
        let isCancelled = false
        const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches

        // A device without WebGL simply keeps the gradient backdrop from the stylesheet.
        import("/src/components/layout/scene/createScene.js").then(({createScene}) => {
            if(isCancelled)
                return

            sceneRef.current = createScene(canvasRef.current, {animate})
            sceneRef.current.setSection(sectionIndexRef.current)
            sceneRef.current.setPaused(isCoveredRef.current)
            _applyPalette()
        }).catch(error => {
            utils.log.warn("LayoutScene3D", `The 3D scene is unavailable: ${error.message}`)
        })

        return () => {
            isCancelled = true
            sceneRef.current?.destroy()
            sceneRef.current = null
        }
    }, [])

    /** @listens sectionIndex **/
    useEffect(() => {
        sceneRef.current?.setSection(sectionIndex)
    }, [sectionIndex])

    /** @listens isCovered - a modal hides the scene, so give its GPU time to the modal's animations **/
    useEffect(() => {
        sceneRef.current?.setPaused(isCovered)
    }, [isCovered])

    /** @listens themeId **/
    useEffect(() => {
        _applyPalette()
    }, [themeId])

    return (
        <div className={`layout-scene-3d`}>
            <canvas ref={canvasRef}/>
        </div>
    )
}

export default LayoutScene3D
