/**
 * AI Agent Module
 * 
 * This module provides a complete AI Agent implementation including:
 * - ReAct pattern for reasoning and acting
 * - Tool registration and execution
 * - State management
 * - Integration with RAG and MCP
 * 
 * The agent can autonomously complete tasks by:
 * 1. Reasoning about what needs to be done
 * 2. Using tools to gather information or perform actions
 * 3. Providing final answers based on gathered information
 */

export * from './types.js';
export { Agent } from './agent.js';
export {
  createRAGTool,
  createMCPTools,
  createCalculatorTool,
  createWebSearchTool,
  createFileReaderTool,
  createThinkTool,
  getStandardTools,
} from './tools.js';
