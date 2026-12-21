import "./NavTopbar.scss"
import React from 'react'
import {useViewport} from "/src/providers/ViewportProvider.jsx"
import Nav from "/src/components/nav/base/Nav.jsx"
import NavProfileCard from "/src/components/nav/partials/NavProfileCard.jsx"
import NavToolList from "/src/components/nav/partials/NavToolList.jsx"
import GestureAwareButton from "/src/components/buttons/GestureAwareButton.jsx"

function NavTopbar({ profile, links }) {
    const viewport = useViewport()

    const data = {showLabels: viewport.isBreakpoint("xl")}

    return (
        <header className={`nav-topbar`}>
            <NavProfileCard profile={profile}
                            expanded={true}/>

            <Nav links={links}
                 data={data}
                 tag={`nav-topbar`}
                 withIndicator={true}
                 className={`nav-topbar-links`}
                 itemComponent={NavTopbarLink}/>

            <NavToolList expanded={true}/>
        </header>
    )
}

function NavTopbarLink({ link, active, data, onClick }) {
    const activeClass = active ?
        `nav-topbar-link-active` :
        ``

    return (
        <GestureAwareButton className={`nav-topbar-link ${activeClass}`}
                            active={active}
                            hrefToolTip={link.href}
                            tooltip={data.showLabels ? null : link.label}
                            onClick={onClick}>
            {data.showLabels ?
                <span dangerouslySetInnerHTML={{__html: link.label}}/> :
                <i className={`${link.faIcon}`}/>}
        </GestureAwareButton>
    )
}

export default NavTopbar
