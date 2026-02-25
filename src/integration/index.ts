/**
 * Integration Module
 * 
 * This module provides integration between:
 * - RAG (Retrieval-Augmented Generation)
 * - MCP (Model Context Protocol)
 * - AI Agent
 * 
 * The integration enables building powerful AI applications that combine
 * knowledge retrieval, standardized tooling, and autonomous reasoning.
 */

export {
  RAGMCPAgentSystem,
  createRAGMCPAgentSystem,
  type IntegrationConfig,
} from './rag-mcp-agent.js';
