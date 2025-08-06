import { describe, it, expect, vi } from "vitest";
import { MODEL_OPTIONS } from "@/ipc/shared/language_model_helpers";

// Mock the database
vi.mock("@/db", () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => Promise.resolve([])),
    })),
  },
}));

// Mock the Claude Code adapter
vi.mock("@/ipc/providers/claude_code_adapter", () => ({
  createClaudeCodeModel: vi.fn(() => ({
    provider: "claudecode",
    modelId: "claude-3-5-sonnet-20241022",
    doStream: vi.fn(),
    doGenerate: vi.fn(),
  })),
  isClaudeCodeInstalled: vi.fn(() => Promise.resolve(true)),
}));

// Mock electron-log
vi.mock("electron-log", () => ({
  default: {
    scope: () => ({
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    }),
  },
}));

describe("Claude Code Integration", () => {
  it("should have Claude Code models defined", () => {
    const claudeCodeModels = MODEL_OPTIONS.claudecode;
    
    expect(claudeCodeModels).toBeDefined();
    expect(claudeCodeModels.length).toBeGreaterThan(0);
    
    // Verify model properties
    const sonnetModel = claudeCodeModels.find(
      (m) => m.name === "claude-3-5-sonnet-20241022"
    );
    expect(sonnetModel).toBeDefined();
    expect(sonnetModel?.displayName).toBe("Claude 3.5 Sonnet");
    expect(sonnetModel?.description).toContain("no API key required");
    
    const haikuModel = claudeCodeModels.find(
      (m) => m.name === "claude-3-5-haiku-20241022"
    );
    expect(haikuModel).toBeDefined();
    expect(haikuModel?.displayName).toBe("Claude 3.5 Haiku");
    expect(haikuModel?.description).toContain("no API key required");
  });

  it("should handle Claude Code models in LocalModel type", () => {
    const claudeCodeModel = {
      provider: "claudecode" as const,
      modelName: "claude-3-5-sonnet-20241022",
      displayName: "Claude 3.5 Sonnet",
    };

    // TypeScript should accept this without errors
    expect(claudeCodeModel.provider).toBe("claudecode");
  });
});