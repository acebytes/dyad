import { useCallback, useEffect, useState } from "react";
import { IpcClient } from "@/ipc/ipc_client";
import type { LocalModel } from "@/ipc/ipc_types";

export function useClaudeCodeModels() {
  const [models, setModels] = useState<LocalModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean | null>(null);

  const ipcClient = IpcClient.getInstance();

  /**
   * Check if Claude Code is installed
   */
  const checkInstallation = useCallback(async () => {
    try {
      const result = await ipcClient.checkClaudeCodeInstallation();
      setIsInstalled(result.installed);
      return result.installed;
    } catch (error) {
      console.error("Error checking Claude Code installation:", error);
      setIsInstalled(false);
      return false;
    }
  }, [ipcClient]);

  /**
   * Load Claude Code models
   */
  const loadModels = useCallback(async () => {
    setLoading(true);
    try {
      // First check if Claude Code is installed
      const installed = await checkInstallation();
      
      if (!installed) {
        setError(new Error("Claude Code is not installed. Please install Claude Code from https://claude.ai/code"));
        setModels([]);
        return [];
      }

      const modelList = await ipcClient.listClaudeCodeModels();
      setModels(modelList);
      setError(null);
      return modelList;
    } catch (error) {
      console.error("Error loading Claude Code models:", error);
      setError(error instanceof Error ? error : new Error(String(error)));
      setModels([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, [ipcClient, checkInstallation]);

  // Check installation status on mount
  useEffect(() => {
    checkInstallation();
  }, [checkInstallation]);

  return {
    models,
    loading,
    error,
    isInstalled,
    loadModels,
    checkInstallation,
  };
}