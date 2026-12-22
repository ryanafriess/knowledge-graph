import { Link } from "react-router-dom";
import { Network, Route, Gamepad2, ArrowUpRight } from "lucide-react";

import HeroGraph from "../components/HeroGraph";
import "./Home.css";

const modes = [
    {
        title: "Explore",
        description: "Expand an article's outgoing links and see where each page leads.",
        path: "/explore",
        icon: Network
    },
    {
        title: "Connect",
        description: "Find the shortest path through linked pages between two articles.",
        path: "/connect",
        icon: Route
    },
    {
        title: "Play",
        description: "Reach the destination by following links, using as few moves as you can.",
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
                    ARTICLE KNOWLEDGE GRAPH
                </span>

                <h1>
                    Explore the links <span>between articles.</span>
                </h1>

                <p>
                    Search for a page, follow its outgoing links,
                    or find a route to another article.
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