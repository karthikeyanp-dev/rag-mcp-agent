/**
 * AI Agent Implementation
 * 
 * This module implements a ReAct (Reasoning + Acting) agent.
 * The agent follows a thought-action-observation loop:
 * 
 * 1. THINK: The agent reasons about what to do next
 * 2. ACT: The agent uses a tool or provides an answer
 * 3. OBSERVE: The agent observes the result
 * 4. REPEAT until the task is complete
 * 
 * This approach allows the agent to break complex tasks into smaller steps
 * and use external tools to gather information or perform actions.
 */

import OpenAI from 'openai';
import {
  AgentTool,
  Message,
  ToolCall,
  AgentState,
  AgentConfig,
  AgentResult,
  ThoughtStep,
} from './types.js';

/**
 * ReAct Agent class
 * Implements the Reasoning + Acting pattern for autonomous task completion
 */
export class Agent {
  private openai: OpenAI;
  private tools: Map<string, AgentTool> = new Map();
  private config: AgentConfig;
  private state: AgentState;
  private thoughtHistory: ThoughtStep[] = [];

  /**
   * Creates an Agent instance
   * 
   * @param apiKey - OpenAI API key
   * @param config - Agent configuration
   */
  constructor(apiKey: string, config: Partial<AgentConfig> = {}) {
    this.openai = new OpenAI({ apiKey });
    this.config = {
      maxIterations: 10,
      temperature: 0.7,
      model: 'gpt-4o-mini',
      ...config,
    };
    this.state = {
      messages: [],
      iterationCount: 0,
      isComplete: false,
    };
  }

  /**
   * Register a tool that the agent can use
   * 
   * @param tool - Tool definition and handler
   */
  registerTool(tool: AgentTool): void {
    this.tools.set(tool.name, tool);
  }

  /**
   * Register multiple tools
   * 
   * @param tools - Array of tools
   */
  registerTools(tools: AgentTool[]): void {
    for (const tool of tools) {
      this.registerTool(tool);
    }
  }

  /**
   * Run the agent on a task
   * 
   * @param task - The task description or user query
   * @returns Agent result with answer and execution history
   */
  async run(task: string): Promise<AgentResult> {
    // Reset state
    this.state = {
      messages: [],
      iterationCount: 0,
      isComplete: false,
    };
    this.thoughtHistory = [];

    // Initialize with system prompt
    const systemPrompt = this.buildSystemPrompt();
    this.state.messages.push({
      role: 'system',
      content: systemPrompt,
    });

    // Add user task
    this.state.messages.push({
      role: 'user',
      content: task,
    });

    const toolsUsed: string[] = [];

    // Main agent loop
    while (
      !this.state.isComplete &&
      this.state.iterationCount < this.config.maxIterations
    ) {
      this.state.iterationCount++;

      // Get LLM response
      const response = await this.getLLMResponse();

      // Add assistant message
      const assistantMessage: Message = {
        role: 'assistant',
        content: response.content || '',
        tool_calls: response.toolCalls,
      };
      this.state.messages.push(assistantMessage);

      // Check if there are tool calls
      if (response.toolCalls && response.toolCalls.length > 0) {
        // Execute tool calls
        for (const toolCall of response.toolCalls) {
          const toolName = toolCall.function.name;
          toolsUsed.push(toolName);

          const result = await this.executeToolCall(toolCall);

          // Add tool result to messages
          this.state.messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(result),
          });
        }
      } else {
        // No tool calls - agent is done
        this.state.isComplete = true;
        this.state.finalAnswer = response.content || '';
      }
    }

    return {
      answer: this.state.finalAnswer || 'No answer generated',
      messages: this.state.messages,
      iterations: this.state.iterationCount,
      toolsUsed: [...new Set(toolsUsed)], // Remove duplicates
    };
  }

  /**
   * Build the system prompt for the agent
   * Includes tool descriptions and instructions
   */
  private buildSystemPrompt(): string {
    const basePrompt = this.config.systemPrompt ||
      `You are a helpful AI assistant that can use tools to complete tasks.
Follow this pattern:
1. Think about what you need to do
2. Use tools if needed to gather information or perform actions
3. Provide a final answer when you have enough information`;

    // Add tool descriptions
    const toolDescriptions = Array.from(this.tools.values())
      .map((tool) => {
        const params = JSON.stringify(tool.parameters, null, 2);
        return `- ${tool.name}: ${tool.description}\n  Parameters: ${params}`;
      })
      .join('\n\n');

    return `${basePrompt}

Available tools:
${toolDescriptions || 'No tools available'}

When you need to use a tool, respond with a tool call. Otherwise, provide your final answer.`;
  }

  /**
   * Get response from the LLM
   * Returns content and any tool calls
   */
  private async getLLMResponse(): Promise<{
    content: string | null;
    toolCalls?: ToolCall[];
  }> {
    const tools = this.getToolsForLLM();

    const response = await this.openai.chat.completions.create({
      model: this.config.model,
      messages: this.state.messages as any,
      tools: tools.length > 0 ? tools : undefined,
      temperature: this.config.temperature,
    });

    const choice = response.choices[0];
    return {
      content: choice.message.content,
      toolCalls: choice.message.tool_calls as ToolCall[] | undefined,
    };
  }

  /**
   * Execute a tool call
   * 
   * @param toolCall - Tool call from LLM
   * @returns Tool execution result
   */
  private async executeToolCall(toolCall: ToolCall): Promise<any> {
    const toolName = toolCall.function.name;
    const tool = this.tools.get(toolName);

    if (!tool) {
      return { error: `Tool not found: ${toolName}` };
    }

    try {
      // Parse arguments
      const args = JSON.parse(toolCall.function.arguments);
      
      // Execute tool
      const result = await tool.execute(args);
      
      return result;
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Format tools for OpenAI function calling
   */
  private getToolsForLLM(): any[] {
    return Array.from(this.tools.values()).map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }

  /**
   * Get the agent's thought history
   */
  getThoughtHistory(): ThoughtStep[] {
    return this.thoughtHistory;
  }

  /**
   * Get current agent state
   */
  getState(): AgentState {
    return { ...this.state };
  }
}
