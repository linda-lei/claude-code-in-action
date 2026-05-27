"use client";

import { ToolInvocation } from "ai";
import { Loader2 } from "lucide-react";

// Derives a human-readable filename from a file path like "/components/Card.jsx" → "Card.jsx".
// Returns undefined if the path is missing or empty.
function getFilename(path: string | undefined): string | undefined {
  if (!path) return undefined;
  // Split on "/" and drop empty segments (handles leading/trailing slashes),
  // then take the last segment as the filename.
  const last = path.split("/").filter(Boolean).at(-1);
  // Fall back to the raw path string if no segments were found (e.g. path is just "/")
  return last ?? path;
}

// Maps a tool name + args to a short, friendly description of the operation.
// Exported so it can be unit-tested directly without rendering a component.
export function getToolLabel(toolInvocation: ToolInvocation): string {
  const { toolName, args } = toolInvocation;

  const filename = getFilename(args?.path);
  const command: string | undefined = args?.command;

  if (toolName === "str_replace_editor") {
    // If we don't have a path we can't produce a meaningful label — fall back to the raw tool name.
    if (!filename) return toolName;

    switch (command) {
      case "create":     return `Creating ${filename}`;
      case "str_replace": return `Editing ${filename}`;
      case "insert":     return `Editing ${filename}`;
      case "view":       return `Reading ${filename}`;
      case "undo_edit":  return `Undoing edit in ${filename}`;
      // Unknown command on a known tool — still better than nothing, but fall back below.
    }
  }

  if (toolName === "file_manager") {
    if (!filename) return toolName;

    switch (command) {
      case "rename": return `Renaming ${filename}`;
      case "delete": return `Deleting ${filename}`;
    }
  }

  // Fallback: unknown tool or unrecognised command — show the raw tool name as before.
  return toolName;
}

interface ToolInvocationBadgeProps {
  toolInvocation: ToolInvocation;
}

// Renders a small pill badge for a single AI tool call.
// Shows a spinner while the call is in-flight and a green dot once it completes.
export function ToolInvocationBadge({ toolInvocation }: ToolInvocationBadgeProps) {
  const label = getToolLabel(toolInvocation);

  // The AI SDK's ToolInvocation is a discriminated union on `state`.
  // TypeScript narrows through `&&`, so `.result` is accessible on the right side
  // only when `state === "result"`.
  const isComplete =
    toolInvocation.state === "result" && toolInvocation.result != null;

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {isComplete ? (
        <>
          {/* Green dot — operation finished successfully */}
          <div className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-neutral-700">{label}</span>
        </>
      ) : (
        <>
          {/* Spinner — operation still in progress */}
          <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
          <span className="text-neutral-700">{label}</span>
        </>
      )}
    </div>
  );
}
