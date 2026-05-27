import { test, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolInvocationBadge, getToolLabel } from "../ToolInvocationBadge";

// Mock Loader2 so we can find it by data-testid without dealing with SVG rendering.
vi.mock("lucide-react", () => ({
  Loader2: ({ className }: { className?: string }) => (
    <div className={className} data-testid="loader" />
  ),
}));

afterEach(() => {
  cleanup(); // Remove rendered components from the DOM between tests
});

beforeEach(() => {
  vi.clearAllMocks();
});

// ─── getToolLabel unit tests ───────────────────────────────────────────────
// These call the exported helper directly — no rendering needed.

test("str_replace_editor create → Creating filename", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "str_replace_editor",
      args: { command: "create", path: "/components/Card.jsx" },
    })
  ).toBe("Creating Card.jsx");
});

test("str_replace_editor str_replace → Editing filename", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "str_replace_editor",
      args: { command: "str_replace", path: "/App.jsx" },
    })
  ).toBe("Editing App.jsx");
});

test("str_replace_editor insert → Editing filename", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "str_replace_editor",
      args: { command: "insert", path: "/App.jsx" },
    })
  ).toBe("Editing App.jsx");
});

test("str_replace_editor view → Reading filename", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "str_replace_editor",
      args: { command: "view", path: "/lib/utils.ts" },
    })
  ).toBe("Reading utils.ts");
});

test("str_replace_editor undo_edit → Undoing edit in filename", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "str_replace_editor",
      args: { command: "undo_edit", path: "/App.jsx" },
    })
  ).toBe("Undoing edit in App.jsx");
});

test("file_manager rename → Renaming filename", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "file_manager",
      args: { command: "rename", path: "/old.jsx", new_path: "/new.jsx" },
    })
  ).toBe("Renaming old.jsx");
});

test("file_manager delete → Deleting filename", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "file_manager",
      args: { command: "delete", path: "/Card.jsx" },
    })
  ).toBe("Deleting Card.jsx");
});

test("unknown tool → falls back to raw tool name", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "unknown_tool",
      args: { command: "foo", path: "/x.ts" },
    })
  ).toBe("unknown_tool");
});

test("unknown command on known tool → falls back to raw tool name", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "str_replace_editor",
      args: { command: "unsupported_cmd", path: "/x.ts" },
    })
  ).toBe("str_replace_editor");
});

test("empty args → falls back to raw tool name", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "str_replace_editor",
      args: {},
    })
  ).toBe("str_replace_editor");
});

test("undefined args → falls back to raw tool name without crashing", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "str_replace_editor",
      args: undefined as any, // simulating a missing args payload
    })
  ).toBe("str_replace_editor");
});

test("bare filename with no slashes → uses filename as-is", () => {
  expect(
    getToolLabel({
      state: "call",
      toolCallId: "1",
      toolName: "file_manager",
      args: { command: "delete", path: "index.ts" },
    })
  ).toBe("Deleting index.ts");
});

// ─── Render tests ─────────────────────────────────────────────────────────
// Use a concrete "create" fixture so the label is always "Creating Card.jsx".

const createCallFixture = {
  state: "call" as const,
  toolCallId: "t1",
  toolName: "str_replace_editor",
  args: { command: "create", path: "/components/Card.jsx" },
};

test("in-flight call state: shows spinner and label text", () => {
  render(<ToolInvocationBadge toolInvocation={createCallFixture} />);

  // Spinner should be present while the tool call is not yet complete
  expect(screen.getByTestId("loader")).toBeDefined();
  // Human-readable label should appear
  expect(screen.getByText("Creating Card.jsx")).toBeDefined();
});

test("in-flight call state: does NOT show green dot", () => {
  const { container } = render(
    <ToolInvocationBadge toolInvocation={createCallFixture} />
  );
  // The green dot is a div with bg-emerald-500; it should be absent while loading
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("partial-call state: shows spinner (not complete)", () => {
  render(
    <ToolInvocationBadge
      toolInvocation={{ ...createCallFixture, state: "partial-call" }}
    />
  );
  expect(screen.getByTestId("loader")).toBeDefined();
});

test("result state with truthy result: shows green dot and label", () => {
  const { container } = render(
    <ToolInvocationBadge
      toolInvocation={{
        state: "result",
        toolCallId: "t1",
        toolName: "str_replace_editor",
        args: { command: "create", path: "/components/Card.jsx" },
        result: { success: true },
      }}
    />
  );

  // Green dot should appear when the tool call completed successfully
  expect(container.querySelector(".bg-emerald-500")).toBeDefined();
  // No spinner
  expect(screen.queryByTestId("loader")).toBeNull();
  // Label still visible
  expect(screen.getByText("Creating Card.jsx")).toBeDefined();
});

test("result state with null result: shows spinner (null result = not truly complete)", () => {
  render(
    <ToolInvocationBadge
      toolInvocation={{
        state: "result",
        toolCallId: "t1",
        toolName: "str_replace_editor",
        args: { command: "create", path: "/components/Card.jsx" },
        result: null,
      }}
    />
  );

  // A null result does not satisfy `result != null`, so spinner shows instead of green dot
  expect(screen.getByTestId("loader")).toBeDefined();
});
