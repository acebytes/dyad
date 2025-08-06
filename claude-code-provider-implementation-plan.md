# Claude Code SDK Integration Plan for Dyad

## Overview
This document outlines a comprehensive plan to integrate Claude Code SDK as a new LLM provider in Dyad. The integration will allow users to leverage their local Claude Code installation without requiring API keys or authentication setup.

## Key Advantages
- **No API Key Required**: Authentication is handled automatically by the local Claude Code CLI
- **Local Execution**: Runs on the user's machine with full privacy
- **Tool Integration**: Claude Code has built-in tools for file operations, web search, etc.
- **Fluent API**: Clean, chainable interface for building queries

## Implementation Plan

### Phase 1: Core Provider Integration

#### 1.1 Add Claude Code to Provider Types
**File**: `src/ipc/ipc_types.ts`
- Add `CLAUDE_CODE` to provider constants
- Define Claude Code as a local provider type
- Add Claude Code model definitions (claude-3-5-sonnet-20241022, claude-3-5-haiku-20241022, etc.)

#### 1.2 Update Provider Configuration
**File**: `src/ipc/shared/language_model_helpers.ts`
- Add Claude Code to `LOCAL_PROVIDERS` array
- Define Claude Code models in `MODEL_OPTIONS`
- No environment variable needed (no API key required)

#### 1.3 Create Claude Code Model Client
**File**: `src/ipc/utils/claude_code_client.ts` (new file)
- Implement a wrapper that adapts Claude Code SDK to Dyad's expected interface
- Handle streaming responses using the SDK's `.stream()` method
- Map Claude Code's response format to Dyad's expected format

#### 1.4 Update Model Client Factory
**File**: `src/ipc/utils/get_model_client.ts`
- Add case for Claude Code provider
- Return the Claude Code client wrapper
- Handle the fact that no API key is needed

### Phase 2: SDK Integration

#### 2.1 Install Claude Code SDK
- Add `@instantlyeasy/claude-code-sdk-ts` to package.json dependencies
- Ensure the SDK is properly bundled with Electron

#### 2.2 Create Claude Code Adapter
**File**: `src/ipc/providers/claude_code_adapter.ts` (new file)
```typescript
import { claude } from '@instantlyeasy/claude-code-sdk-ts';
import { streamText } from '@ai-sdk/core';

export class ClaudeCodeAdapter {
  async *streamChat(messages, options) {
    // Convert Dyad's message format to Claude Code format
    const query = this.buildQueryFromMessages(messages);
    
    // Configure Claude Code query
    const claudeQuery = claude()
      .withModel(options.model)
      .allowTools('Read', 'Write', 'Edit') // Configure based on Dyad's needs
      .query(query);
    
    // Stream responses
    await claudeQuery.stream({
      onMessage: (message) => {
        // Convert and yield message chunks
      },
      onToolUse: (tool) => {
        // Handle tool usage if needed
      }
    });
  }
}
```

#### 2.3 Handle Conversation Context
Since Claude Code SDK requires manual context management for conversations:
- Store conversation history in Dyad's chat system
- Build context string from previous messages when making new queries
- Use session IDs for conversation continuity

### Phase 3: IPC Handler Updates

#### 3.1 Update Language Model Handlers
**File**: `src/ipc/handlers/language_model_handlers.ts`
- Add handler to check if Claude Code CLI is installed
- Add handler to get available Claude Code models
- No need for API key validation handlers

#### 3.2 Create Claude Code Detection Handler
**File**: `src/ipc/handlers/claude_code_handlers.ts` (new file)
- Implement `isClaudeCodeInstalled` handler that checks for CLI presence
- Implement `getClaudeCodeVersion` handler
- Handle cases where Claude Code is not installed

### Phase 4: UI Integration

#### 4.1 Update Provider Settings
**File**: `src/components/settings/ProviderSettings.tsx`
- Add Claude Code to the provider grid
- Show special UI indicating no API key needed
- Add installation check and help link if not installed

