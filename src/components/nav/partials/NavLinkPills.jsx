import "./NavLinkPills.scss"
import React, {useEffect, useState} from 'react'
import Nav from "/src/components/nav/base/Nav.jsx"
import GestureAwareButton from "/src/components/buttons/GestureAwareButton.jsx"

function NavLinkPills({ links, id, className = "" }) {
    const visible = links.length >= 2
    // Collapses smoothly instead of popping in and out (display: none made the page below jump by its height).
    const visibleClass = visible ? `` : `nav-link-pills-collapsed`

    return (
        <Nav id={id}
             links={links}
             data={null}
             tag={id}
             className={`nav-link-pills ${className} ${visibleClass}`}
             itemComponent={NavLinkPillsLink}/>
    )
}

function NavLinkPillsLink({ link, active, data, onClick, onClickTimeout }) {
    const activeClass = active ?
        `nav-link-pills-link-active` :
        ``

    return (
        <GestureAwareButton className={`nav-link-pills-link ${activeClass}`}
                            active={active}
                            onClick={onClick}>
            <i className={`${link.faIcon}`}/>
            <span dangerouslySetInnerHTML={{__html: link.label}}/>
        </GestureAwareButton>
    )
}

export default NavLinkPills