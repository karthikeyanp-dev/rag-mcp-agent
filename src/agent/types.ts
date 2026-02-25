/**
 * AI Agent Types
 * 
 * These types define the data structures used by the AI Agent.
 * An AI Agent is an autonomous system that can:
 * - Reason about tasks
 * - Use tools to interact with the environment
 * - Maintain state across interactions
 * - Make decisions based on context
 */

/**
 * Represents a tool that the agent can use
 */
export interface AgentTool {
  /** Tool name */
  name: string;
  /** Tool description */
  description: string;
  /** JSON Schema for tool parameters */
  parameters: Record<string, any>;
  /** Tool execution function */
  execute: (args: Record<string, any>) => Promise<any>;
}

/**
 * Represents a message in the conversation
 */
export interface Message {
  /** Message role */
  role: 'system' | 'user' | 'assistant' | 'tool';
  /** Message content */
  content: string;
  /** Tool call ID (for tool messages) */
  tool_call_id?: string;
  /** Tool calls (for assistant messages) */
  tool_calls?: ToolCall[];
}

/**
 * Represents a tool call from the LLM
 */
export interface ToolCall {
  /** Unique ID for this tool call */
  id: string;
  /** Tool name to call */
  function: {
    name: string;
    arguments: string;
  };
}

/**
 * Represents the agent's state
 */
export interface AgentState {
  /** Conversation history */
  messages: Message[];
  /** Number of iterations performed */
  iterationCount: number;
  /** Whether the agent has completed its task */
  isComplete: boolean;
  /** Final answer (if complete) */
  finalAnswer?: string;
}

/**
 * Configuration for the agent
 */
export interface AgentConfig {
  /** Maximum iterations before stopping */
  maxIterations: number;
  /** System prompt for the agent */
  systemPrompt?: string;
  /** Temperature for LLM responses */
  temperature: number;
  /** Model to use */
  model: string;
}

/**
 * Result from an agent run
 */
export interface AgentResult {
  /** Final answer from the agent */
  answer: string;
  /** Messages exchanged during the run */
  messages: Message[];
  /** Number of iterations used */
  iterations: number;
  /** Tools that were called */
  toolsUsed: string[];
}

/**
 * Thought-Action-Observation pattern
 * Used by the agent to reason step by step
 */
export interface ThoughtStep {
  /** Step number */
  step: number;
  /** Agent's thought process */
  thought: string;
  /** Action taken */
  action?: {
    tool: string;
    input: Record<string, any>;
  };
  /** Observation from the action */
  observation?: string;
}
