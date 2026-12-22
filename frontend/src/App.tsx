import {
    BrowserRouter,
    Routes,
    Route
} from "react-router-dom";

import Navbar from "./components/Navbar";

import Home from "./pages/Home";
import Explore from "./pages/Explore";
import Connect from "./pages/Connect";
import Play from "./pages/Play";

import "./App.css";

function App() {
    return (
        <BrowserRouter>
            <Navbar />

            <main className="page-content">
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/explore" element={<Explore />} />
                    <Route path="/connect" element={<Connect />} />
                    <Route path="/play" element={<Play />} />
                    <Route path="*" element={<h1>Page not found</h1>} />
                </Routes>
            </main>
        </BrowserRouter>
    );
}

export default App;