/**
 * RAG-MCP-Agent Integration
 * 
 * This module integrates all three concepts:
 * - RAG (Retrieval-Augmented Generation): Knowledge retrieval
 * - MCP (Model Context Protocol): Tool standardization
 * - AI Agent: Autonomous task completion
 * 
 * The integration creates a powerful system where the agent can:
 * 1. Retrieve context from the knowledge base (RAG)
 * 2. Use standardized tools (MCP)
 * 3. Reason and act autonomously (Agent)
 */

import { RAG, Document } from '../rag/index.js';
import { MCPServer, MCPClient, createStandardMCPServer, createMCPClient } from '../mcp/index.js';
import { Agent, AgentTool, createRAGTool, createMCPTools, getStandardTools } from '../agent/index.js';

/**
 * Configuration for the integrated system
 */
export interface IntegrationConfig {
  /** OpenAI API key */
  openaiApiKey: string;
  /** Model to use */
  model?: string;
  /** Maximum agent iterations */
  maxIterations?: number;
  /** RAG chunk size */
  chunkSize?: number;
  /** RAG top-k results */
  topK?: number;
}

/**
 * RAG-MCP-Agent System
 * A unified system combining RAG, MCP, and Agent capabilities
 */
export class RAGMCPAgentSystem {
  private config: IntegrationConfig;
  private rag: RAG;
  private mcpServer: MCPServer;
  private mcpClient!: MCPClient;
  private agent: Agent;
  private isInitialized: boolean = false;

  /**
   * Creates a RAG-MCP-Agent System
   * @param config - System configuration
   */
  constructor(config: IntegrationConfig) {
    this.config = {
      model: 'gpt-4o-mini',
      maxIterations: 10,
      chunkSize: 1000,
      topK: 5,
      ...config,
    };

    // Initialize RAG
    this.rag = new RAG(this.config.openaiApiKey, {
      chunkSize: this.config.chunkSize,
      topK: this.config.topK,
    });

    // Initialize MCP Server
    this.mcpServer = createStandardMCPServer();

    // Initialize Agent
    this.agent = new Agent(this.config.openaiApiKey, {
      model: this.config.model,
      maxIterations: this.config.maxIterations,
    });
  }

  /**
   * Initialize the system
   * Sets up MCP client and registers all tools with the agent
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    // Initialize MCP Client
    this.mcpClient = await createMCPClient(this.mcpServer);

    // Register RAG tool
    this.agent.registerTool(createRAGTool(this.rag));

    // Register MCP tools
    const mcpTools = await createMCPTools(this.mcpClient);
    this.agent.registerTools(mcpTools);

    // Register standard tools
    this.agent.registerTools(getStandardTools());

    this.isInitialized = true;
    console.log('[RAG-MCP-Agent] System initialized successfully');
    console.log(`[RAG-MCP-Agent] Registered ${this.mcpClient.listTools().length + 1} tools`);
  }

  /**
   * Add documents to the knowledge base
   * @param documents - Documents to add
   */
  async addDocuments(documents: Document[]): Promise<void> {
    await this.rag.addDocuments(documents);
  }

  /**
   * Add a single document to the knowledge base
   * @param document - Document to add
   */
  async addDocument(document: Document): Promise<void> {
    await this.rag.addDocument(document);
  }

  /**
   * Query the RAG system directly
   * @param query - Query string
   * @returns RAG query result
   */
  async queryRAG(query: string) {
    return await this.rag.query(query);
  }

  /**
   * Run the agent on a task
   * The agent will use RAG and MCP tools as needed
   * @param task - Task description
   * @returns Agent result
   */
  async runAgent(task: string) {
    if (!this.isInitialized) {
      await this.initialize();
    }
    return await this.agent.run(task);
  }

  /**
   * Get RAG statistics
   */
  getRAGStats() {
    return this.rag.getStats();
  }

  /**
   * Get MCP capabilities
   */
  getMCPCapabilities() {
    if (!this.isInitialized) return null;
    return this.mcpClient.getCapabilities();
  }

  /**
   * Register a custom tool with the agent
   * @param tool - Custom tool definition
   */
  registerCustomTool(tool: AgentTool): void {
    this.agent.registerTool(tool);
  }

  /**
   * Get the underlying RAG instance
   */
  getRAG(): RAG {
    return this.rag;
  }

  /**
   * Get the underlying Agent instance
   */
  getAgent(): Agent {
    return this.agent;
  }

  /**
   * Get the MCP Server instance
   */
  getMCPServer(): MCPServer {
    return this.mcpServer;
  }
}

/**
 * Factory function to create and initialize the system
 * @param config - System configuration
 * @returns Initialized RAGMCPAgentSystem
 */
export async function createRAGMCPAgentSystem(
  config: IntegrationConfig
): Promise<RAGMCPAgentSystem> {
  const system = new RAGMCPAgentSystem(config);
  await system.initialize();
  return system;
}
