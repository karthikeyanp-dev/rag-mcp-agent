/**
 * Agent Tools
 * 
 * This module provides pre-built tools that can be used by the agent.
 * Tools extend the agent's capabilities by allowing it to:
 * - Search for information (RAG)
 * - Perform calculations
 * - Access external APIs
 * - Read files
 * - And more...
 */

import { AgentTool } from './types.js';
import { RAG } from '../rag/index.js';
import { MCPClient } from '../mcp/index.js';

/**
 * Create a RAG search tool
 * Allows the agent to search the knowledge base
 * 
 * @param rag - RAG instance
 * @returns Agent tool for RAG search
 */
export function createRAGTool(rag: RAG): AgentTool {
  return {
    name: 'search_knowledge',
    description: 'Search the knowledge base for relevant information. Use this when you need to find specific facts or information from the stored documents.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The search query to find relevant information',
        },
      },
      required: ['query'],
    },
    execute: async (args) => {
      const result = await rag.query(args.query);
      return {
        answer: result.answer,
        sources: result.sources.map((s) => ({
          content: s.document.content.substring(0, 200) + '...',
          score: s.score,
          metadata: s.document.metadata,
        })),
      };
    },
  };
}

/**
 * Create an MCP tool wrapper
 * Wraps MCP tools for use by the agent
 * 
 * @param mcpClient - MCP client
 * @returns Array of agent tools from MCP
 */
export async function createMCPTools(mcpClient: MCPClient): Promise<AgentTool[]> {
  const tools = mcpClient.listTools();
  
  return tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    parameters: tool.parameters,
    execute: async (args) => {
      return await mcpClient.callTool(tool.name, args);
    },
  }));
}

/**
 * Create a calculator tool
 * Allows the agent to perform calculations
 */
export function createCalculatorTool(): AgentTool {
  return {
    name: 'calculator',
    description: 'Perform mathematical calculations. Use this for any math operations.',
    parameters: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description: 'Mathematical expression to evaluate (e.g., "2 + 2", "10 * 5", "Math.sqrt(16)")',
        },
      },
      required: ['expression'],
    },
    execute: async (args) => {
      try {
        // Safe evaluation - only allow basic math
        const sanitized = args.expression.replace(/[^0-9+\-*/().\sMathsqrtpow]/g, '');
        // eslint-disable-next-line no-eval
        const result = eval(sanitized);
        return { result };
      } catch (error) {
        return { error: 'Invalid expression' };
      }
    },
  };
}

/**
 * Create a web search tool (mock implementation)
 * In production, integrate with a real search API
 */
export function createWebSearchTool(): AgentTool {
  return {
    name: 'web_search',
    description: 'Search the web for current information. Use this for recent events or information not in the knowledge base.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query',
        },
      },
      required: ['query'],
    },
    execute: async (args) => {
      // Mock implementation - in production, use a real search API
      return {
        note: 'This is a mock search. In production, integrate with Google Search, Bing, or similar API.',
        query: args.query,
        results: [
          { title: 'Example Result 1', snippet: 'This is a mock search result.' },
        ],
      };
    },
  };
}

/**
 * Create a file reader tool
 * Allows the agent to read file contents
 */
export function createFileReaderTool(): AgentTool {
  return {
    name: 'read_file',
    description: 'Read the contents of a file. Use this when you need to access file contents.',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Absolute path to the file',
        },
      },
      required: ['path'],
    },
    execute: async (args) => {
      try {
        const fs = await import('fs/promises');
        const content = await fs.readFile(args.path, 'utf-8');
        return {
          path: args.path,
          content: content.substring(0, 5000), // Limit content size
          truncated: content.length > 5000,
        };
      } catch (error) {
        return {
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
  };
}

/**
 * Create a think tool
 * Allows the agent to explicitly reason through a problem
 * This can improve reasoning on complex tasks
 */
export function createThinkTool(): AgentTool {
  return {
    name: 'think',
    description: 'Use this tool to think through a problem step by step. Provide your reasoning about what you know, what you need to find out, and what approach to take.',
    parameters: {
      type: 'object',
      properties: {
        thought: {
          type: 'string',
          description: 'Your detailed thinking process',
        },
      },
      required: ['thought'],
    },
    execute: async (args) => {
      // This tool just returns the thought - the value is in the LLM generating it
      return {
        thought: args.thought,
        note: 'Thinking complete. Proceed with your plan.',
      };
    },
  };
}

/**
 * Get all standard tools
 * Returns a collection of commonly used tools
 */
export function getStandardTools(): AgentTool[] {
  return [
    createCalculatorTool(),
    createWebSearchTool(),
    createFileReaderTool(),
    createThinkTool(),
  ];
}
