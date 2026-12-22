import {
    GitFork,
    Minimize2,
    Pin,
    PinOff,
    Focus,
    EyeOff
} from "lucide-react";

import type { NodeAction } from "../types/graph";

import "./NodeContextMenu.css";

interface NodeContextMenuProps {
    title: string;
    x: number;
    y: number;
    pinned: boolean;
    isRoot: boolean;
    onAction: (action: NodeAction) => void;
}

export default function NodeContextMenu({
    title,
    x,
    y,
    pinned,
    isRoot,
    onAction
}: NodeContextMenuProps) {
    const actions = [
        {
            id: "expand",
            label: "Expand connections",
            icon: GitFork
        },
        {
            id: "collapse",
            label: "Collapse connections",
            icon: Minimize2
        },
        {
            id: "pin",
            label: pinned ? "Unpin article" : "Pin article",
            icon: pinned ? PinOff : Pin
        },
        {
            id: "focus",
            label: "Focus on article",
            icon: Focus
        },
        {
            id: "hide",
            label: "Hide article",
            icon: EyeOff
        }
    ] as const;

    return (
        <div
            className="node-context-menu"
            style={{ left: x, top: y }}
            onContextMenu={e => e.preventDefault()}
        >
            <div className="context-menu-title">
                {title}
            </div>

            {actions.map(action => (
                <button
                    key={action.id}
                    type="button"
                    className={
                        action.id === "hide" ? "danger" : ""
                    }
                    disabled={isRoot && action.id === "hide"}
                    onClick={() => onAction(action.id)}
                >
                    <action.icon size={16} />
                    {action.label}
                </button>
            ))}
        </div>
    );
}