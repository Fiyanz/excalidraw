import { describe, expect, it } from "vitest";

import { formatApiErrorMessage } from "./httpClient";
import {
  DEFAULT_WORKSPACE_NAME,
  resolveWorkspaceName,
} from "./workspaceNaming";

describe("resolveWorkspaceName", () => {
  it("returns trimmed custom name when non-empty", () => {
    expect(resolveWorkspaceName("  Sprint Planning  ", [])).toBe(
      "Sprint Planning",
    );
  });

  it("defaults to Untitled Workspace when input is empty or whitespace", () => {
    expect(resolveWorkspaceName("", [])).toBe(DEFAULT_WORKSPACE_NAME);
    expect(resolveWorkspaceName("   ", ["Design System"])).toBe(
      DEFAULT_WORKSPACE_NAME,
    );
  });

  it("increments default name suffix case-insensitively on collisions", () => {
    expect(
      resolveWorkspaceName("", ["untitled workspace", "Untitled Workspace 2"]),
    ).toBe("Untitled Workspace 3");
  });
});

describe("formatApiErrorMessage", () => {
  it("includes first Zod issue path and message when details are present", () => {
    expect(
      formatApiErrorMessage(
        {
          error: "Invalid request payload",
          details: [{ path: ["name"], message: "Required" }],
        },
        400,
      ),
    ).toBe("Invalid request payload (name: Required)");
  });

  it("falls back to base error or HTTP status when details are absent", () => {
    expect(formatApiErrorMessage({ error: "Unauthorized" }, 401)).toBe(
      "Unauthorized",
    );
    expect(formatApiErrorMessage(null, 500)).toBe("Request failed (500)");
  });
});
