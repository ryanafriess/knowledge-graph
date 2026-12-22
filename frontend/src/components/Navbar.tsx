import { NavLink } from "react-router-dom";
import { Waypoints } from "lucide-react";

import "./Navbar.css";

export default function Navbar() {
    return (
        <header className="navbar">
            <NavLink to="/" className="brand">
                <Waypoints size={26} />
                <span>knowledge graph</span>
            </NavLink>
            <nav className="nav-links">
                <NavLink to="/explore">Explore</NavLink>
                <NavLink to="/connect">Connect</NavLink>
                <NavLink to="/play">Play</NavLink>
            </nav>
        </header>
    );
}