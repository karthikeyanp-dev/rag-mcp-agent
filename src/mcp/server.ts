/**
 * MCP Server Implementation
 * 
 * This module implements an MCP (Model Context Protocol) server.
 * The server exposes tools and resources that AI agents can use.
 * 
 * MCP Server Responsibilities:
 * 1. Register tools with their schemas and handlers
 * 2. Register resources with their URIs and handlers
 * 3. Handle incoming requests and route to appropriate handlers
 * 4. Return standardized responses
 */

import {
  MCPTool,
  MCPResource,
  MCPRequest,
  MCPResponse,
  MCPServerCapabilities,
  ToolHandler,
  ResourceHandler,
} from './types.js';

/**
 * MCP Server class
 * Manages tools and resources, handles requests
 */
export class MCPServer {
  private name: string;
  private version: string;
  private tools: Map<string, { tool: MCPTool; handler: ToolHandler }> = new Map();
  private resources: Map<string, { resource: MCPResource; handler: ResourceHandler }> = new Map();

  /**
   * Creates an MCP Server instance
   * @param name - Server name
   * @param version - Server version
   */
  constructor(name: string, version = '1.0.0') {
    this.name = name;
    this.version = version;
  }

  /**
   * Register a tool with the server
   * 
   * @param tool - Tool definition (name, description, parameters)
   * @param handler - Function to handle tool invocations
   */
  registerTool(tool: MCPTool, handler: ToolHandler): void {
    this.tools.set(tool.name, { tool, handler });
    console.log(`[MCP Server] Registered tool: ${tool.name}`);
  }

  /**
   * Register a resource with the server
   * 
   * @param resource - Resource definition (uri, name, description)
   * @param handler - Function to handle resource requests
   */
  registerResource(resource: MCPResource, handler: ResourceHandler): void {
    this.resources.set(resource.uri, { resource, handler });
    console.log(`[MCP Server] Registered resource: ${resource.uri}`);
  }

  /**
   * Get server capabilities
   * Lists all available tools and resources
   * 
   * @returns Server capabilities object
   */
  getCapabilities(): MCPServerCapabilities {
    return {
      name: this.name,
      version: this.version,
      tools: Array.from(this.tools.values()).map((t) => t.tool),
      resources: Array.from(this.resources.values()).map((r) => r.resource),
    };
  }

  /**
   * Handle an MCP request
   * Routes the request to the appropriate tool handler
   * 
   * @param request - MCP request object
   * @returns MCP response object
   */
  async handleRequest(request: MCPRequest): Promise<MCPResponse> {
    const toolEntry = this.tools.get(request.tool);

    if (!toolEntry) {
      return {
        id: request.id,
        success: false,
        error: `Tool not found: ${request.tool}`,
      };
    }

    try {
      // Validate required parameters
      const { tool, handler } = toolEntry;
      const required = tool.parameters.required || [];
      
      for (const param of required) {
        if (!(param in request.arguments)) {
          return {
            id: request.id,
            success: false,
            error: `Missing required parameter: ${param}`,
          };
        }
      }

      // Execute the handler
      const result = await handler(request.arguments);

      return {
        id: request.id,
        success: true,
        result,
      };
    } catch (error) {
      return {
        id: request.id,
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Handle a resource request
   * 
   * @param uri - Resource URI
   * @returns Resource data or null if not found
   */
  async handleResourceRequest(uri: string): Promise<any> {
    const resourceEntry = this.resources.get(uri);

    if (!resourceEntry) {
      throw new Error(`Resource not found: ${uri}`);
    }

    return await resourceEntry.handler(uri);
  }

  /**
   * Get a tool definition by name
   * 
   * @param name - Tool name
   * @returns Tool definition or undefined
   */
  getTool(name: string): MCPTool | undefined {
    return this.tools.get(name)?.tool;
  }

  /**
   * Get all registered tools
   */
  getAllTools(): MCPTool[] {
    return Array.from(this.tools.values()).map((t) => t.tool);
  }

  /**
   * Get all registered resources
   */
  getAllResources(): MCPResource[] {
    return Array.from(this.resources.values()).map((r) => r.resource);
  }
}

/**
 * Create a standard MCP server with common tools
 * This factory function creates a pre-configured server
 */
export function createStandardMCPServer(): MCPServer {
  const server = new MCPServer('rag-mcp-server', '1.0.0');

  // Register calculator tool
  server.registerTool(
    {
      name: 'calculator',
      description: 'Perform mathematical calculations',
      parameters: {
        type: 'object',
        properties: {
          expression: {
            type: 'string',
            description: 'Mathematical expression to evaluate (e.g., "2 + 2", "10 * 5")',
          },
        },
        required: ['expression'],
      },
    },
    async (args) => {
      // Safe evaluation - only allow basic math operations
      const sanitized = args.expression.replace(/[^0-9+\-*/().\s]/g, '');
      // eslint-disable-next-line no-eval
      const result = eval(sanitized);
      return { result };
    }
  );

  // Register weather tool (mock)
  server.registerTool(
    {
      name: 'get_weather',
      description: 'Get current weather for a location',
      parameters: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'City name or location',
          },
          unit: {
            type: 'string',
            description: 'Temperature unit (celsius or fahrenheit)',
            enum: ['celsius', 'fahrenheit'],
            default: 'celsius',
          },
        },
        required: ['location'],
      },
    },
    async (args) => {
      // Mock weather data - in production, call a real weather API
      const mockWeather = {
        location: args.location,
        temperature: args.unit === 'fahrenheit' ? 72 : 22,
        condition: 'sunny',
        humidity: 45,
        unit: args.unit,
      };
      return mockWeather;
    }
  );

  // Register file reader tool
  server.registerTool(
    {
      name: 'read_file',
      description: 'Read contents of a file',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'File path to read',
          },
        },
        required: ['path'],
      },
    },
    async (args) => {
      const fs = await import('fs/promises');
      try {
        const content = await fs.readFile(args.path, 'utf-8');
        return { content, path: args.path };
      } catch (error) {
        throw new Error(`Failed to read file: ${error}`);
      }
    }
  );

  return server;
}