#### 4.2 Update Model Picker
**File**: `src/components/chat/ModelPicker.tsx`
- Include Claude Code models in the dropdown
- Group under "Local Providers" section
- Show Claude Code icon/branding

#### 4.3 Create Setup Component
**File**: `src/components/settings/ClaudeCodeSetup.tsx` (new file)
- Check installation status
- Provide installation instructions if not found
- Show connection status

### Phase 5: Feature Integration

#### 5.1 Tool Permission Management
Since Claude Code has built-in tools:
- Decide which tools to enable by default (Read, Write, Edit for code generation)
- Consider security implications of file system access
- Map Dyad's file operations to Claude Code's tool permissions

#### 5.2 Streaming Response Handling
- Implement proper streaming using Claude Code SDK's `.stream()` method
- Handle tool use messages appropriately
- Convert Claude Code's message format to Dyad's expected format

#### 5.3 Error Handling
- Handle cases where Claude Code CLI is not installed
- Handle CLI communication errors
- Provide helpful error messages to users

### Phase 6: Testing

#### 6.1 Unit Tests
**File**: `src/__tests__/claude_code_adapter.test.ts` (new file)
- Test message format conversion
- Test streaming response handling
- Test error scenarios

#### 6.2 Integration Tests
- Test full chat flow with Claude Code
- Test file operations through Claude Code
- Test conversation context handling

#### 6.3 E2E Tests
**File**: `e2e-tests/claude-code-provider.spec.ts` (new file)
- Test provider selection in UI
- Test chat functionality
- Test app generation with Claude Code

### Implementation Details

#### Message Format Conversion
Dyad uses the Vercel AI SDK message format, while Claude Code expects plain text queries with context:

```typescript
// Convert from Dyad format
const messages = [
  { role: 'user', content: 'Create a React component' },
  { role: 'assistant', content: 'I'll create a React component...' },
  { role: 'user', content: 'Add TypeScript types' }
];

// To Claude Code format
const query = messages
  .map(msg => `${msg.role}: ${msg.content}`)
  .join('\n\n');
```

#### Streaming Response Adapter
```typescript
async function* adaptClaudeCodeStream(claudeQuery) {
  const messages = [];
  
  await claudeQuery.stream({
    onMessage: (message) => {
      yield {
        type: 'text-delta',
        textDelta: message.content
      };
    },
    onToolUse: (tool) => {
      // Handle tool usage if needed for Dyad
    },
    onError: (error) => {
      yield {
        type: 'error',
        error: error.message
      };
    }
  });
}
```

#### Configuration Considerations
- Claude Code runs locally, so no rate limiting concerns
- No cost tracking needed (it's free to use locally)
- Consider adding settings for default tool permissions
- May want to expose Claude Code's session management

### Migration Path
1. Initial release as experimental feature
2. Gather user feedback on tool permissions and behavior
3. Refine integration based on real-world usage
4. Consider exposing more Claude Code features (MCP servers, custom tools)

### Security Considerations
- Claude Code has file system access through its tools
- Consider implementing permission prompts for sensitive operations
- Document security implications in user-facing documentation
- Consider sandboxing or permission restrictions

### Documentation Updates
- Update README.md to mention Claude Code support
- Create user guide for setting up Claude Code
- Document differences from cloud providers
- Add troubleshooting section for common issues

## Timeline Estimate
- Phase 1-2: 2-3 days (Core integration)
- Phase 3-4: 2-3 days (IPC and UI)
- Phase 5: 1-2 days (Features)
- Phase 6: 2-3 days (Testing)
- Total: 7-11 days for full implementation

## Success Criteria
- Users can select Claude Code as a provider without entering API keys
- Chat functionality works seamlessly with Claude Code
- File operations are properly handled through Claude Code's tools
- Error messages are clear when Claude Code is not installed
- Performance is comparable to other local providers