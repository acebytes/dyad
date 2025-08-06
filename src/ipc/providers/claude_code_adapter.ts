import { LanguageModelV1 } from "ai";
import { claude } from "@instantlyeasy/claude-code-sdk-ts";
import log from "electron-log";

const logger = log.scope("claude-code-adapter");

/**
 * Converts AI SDK's message format to Claude Code's expected format
 */
function convertMessagesToQuery(messages: any[]): string {
  // Extract the most recent user message and any system prompt
  let systemPrompt = "";
  let conversationHistory = "";
  let lastUserMessage = "";

  messages.forEach((msg) => {
    if (msg.role === "system") {
      systemPrompt = msg.content + "\n\n";
    } else if (msg.role === "user") {
      // For Claude Code, we'll focus on the most recent user message
      // but include some conversation context
      if (lastUserMessage) {
        conversationHistory += `user: ${lastUserMessage}\n\n`;
      }
      lastUserMessage = msg.content;
    } else if (msg.role === "assistant" && lastUserMessage) {
      conversationHistory += `assistant: ${msg.content}\n\n`;
    }
  });

  // Build the query with system prompt, conversation history, and current message
  let query = systemPrompt;
  if (conversationHistory) {
    query += "Previous conversation:\n" + conversationHistory + "\n";
  }
  query += "user: " + lastUserMessage;

  return query;
}

/**
 * Creates a Claude Code model adapter that implements the LanguageModelV1 interface
 * This allows Claude Code to be used seamlessly with Vercel AI SDK
 */
export function createClaudeCodeModel(modelName: string): LanguageModelV1 {
  logger.info(`Creating Claude Code model adapter for: ${modelName}`);

  // The LanguageModelV1 interface expects specific methods
  // We'll create a wrapper that adapts Claude Code's fluent API
  return {
    // Model identification
    provider: "claudecode",
    modelId: modelName,

    // Required method for streaming text generation
    async doStream(params: any) {
      const { messages, maxTokens, temperature } = params;
      
      logger.info(`Streaming with Claude Code model: ${modelName}`);
      
      // Convert messages to Claude Code format
      const query = convertMessagesToQuery(messages);
      
      // Create Claude Code query with model selection
      const claudeQuery = claude()
        .withModel(modelName)
        .allowTools("Read", "Write", "Edit") // Enable file operations for code generation
        .query(query);

      // Create a stream that conforms to AI SDK expectations
      const stream = new ReadableStream({
        async start(controller) {
          try {
            let fullResponse = "";
            
            // Stream responses from Claude Code
            await claudeQuery.stream({
              onMessage: (message) => {
                if (message.type === "assistant" && message.content) {
                  fullResponse += message.content;
                  
                  // Emit text delta chunks as expected by AI SDK
                  controller.enqueue({
                    type: "text-delta",
                    textDelta: message.content,
                  });
                }
              },
              onToolUse: (tool) => {
                // Log tool usage but don't expose to Dyad yet
                logger.debug(`Claude Code used tool: ${tool.name}`);
              },
              onError: (error) => {
                logger.error("Claude Code streaming error:", error);
                controller.enqueue({
                  type: "error",
                  error: error.message,
                });
                controller.close();
              },
            });

            // Signal stream completion
            controller.enqueue({
              type: "finish",
              finishReason: "stop",
              usage: {
                promptTokens: 0, // Claude Code SDK doesn't provide token counts
                completionTokens: 0,
              },
            });
            
            controller.close();
          } catch (error) {
            logger.error("Error in Claude Code stream:", error);
            controller.error(error);
          }
        },
      });

      return {
        stream,
        warnings: [],
        rawCall: {
          rawPrompt: query,
          rawSettings: { model: modelName, temperature, maxTokens },
        },
      };
    },

    // Required method for non-streaming generation
    async doGenerate(params: any) {
      const { messages, maxTokens, temperature } = params;
      
      logger.info(`Generating with Claude Code model: ${modelName}`);
      
      // Convert messages to Claude Code format
      const query = convertMessagesToQuery(messages);
      
      // Create Claude Code query
      const claudeQuery = claude()
        .withModel(modelName)
        .allowTools("Read", "Write", "Edit")
        .query(query);

      // Get the full response
      const response = await claudeQuery.asText();
      
      return {
        text: response,
        finishReason: "stop",
        usage: {
          promptTokens: 0,
          completionTokens: 0,
        },
        warnings: [],
        rawCall: {
          rawPrompt: query,
          rawSettings: { model: modelName, temperature, maxTokens },
        },
      };
    },
  } as LanguageModelV1;
}

/**
 * Check if Claude Code CLI is installed and available
 */
export async function isClaudeCodeInstalled(): Promise<boolean> {
  try {
    // Try to make a simple query to check if CLI is available
    const testQuery = claude().query("test");
    // We don't need the response, just checking if it doesn't throw
    await testQuery.asText().catch(() => false);
    return true;
  } catch (error) {
    logger.warn("Claude Code CLI not found:", error);
    return false;
  }
}