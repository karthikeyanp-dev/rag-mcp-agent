/**
 * MCP (Model Context Protocol) Types
 * 
 * MCP is a protocol that standardizes how AI models interact with external tools and resources.
 * It enables:
 * - Tool definitions with schemas
 * - Resource access (files, databases, APIs)
 * - Context sharing between models and systems
 * - Standardized request/response formats
 */

/**
 * MCP Tool Definition
 * Describes a tool that can be called by an AI model
 */
export interface MCPTool {
  /** Unique tool name */
  name: string;
  /** Human-readable description */
  description: string;
  /** JSON Schema for tool parameters */
  parameters: ToolParameterSchema;
}

/**
 * JSON Schema for tool parameters
 * Defines the structure and validation rules for tool inputs
 */
export interface ToolParameterSchema {
  /** Schema type (usually "object") */
  type: string;
  /** Parameter definitions */
  properties: Record<string, ParameterProperty>;
  /** Required parameter names */
  required?: string[];
  /** Additional properties allowed */
  additionalProperties?: boolean;
}

/**
 * Individual parameter property definition
 */
export interface ParameterProperty {
  /** Parameter type (string, number, boolean, array, object) */
  type: string;
  /** Human-readable description */
  description?: string;
  /** For arrays: item type schema */
  items?: ParameterProperty;
  /** For objects: nested properties */
  properties?: Record<string, ParameterProperty>;
  /** Enum values if applicable */
  enum?: any[];
  /** Default value */
  default?: any;
}

/**
 * MCP Resource Definition
 * Describes a resource that can be accessed by an AI model
 */
export interface MCPResource {
  /** Resource URI (e.g., file:///path, db://table) */
  uri: string;
  /** Resource name */
  name: string;
  /** Resource description */
  description: string;
  /** MIME type of the resource */
  mimeType?: string;
}

/**
 * MCP Request to invoke a tool
 */
export interface MCPRequest {
  /** Request ID for tracking */
  id: string;
  /** Tool name to invoke */
  tool: string;
  /** Tool arguments */
  arguments: Record<string, any>;
}

/**
 * MCP Response from a tool invocation
 */
export interface MCPResponse {
  /** Request ID that this responds to */
  id: string;
  /** Whether the call succeeded */
  success: boolean;
  /** Result data (if success) */
  result?: any;
  /** Error message (if failure) */
  error?: string;
}

/**
 * MCP Server Capabilities
 * Describes what the MCP server can do
 */
export interface MCPServerCapabilities {
  /** Available tools */
  tools: MCPTool[];
  /** Available resources */
  resources: MCPResource[];
  /** Server version */
  version: string;
  /** Server name */
  name: string;
}

/**
 * MCP Message for communication
 * Can be a request, response, or notification
 */
export interface MCPMessage {
  /** Message type */
  type: 'request' | 'response' | 'notification' | 'capabilities';
  /** Message payload */
  payload: MCPRequest | MCPResponse | MCPServerCapabilities | any;
}

/**
 * Tool handler function type
 */
export type ToolHandler = (args: Record<string, any>) => Promise<any>;

/**
 * Resource handler function type
 */
export type ResourceHandler = (uri: string) => Promise<any>;
