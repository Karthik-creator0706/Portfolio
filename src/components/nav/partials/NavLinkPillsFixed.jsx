import "./NavLinkPillsFixed.scss"
import React, {useState} from 'react'
import NavLinkPills from "/src/components/nav/partials/NavLinkPills.jsx"
import {useViewport, useWindowScroll} from "/src/providers/ViewportProvider.jsx"
import {useNavigation} from "/src/providers/NavigationProvider.jsx"

function NavLinkPillsFixed({ links, className = "" }) {
    const navigation = useNavigation()
    const viewport = useViewport()

    const [status, setStatus] = useState(NavLinkPillsFixed.Status.HIDDEN)

    // Runs at most once per frame while scrolling, and only re-renders when the status actually changes.
    useWindowScroll(() => {
        const navToolsEl = document.querySelector("#nav-link-pills-menu")
        const navToolsElRect = navToolsEl?.getBoundingClientRect()

        if(!navToolsElRect || viewport.innerHeight < 400) {
            setStatus(NavLinkPillsFixed.Status.HIDDEN)
            return
        }

        const navToolsStartY = navToolsElRect.y
        const navToolsEndY = navToolsElRect.y + navToolsElRect.height

        if(navigation.nextSection || navigation.scheduledNextSection) setStatus(NavLinkPillsFixed.Status.HIDING)
        else if(navToolsEndY < 0 && navToolsStartY < 0) setStatus(NavLinkPillsFixed.Status.SHOWN)
        else if(navToolsStartY < 0) setStatus(NavLinkPillsFixed.Status.HIDING)
        else setStatus(NavLinkPillsFixed.Status.HIDDEN)
    }, [viewport.innerHeight, navigation.nextSection, navigation.scheduledNextSection])

    return (
        <div className={`nav-link-pills-fixed-wrapper nav-link-pills-fixed-wrapper-${status}`}>
            <NavLinkPills id={"nav-link-pills-fixed"}
                          className={className}
                          links={links}/>
        </div>
    )
}

NavLinkPillsFixed.Status = {
    SHOWN: "shown",
    HIDING: "hiding",
    HIDDEN: "hidden"
}

export default NavLinkPillsFixed
