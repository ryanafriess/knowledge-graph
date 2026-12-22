import { Link } from "react-router-dom";
import { Network, Route, Gamepad2, ArrowUpRight } from "lucide-react";

import HeroGraph from "../components/HeroGraph";
import "./Home.css";

const modes = [
    {
        title: "Explore",
        description: "Get lost in a network of ideas. Discover where your curiosity takes you.",
        path: "/explore",
        icon: Network
    },
    {
        title: "Connect",
        description: "Discover the shortest path between two seemingly unrelated topics.",
        path: "/connect",
        icon: Route
    },
    {
        title: "Play",
        description: "Navigate between articles in as few moves as possible.",
        path: "/play",
        icon: Gamepad2
    }
];

export default function Home() {
    return (
        <div className="home">
            <section className="hero">
                <HeroGraph />

                <span className="hero-label">
                    A DIFFERENT WAY TO DISCOVER
                </span>

                <h1>
                    Everything is <span>connected.</span>
                </h1>

                <p>
                    Explore the invisible connections between
                    the world's knowledge. Follow your curiosity
                    and see where it takes you.
                </p>
            </section>

            <section className="mode-grid">
                {modes.map((mode) => (
                    <Link
                        key={mode.path}
                        to={mode.path}
                        className="mode-card"
                    >
                        <mode.icon size={28} />

                        <h2>{mode.title}</h2>

                        <p>{mode.description}</p>

                        <ArrowUpRight
                            size={20}
                            className="mode-arrow"
                        />
                    </Link>
                ))}
            </section>

            <section className="home-stats">
                <div>
                    <strong>4,604</strong>
                    <span>Articles</span>
                </div>

                <div>
                    <strong>119,882</strong>
                    <span>Connections</span>
                </div>

                <div>
                    <strong>3</strong>
                    <span>Ways to explore</span>
                </div>
            </section>
        </div>
    );
}