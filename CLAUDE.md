# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Dyad is a local, open-source AI app builder - an Electron desktop application that allows users to build React applications through AI conversations. It's similar to Lovable, v0, or Bolt, but runs locally on the user's machine.

## Development Commands

```bash
# Install dependencies
npm install

# Run development server
npm start

# Run with local engine
npm run dev:engine

# Run tests
npm test                    # Run all tests once
npm run test:watch         # Run tests in watch mode
npm run test:ui           # Run tests with UI interface

# Run individual tests
npx vitest run src/__tests__/path_utils.test.ts      # Specific file
npx vitest run -t "safeJoin"                        # Tests matching pattern
npx vitest src/__tests__/path_utils.test.ts         # Watch specific file

# Linting and formatting
npm run lint               # Run oxlint
npm run prettier          # Format code

# Build and package
npm run package           # Package the app
npm run make             # Build distributable
```

## Architecture Overview

### Core Technology Stack
- **Desktop Framework**: Electron 35 with React 19 frontend
- **Language**: TypeScript throughout
- **State Management**: Jotai atoms for global state
- **Routing**: TanStack Router
- **Database**: SQLite with Drizzle ORM
- **Styling**: Tailwind CSS + shadcn/ui components
- **Build Tool**: Vite
- **Testing**: Vitest + Playwright (E2E)

### Key Architectural Patterns

1. **IPC Communication**: The app uses extensive IPC (Inter-Process Communication) between the Electron main process and renderer. All IPC handlers are in `/src/ipc/` with typed channels.

2. **AI Provider Abstraction**: Multiple AI providers (OpenAI, Anthropic, Google, Ollama, LM Studio) are supported through a unified interface. Provider configurations are managed through the settings system.

3. **App Scaffold System**: New apps are created from the `/scaffold/` template which includes a pre-configured React + TypeScript + Tailwind + shadcn/ui setup. The `AI_RULES.md` in the scaffold directory guides AI code generation.

4. **Version Control Integration**: Apps have built-in git integration with version history stored in SQLite. Each app iteration is tracked with diffs and summaries.

5. **Preview System**: Apps are served locally through a development server with hot reload capabilities. The preview runs in an isolated webview.

### Directory Structure

```
/src/
  /app/           # App layout components
  /components/    # React components (chat UI, preview, settings, etc.)
  /hooks/         # Custom React hooks
  /ipc/           # Electron IPC handlers (main <-> renderer communication)
  /pages/         # Page components (home, chat, settings, hub)
  /prompts/       # AI system prompts for different features
  /atoms/         # Jotai state atoms
  /lib/           # Utility functions and shared logic
  /__tests__/     # Unit tests (Vitest)

/scaffold/        # Template for new apps
/e2e-tests/      # Playwright end-to-end tests
/drizzle/        # Database migrations
/workers/        # Background workers (TypeScript compiler)
```

### Key Components

- **Chat System**: Located in `/src/components/chat/`, handles AI conversations with streaming responses, code blocks, and problem detection.
- **Preview Component**: In `/src/components/preview/`, manages the app preview with dev server integration.
- **Settings Management**: Settings are persisted to SQLite and managed through Jotai atoms with IPC sync.
- **Problem Detection**: Automated detection of TypeScript errors, runtime errors, and other issues with AI-powered fixes.

### Database Schema

The app uses Drizzle ORM with these main tables:
- `apps`: Stores app metadata
- `app_versions`: Version history for each app
- `chats`: Chat sessions
- `messages`: Individual chat messages
- `settings`: User preferences and API keys

### Testing Strategy

- **Unit Tests**: Use Vitest, located in `/src/__tests__/`
- **E2E Tests**: Use Playwright, located in `/e2e-tests/`
- Tests follow the pattern of importing with `@/` alias
- Focus on testing utilities, IPC handlers, and core business logic

## Important Context

- The app generates React applications in the user's file system, typically in a workspace directory
- All generated apps follow the patterns defined in `/scaffold/AI_RULES.md`
- The app supports multiple AI models and allows users to bring their own API keys
- File operations are handled through Electron's IPC system for security
- The preview server runs on dynamic ports to avoid conflicts