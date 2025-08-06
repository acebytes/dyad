import { ipcMain } from "electron";
import log from "electron-log";
import { LocalModelListResponse, LocalModel } from "../ipc_types";
import { isClaudeCodeInstalled } from "../providers/claude_code_adapter";
import { MODEL_OPTIONS } from "../shared/language_model_helpers";

const logger = log.scope("claude_code_handler");

/**
 * Get available Claude Code models
 * Unlike Ollama/LM Studio, we have a fixed set of models since they're determined by the CLI
 */
async function getClaudeCodeModels(): Promise<LocalModelListResponse> {
  try {
    // Check if Claude Code is installed
    const isInstalled = await isClaudeCodeInstalled();
    
    if (!isInstalled) {
      throw new Error(
        "Claude Code CLI is not installed or not accessible. Please install Claude Code from https://claude.ai/code"
      );
    }

    // Get models from our configuration
    const claudeCodeModels = MODEL_OPTIONS.claudecode || [];
    
    const models: LocalModel[] = claudeCodeModels.map((model) => ({
      modelName: model.name,
      displayName: model.displayName,
      provider: "claudecode",
    }));

    logger.info(`Claude Code available with ${models.length} models`);
    return { models };
  } catch (error) {
    logger.error("Failed to get Claude Code models:", error);
    throw error;
  }
}

/**
 * Check if Claude Code CLI is installed
 */
async function checkClaudeCodeInstallation(): Promise<{ installed: boolean; version?: string }> {
  try {
    const installed = await isClaudeCodeInstalled();
    
    if (installed) {
      // In the future, we could add version detection here
      return { installed: true, version: "unknown" };
    }
    
    return { installed: false };
  } catch (error) {
    logger.error("Error checking Claude Code installation:", error);
    return { installed: false };
  }
}

export function registerClaudeCodeHandlers() {
  ipcMain.handle(
    "claude-code:list-models",
    async (): Promise<LocalModelListResponse> => {
      return getClaudeCodeModels();
    }
  );

  ipcMain.handle(
    "claude-code:check-installation",
    async (): Promise<{ installed: boolean; version?: string }> => {
      return checkClaudeCodeInstallation();
    }
  );
}