/**
 * MCP (Model Context Protocol) Module
 * 
 * This module provides a complete MCP implementation including:
 * - Server for exposing tools and resources
 * - Client for consuming tools and resources
 * - Type definitions for protocol messages
 * 
 * MCP standardizes how AI models interact with external systems,
 * making it easier to build composable AI applications.
 */

export * from './types.js';
export { MCPServer, createStandardMCPServer } from './server.js';
export { MCPClient, createMCPClient } from './client.js';
