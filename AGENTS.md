# AGENTS.md

This file provides guidelines for agentic coding agents operating in this repository.

## Project Overview

`@kiruse/restful` is a TypeScript library providing type-safe RESTful API client abstraction with morphing support. It uses Bun as the runtime and build toolchain.

## Build, Lint, and Test Commands

### Build
```bash
npm run build
# or: bun run build
# or: tsc -p tsconfig.build.json
```
Builds TypeScript to JavaScript in the root directory (outputs `index.js`, `index.d.ts`, `index.js.map`).

### Test
```bash
npm test
# or: bun test ./test.ts
```
Runs the test suite using Bun's built-in test runner. Tests are in `test.ts`.

### Running a Single Test
```bash
bun test ./test.ts --grep "test name"
```
Use the `--grep` flag to filter tests by name.

### Type Checking
```bash
tsc --noEmit
# or: tsc -p tsconfig.json --noEmit
```

## Code Style Guidelines

### TypeScript Configuration
- Target: ES2020
- Module: ES2020
- Strict mode enabled
- `skipLibCheck: true`
- Module resolution: `bundler`

### Naming Conventions
- **Types/Interfaces/Classes**: PascalCase (e.g., `RestApiTemplate`, `RestError`)
- **Functions/Variables**: camelCase (e.g., `createDefaultRequester`, `baseUrl`)
- **Constants**: camelCase or SCREAMING_SNAKE_CASE for compile-time constants
- **Symbols**: PascalCase with descriptive names (e.g., `MetadataSymbol`, `BodyMorphSymbol`)

### Imports and Exports
- Use ES module syntax (`import { ... } from './module'`)
- Named exports preferred for public APIs
- Default export for the main `restful` function
- Group imports: external libraries first, then internal imports
- Use `* as` alias for namespace-style imports when appropriate

### Formatting
- **No semicolons** at end of statements
- **2 spaces** for indentation
- **Single quotes** for strings (consistent with existing code)
- Trailing commas in object/array literals
- Opening brace on same line for functions/control structures

### Types
- Prefer `type` over `interface` for unions, intersections, and type aliases
- Use `interface` for object shapes that may be extended
- Always define return types for exported functions
- Use `any` sparingly; prefer `unknown` when type is truly unknown

### Error Handling
- Use the `RestError` class for HTTP errors (non-2xx responses)
- `RestError` extends `Error` and provides `response` (Fetch Response) and `body` (raw string)
- Throw errors with descriptive messages

### Morphers (Transformations)
The library supports four morphers using Symbols:
- `BodyMorphSymbol`: Transform request body before sending
- `QueryMorphSymbol`: Transform query parameters
- `HeaderMorphSymbol`: Add/modify request headers
- `ResultMorphSymbol`: Transform response before returning

Assign morphers directly to API endpoint objects:
```typescript
api.endpoint[ResultMorphSymbol] = (endpoint, result) => result.data;
```

### Internal Symbols
- `MetadataSymbol`: Stores requester and endpoint metadata on proxy objects
- Symbols are exported at the top of `index.ts` for external use

### Testing
- Tests use `bun:test` framework
- Use `test()` and `expect()` from `bun:test`
- Use `afterAll()` for cleanup (e.g., closing mock server)
- Mock server uses Express on port 3034

### Module Structure
- Main source: `index.ts` (~276 lines)
- Test file: `test.ts` (~77 lines)
- Mock server: `mock.ts` (~50 lines)
- Public API exports in `index.ts`
- No subdirectories; flat structure

## Dependencies

- `@kiruse/marshal`: Case transformation utilities (devDependency for testing)
- `typescript`: ^5.3.3
- `bun`: Runtime and test runner
- `express`: Mock server for tests (devDependency)
- `case-anything`: Case conversion (devDependency)

## Key Files

| File | Purpose |
|------|---------|
| `index.ts` | Main library source and exports |
| `test.ts` | Test suite |
| `mock.ts` | Express mock server for tests |
| `tsconfig.json` | TypeScript configuration |
| `tsconfig.build.json` | Build-specific TypeScript config (only includes index.ts) |
| `package.json` | Project metadata and scripts |

## Common Tasks

### Adding a New Morphing Feature
1. Define a new Symbol in `index.ts` (e.g., `BodyMorphSymbol`)
2. Export it at the top level
3. Apply it in the `createEndpoint` function's request flow
4. Add tests in `test.ts` using the mock server

### Adding a New Public Type
1. Add type to `index.ts` near related types
2. Export it at the top level
3. Add documentation comment (JSDoc style)
4. Add usage example to `README.md` if significant

### Modifying the Default Requester
The `createDefaultRequester` function handles:
- URL construction from baseUrl + endpoint
- Query string encoding
- JSON marshalling/unmarshalling
- Content-Type: application/json
- RestError throwing on non-2xx responses
