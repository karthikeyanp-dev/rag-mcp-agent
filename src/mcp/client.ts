/**
 * MCP Client Implementation
 * 
 * This module implements an MCP (Model Context Protocol) client.
 * The client connects to MCP servers and invokes tools/resources.
 * 
 * MCP Client Responsibilities:
 * 1. Connect to MCP servers
 * 2. Discover available tools and resources
 * 3. Invoke tools with proper parameter validation
 * 4. Handle responses and errors
 */

import {
  MCPTool,
  MCPResource,
  MCPRequest,
  MCPServerCapabilities,
} from './types.js';
import { MCPServer } from './server.js';

/**
 * MCP Client class
 * Connects to MCP servers and provides a clean interface for tool usage
 */
export class MCPClient {
  private server: MCPServer;
  private capabilities: MCPServerCapabilities | null = null;

  /**
   * Creates an MCP Client instance
   * @param server - MCP Server to connect to
   */
  constructor(server: MCPServer) {
    this.server = server;
  }

  /**
   * Initialize the client and fetch server capabilities
   * Must be called before using other methods
   */
  async initialize(): Promise<void> {
    this.capabilities = this.server.getCapabilities();
    console.log(`[MCP Client] Connected to ${this.capabilities.name} v${this.capabilities.version}`);
    console.log(`[MCP Client] Available tools: ${this.capabilities.tools.map(t => t.name).join(', ')}`);
  }

  /**
   * Get server capabilities
   * @returns Server capabilities or null if not initialized
   */
  getCapabilities(): MCPServerCapabilities | null {
    return this.capabilities;
  }

  /**
   * List all available tools
   * @returns Array of tool definitions
   */
  listTools(): MCPTool[] {
    if (!this.capabilities) {
      throw new Error('Client not initialized. Call initialize() first.');
    }
    return this.capabilities.tools;
  }

  /**
   * List all available resources
   * @returns Array of resource definitions
   */
  listResources(): MCPResource[] {
    if (!this.capabilities) {
      throw new Error('Client not initialized. Call initialize() first.');
    }
    return this.capabilities.resources;
  }

  /**
   * Call a tool by name
   * 
   * @param toolName - Name of the tool to call
   * @param args - Tool arguments
   * @returns Tool result
   * @throws Error if tool fails or doesn't exist
   */
  async callTool(toolName: string, args: Record<string, any> = {}): Promise<any> {
    if (!this.capabilities) {
      throw new Error('Client not initialized. Call initialize() first.');
    }

    // Find the tool
    const tool = this.capabilities.tools.find((t) => t.name === toolName);
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }

    // Create request
    const request: MCPRequest = {
      id: this.generateRequestId(),
      tool: toolName,
      arguments: args,
    };

    // Send request
    const response = await this.server.handleRequest(request);

    // Handle response
    if (!response.success) {
      throw new Error(response.error || 'Tool execution failed');
    }

    return response.result;
  }

  /**
   * Get a tool definition by name
   * 
   * @param toolName - Tool name
   * @returns Tool definition or undefined
   */
  getTool(toolName: string): MCPTool | undefined {
    if (!this.capabilities) {
      throw new Error('Client not initialized. Call initialize() first.');
    }
    return this.capabilities.tools.find((t) => t.name === toolName);
  }

  /**
   * Format tools for LLM function calling
   * Converts MCP tool definitions to OpenAI function format
   * 
   * @returns Array of functions in OpenAI format
   */
  getToolsForLLM(): any[] {
    if (!this.capabilities) {
      throw new Error('Client not initialized. Call initialize() first.');
    }

    return this.capabilities.tools.map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }

  /**
   * Generate a unique request ID
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * Create an MCP client connected to a standard server
 * Convenience function for quick setup
 */
export async function createMCPClient(server: MCPServer): Promise<MCPClient> {
  const client = new MCPClient(server);
  await client.initialize();
  return client;
}
