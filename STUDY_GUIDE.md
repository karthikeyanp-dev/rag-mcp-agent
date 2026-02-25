# RAG-MCP-Agent Study Guide

## Table of Contents
1. [Project Overview](#project-overview)
2. [Concept 1: RAG (Retrieval-Augmented Generation)](#concept-1-rag-retrieval-augmented-generation)
3. [Concept 2: MCP (Model Context Protocol)](#concept-2-mcp-model-context-protocol)
4. [Concept 3: AI Agents](#concept-3-ai-agents)
5. [Integration: How They Work Together](#integration-how-they-work-together)
6. [Code Walkthrough](#code-walkthrough)
7. [Running the Project](#running-the-project)

---

## Project Overview

This project demonstrates three cutting-edge AI concepts:

| Concept | Purpose | What It Does |
|---------|---------|--------------|
| **RAG** | Knowledge Retrieval | Finds relevant information from a knowledge base |
| **MCP** | Tool Standardization | Standardizes how AI models use tools |
| **AI Agent** | Autonomous Execution | Reasons and acts to complete tasks |

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      AI Agent                               │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  ReAct Loop: Reason → Act → Observe → Repeat        │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────┬──────────────────────────────────────┘
                     │
         ┌───────────┴───────────┐
         │                       │
         ▼                       ▼
┌─────────────────┐    ┌─────────────────┐
│   RAG System    │    │   MCP Server    │
│  ┌───────────┐  │    │  ┌───────────┐  │
│  │  Chunker  │  │    │  │Calculator │  │
│  │ Embeddings│  │    │  │ Weather   │  │
│  │VectorStore│  │    │  │ File Read │  │
│  └───────────┘  │    │  └───────────┘  │
└─────────────────┘    └─────────────────┘
```

---

## Concept 1: RAG (Retrieval-Augmented Generation)

### What is RAG?

**RAG** = **R**etrieval + **A**ugmented + **G**eneration

RAG enhances LLM responses by:
1. **Retrieving** relevant context from a knowledge base
2. **Augmenting** the prompt with that context
3. **Generating** a response grounded in facts

### Why Use RAG?

| Problem | How RAG Solves It |
|---------|-------------------|
| LLMs hallucinate (make up facts) | Grounds responses in retrieved documents |
| LLMs have knowledge cutoffs | Can access up-to-date information |
| LLMs can't access private data | Can query private knowledge bases |
| LLM context windows are limited | Only sends relevant chunks |

### RAG Pipeline

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Documents  │───▶│   Chunker   │───▶│  Embeddings │
└─────────────┘    └─────────────┘    └──────┬──────┘
                                             │
                                             ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Answer    │◀───│     LLM     │◀───│ Vector Store│
└─────────────┘    └─────────────┘    └─────────────┘
       ▲                                    ▲
       │                                    │
       └────────────┐    ┌─────────────────┘
                    │    │
                 User Query
```

### Code Walkthrough: RAG Module

#### 1. Document Types (`src/rag/types.ts`)

```typescript
export interface Document {
  id: string;           // Unique identifier
  content: string;      // The actual text
  metadata: Record<string, any>;  // Extra info (source, author, etc.)
}
```

**Why this matters:** Documents need IDs for tracking, content for embedding, and metadata for filtering/context.

#### 2. Document Chunking (`src/rag/chunker.ts`)

```typescript
export class DocumentChunker {
  constructor(chunkSize = 1000, chunkOverlap = 200) {
    this.chunkSize = chunkSize;      // Max chars per chunk
    this.chunkOverlap = chunkOverlap; // Overlap for context
  }
}
```

**Why chunk documents?**
- LLMs have token limits (e.g., 4K-128K tokens)
- Smaller chunks = more precise retrieval
- Overlap preserves context between chunks

**Example:**
```
Original: "The quick brown fox jumps over the lazy dog. The dog was very lazy..."
Chunk 1:  "The quick brown fox jumps over the lazy dog. The dog was..."
Chunk 2:  "The dog was very lazy and slept all day..."
           ^^^^^^^^^^^^
           Overlap keeps context
```

#### 3. Embeddings (`src/rag/embeddings.ts`)

```typescript
export class EmbeddingService {
  async embed(text: string): Promise<number[]> {
    const response = await this.openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });
    return response.data[0].embedding;  // Returns [0.023, -0.045, ...]
  }
}
```

**What are embeddings?**
- Text converted to numbers (vectors)
- Captures semantic meaning
- Similar texts = similar vectors
- Enables mathematical comparison of meaning

**Cosine Similarity:**
```typescript
cosineSimilarity(a: number[], b: number[]): number {
  // Measures angle between two vectors
  // 1.0 = identical meaning
  // 0.0 = completely different
  // -1.0 = opposite meaning
}
```

#### 4. Vector Store (`src/rag/vector-store.ts`)

```typescript
export class VectorStore {
  private chunks: Map<string, DocumentChunk> = new Map();
  
  async search(query: string, topK = 5): Promise<SearchResult[]> {
    // 1. Embed the query
    const queryEmbedding = await this.embeddingService.embed(query);
    
    // 2. Compare with all stored chunks
    for (const chunk of this.chunks.values()) {
      const score = this.embeddingService.cosineSimilarity(
        queryEmbedding,
        chunk.embedding
      );
    }
    
    // 3. Return top K most similar
    return results.sort((a, b) => b.score - a.score).slice(0, topK);
  }
}
```

**How similarity search works:**
1. Convert query to embedding vector
2. Compare query vector with all document vectors
3. Return most similar documents

#### 5. Main RAG Class (`src/rag/index.ts`)

```typescript
export class RAG {
  async query(query: string): Promise<RAGQueryResult> {
    // Step 1: Retrieve relevant context
    const searchResults = await this.vectorStore.search(query, topK, minScore);
    
    // Step 2: Build context from search results
    const context = this.buildContext(searchResults);
    
    // Step 3: Generate response with context
    const answer = await this.generateResponse(query, context);
    
    return { answer, sources: searchResults, query };
  }
}
```

**The complete RAG flow:**
```
User: "What is TypeScript?"
  ↓
RAG: Search vector store for "TypeScript"
  ↓
Found: [Doc about TypeScript, Doc about JavaScript, ...]
  ↓
Prompt: "Context: [retrieved docs] Question: What is TypeScript?"
  ↓
LLM: Generates answer based on context
```

---

## Concept 2: MCP (Model Context Protocol)

### What is MCP?

**MCP** = **M**odel **C**ontext **P**rotocol

MCP standardizes how AI models interact with:
- **Tools** (functions the model can call)
- **Resources** (data the model can access)
- **Context** (information passed to/from models)

### Why Use MCP?

| Without MCP | With MCP |
|-------------|----------|
| Each tool has different interface | Standardized tool definitions |
| Hard to swap tools | Easy to compose and replace tools |
| No schema validation | JSON Schema validation built-in |
| Tight coupling | Loose coupling, modular design |

### MCP Architecture

```
┌─────────────────┐         ┌─────────────────┐
│   AI Model      │◄───────►│   MCP Client    │
│  (OpenAI, etc)  │         │  (discovers     │
└─────────────────┘         │   capabilities) │
                            └────────┬────────┘
                                     │
                            ┌────────▼────────┐
                            │   MCP Server    │
                            │  ┌───────────┐  │
                            │  │  Tools    │  │
                            │  │ Resources │  │
                            │  │  Prompts  │  │
                            │  └───────────┘  │
                            └─────────────────┘
```

### Code Walkthrough: MCP Module

#### 1. MCP Types (`src/mcp/types.ts`)

```typescript
export interface MCPTool {
  name: string;                    // Tool identifier
  description: string;             // What the tool does
  parameters: ToolParameterSchema; // JSON Schema for inputs
}

export interface ToolParameterSchema {
  type: 'object';
  properties: Record<string, ParameterProperty>;
  required?: string[];            // Required parameters
}
```

**Why JSON Schema?**
- LLMs can understand the schema
- Enables automatic parameter validation
- Self-documenting

#### 2. MCP Server (`src/mcp/server.ts`)

```typescript
export class MCPServer {
  private tools: Map<string, { tool: MCPTool; handler: ToolHandler }>;
  
  registerTool(tool: MCPTool, handler: ToolHandler): void {
    this.tools.set(tool.name, { tool, handler });
  }
  
  async handleRequest(request: MCPRequest): Promise<MCPResponse> {
    const toolEntry = this.tools.get(request.tool);
    const result = await toolEntry.handler(request.arguments);
    return { id: request.id, success: true, result };
  }
}
```

**Server responsibilities:**
1. Register tools with their handlers
2. Validate incoming requests
3. Route to appropriate handler
4. Return standardized responses

**Example Tool Registration:**
```typescript
server.registerTool(
  {
    name: 'calculator',
    description: 'Perform mathematical calculations',
    parameters: {
      type: 'object',
      properties: {
        expression: { type: 'string', description: 'Math expression' }
      },
      required: ['expression']
    }
  },
  async (args) => {
    const result = eval(args.expression);  // Safe in controlled env
    return { result };
  }
);
```

#### 3. MCP Client (`src/mcp/client.ts`)

```typescript
export class MCPClient {
  async initialize(): Promise<void> {
    this.capabilities = this.server.getCapabilities();
    // Discovers available tools on connection
  }
  
  async callTool(toolName: string, args: Record<string, any>): Promise<any> {
    const request: MCPRequest = {
      id: this.generateRequestId(),
      tool: toolName,
      arguments: args,
    };
    const response = await this.server.handleRequest(request);
    return response.result;
  }
  
  getToolsForLLM(): any[] {
    // Converts MCP tools to OpenAI function format
    return this.capabilities.tools.map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }
}
```

**Client responsibilities:**
1. Connect to server and discover capabilities
2. Provide clean interface for tool calls
3. Convert between MCP and LLM formats

### MCP Benefits

1. **Composability**: Mix and match tools from different sources
2. **Discoverability**: Models can discover tools dynamically
3. **Type Safety**: JSON Schema ensures valid inputs
4. **Interoperability**: Works across different LLM providers

---

## Concept 3: AI Agents

### What is an AI Agent?

An **AI Agent** is an autonomous system that:
- **Perceives** its environment (through tools)
- **Reasons** about what to do
- **Acts** to achieve goals
- **Learns** from observations

### The ReAct Pattern

**ReAct** = **Re**asoning + **Act**ing

```
┌────────────────────────────────────────────────────────┐
│  ReAct Loop                                            │
│                                                        │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐            │
│  │ THINK   │───▶│   ACT   │───▶│ OBSERVE │──┐         │
│  │"I need  │    │ Use     │    │ Result: │  │         │
│  │ to find │    │ tool    │    │ "123"   │  │         │
│  │ info"   │    │         │    │         │  │         │
│  └─────────┘    └─────────┘    └─────────┘  │         │
│       ▲─────────────────────────────────────┘         │
│       Repeat until task complete                      │
└────────────────────────────────────────────────────────┘
```

### Why Use Agents?

| Simple LLM Call | Agent |
|-----------------|-------|
| Single turn | Multi-step reasoning |
| No tool use | Can use tools |
| Static response | Dynamic, adaptive |
| Limited context | Maintains state |

### Code Walkthrough: Agent Module

#### 1. Agent Types (`src/agent/types.ts`)

```typescript
export interface AgentTool {
  name: string;
  description: string;
  parameters: Record<string, any>;  // JSON Schema
  execute: (args: Record<string, any>) => Promise<any>;
}

export interface Message {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: ToolCall[];      // Assistant requesting tool use
  tool_call_id?: string;        // Tool response ID
}
```

#### 2. The Agent Class (`src/agent/agent.ts`)

```typescript
export class Agent {
  async run(task: string): Promise<AgentResult> {
    // Initialize conversation
    this.state.messages.push({
      role: 'system',
      content: this.buildSystemPrompt(),
    });
    this.state.messages.push({
      role: 'user',
      content: task,
    });

    // Main agent loop
    while (!this.state.isComplete && 
           this.state.iterationCount < this.config.maxIterations) {
      
      // 1. Get LLM response
      const response = await this.getLLMResponse();
      
      // 2. Check if LLM wants to use tools
      if (response.toolCalls) {
        for (const toolCall of response.toolCalls) {
          // 3. Execute tool
          const result = await this.executeToolCall(toolCall);
          
          // 4. Add result to conversation
          this.state.messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(result),
          });
        }
      } else {
        // No tool calls = agent is done
        this.state.isComplete = true;
        this.state.finalAnswer = response.content;
      }
    }
  }
}
```

**The agent loop explained:**

1. **Initialize**: Set up system prompt and user task
2. **Think**: LLM decides what to do
3. **Act**: If tools needed, LLM outputs tool calls
4. **Observe**: Execute tools, return results
5. **Repeat**: Continue until answer is ready

#### 3. Agent Tools (`src/agent/tools.ts`)

```typescript
export function createRAGTool(rag: RAG): AgentTool {
  return {
    name: 'search_knowledge',
    description: 'Search the knowledge base for relevant information',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' }
      },
      required: ['query']
    },
    execute: async (args) => {
      const result = await rag.query(args.query);
      return { answer: result.answer, sources: result.sources };
    }
  };
}
```

**Tool design principles:**
- Clear, descriptive names
- Detailed descriptions (LLM uses these to decide when to call)
- Well-defined parameters with types
- Return structured data

### Agent Decision Making

The LLM decides when to use tools based on:

```
System Prompt:
"You are a helpful assistant that can use tools.
Available tools:
- search_knowledge: Search the knowledge base
- calculator: Perform calculations

When you need information, use search_knowledge.
When you need math, use calculator.
Otherwise, provide your answer directly."
```

---

## Integration: How They Work Together

### The Complete System

```
┌─────────────────────────────────────────────────────────────────┐
│                    RAG-MCP-Agent System                         │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │    RAG      │  │    MCP      │  │        Agent            │ │
│  │             │  │             │  │                         │ │
│  │  Documents  │  │  ┌───────┐  │  │  ┌───────────────────┐  │ │
│  │    ↓        │  │  │Tools  │◄─┼──┼──┤ Tool Registry     │  │ │
│  │  Chunker    │  │  │       │  │  │  └───────────────────┘  │ │
│  │    ↓        │  │  │Server │◄─┼──┼──┤ MCP Client          │  │ │
│  │ Embeddings  │  │  └───────┘  │  │  └───────────────────┘  │ │
│  │    ↓        │  │      ▲      │  │           │             │ │
│  │Vector Store │  │      │      │  │           ▼             │ │
│  │    ↓        │  │  ┌───────┐  │  │  ┌───────────────────┐  │ │
│  │  Retrieve   │──┼──►│Client │◄─┼──┼──┤ ReAct Loop        │  │ │
│  └─────────────┘  │  └───────┘  │  │  │  THINK → ACT      │  │ │
│                   │             │  │  │  → OBSERVE        │  │ │
│                   └─────────────┘  │  └───────────────────┘  │ │
│                                    └─────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### Integration Code (`src/integration/rag-mcp-agent.ts`)

```typescript
export class RAGMCPAgentSystem {
  constructor(config: IntegrationConfig) {
    // 1. Create RAG instance for knowledge retrieval
    this.rag = new RAG(config.openaiApiKey);
    
    // 2. Create MCP Server for tool standardization
    this.mcpServer = createStandardMCPServer();
    
    // 3. Create Agent for autonomous execution
    this.agent = new Agent(config.openaiApiKey);
  }

  async initialize(): Promise<void> {
    // Connect MCP client to server
    this.mcpClient = await createMCPClient(this.mcpServer);
    
    // Register RAG as an agent tool
    this.agent.registerTool(createRAGTool(this.rag));
    
    // Register MCP tools with agent
    const mcpTools = await createMCPTools(this.mcpClient);
    this.agent.registerTools(mcpTools);
  }
}
```

### Usage Example

```typescript
// 1. Create system
const system = await createRAGMCPAgentSystem({
  openaiApiKey: 'your-api-key'
});

// 2. Add knowledge
await system.addDocuments([
  { id: 'doc1', content: 'TypeScript was released in 2012...', metadata: {} }
]);

// 3. Run agent task
const result = await system.runAgent(
  'What year was TypeScript released? Calculate how many years ago that was.'
);

// Agent will:
// 1. Use search_knowledge tool to find the year
// 2. Use calculator tool to compute years ago
// 3. Provide final answer
```

---

## Code Walkthrough

### Project Structure

```
src/
├── rag/                    # RAG Implementation
│   ├── types.ts           # Document, Chunk, SearchResult types
│   ├── embeddings.ts      # OpenAI embedding service
│   ├── chunker.ts         # Document chunking logic
│   ├── vector-store.ts    # In-memory vector storage
│   └── index.ts           # Main RAG class
├── mcp/                    # MCP Implementation
│   ├── types.ts           # MCP protocol types
│   ├── server.ts          # MCP server
│   ├── client.ts          # MCP client
│   └── index.ts           # Exports
├── agent/                  # Agent Implementation
│   ├── types.ts           # Agent types
│   ├── agent.ts           # ReAct agent
│   ├── tools.ts           # Tool factories
│   └── index.ts           # Exports
├── integration/            # Integration Layer
│   ├── rag-mcp-agent.ts   # Unified system
│   └── index.ts           # Exports
├── examples/
│   └── demo.ts            # Working demo
└── index.ts               # Main exports
```

### Key Design Patterns

1. **Composition over Inheritance**
   - RAG, MCP, and Agent are separate modules
   - Integrated through composition, not inheritance
   - Each can be used independently

2. **Strategy Pattern**
   - Tools are interchangeable strategies
   - Easy to add new tools without changing agent

3. **Factory Pattern**
   - `createRAGTool()`, `createMCPTools()` create tools
   - Encapsulates creation logic

4. **Observer Pattern**
   - Agent observes tool results
   - Updates state based on observations

---

## Running the Project

### Prerequisites

1. **Node.js** 18+ installed
2. **OpenAI API Key** from https://platform.openai.com

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
copy .env.example .env
# Edit .env and add your OPENAI_API_KEY

# 3. Build the project
npm run build

# 4. Run the demo
npm run example
```

### Expected Output

```
========================================
RAG-MCP-Agent Demo
========================================

1. Initializing RAG-MCP-Agent System...

2. Adding documents to knowledge base...
   Added 4 documents (8 chunks)

3. MCP Server Capabilities:
   Server: rag-mcp-server v1.0.0
   Tools: calculator, get_weather, read_file

========================================
Demo 1: Direct RAG Query
========================================
Query: "What is TypeScript and when was it released?"

Answer: TypeScript is a strongly typed programming language 
that builds on JavaScript. It was first released in 2012.

Sources used: 2
  1. Score: 0.923 - programming
  2. Score: 0.756 - programming

========================================
Demo 2: Agent Using RAG Tool
========================================
...
```

---

## Learning Path

### Beginner
1. Understand the RAG flow: documents → chunks → embeddings → retrieval
2. Study how MCP standardizes tool definitions
3. Learn the ReAct pattern: think → act → observe

### Intermediate
1. Modify chunk size and see how it affects retrieval
2. Add a new MCP tool to the server
3. Create a custom agent tool

### Advanced
1. Replace in-memory vector store with ChromaDB or Pinecone
2. Add streaming responses
3. Implement multi-agent collaboration
4. Add memory/persistence across sessions

---

## Key Takeaways

| Concept | Key Insight |
|---------|-------------|
| **RAG** | Grounds LLM responses in facts by retrieving relevant context first |
| **MCP** | Standardizes tool interfaces, making AI systems composable |
| **Agent** | Enables autonomous task completion through reasoning + tools |
| **Integration** | Combined, they create powerful, factual, autonomous AI systems |

---

## Further Reading

- **RAG**: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks" (Lewis et al., 2020)
- **MCP**: https://modelcontextprotocol.io/
- **ReAct**: "ReAct: Synergizing Reasoning and Acting in Language Models" (Yao et al., 2022)
- **Vector Databases**: Pinecone, Weaviate, ChromaDB documentation

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `OPENAI_API_KEY not found` | Copy `.env.example` to `.env` and add your key |
| `Cannot find module` | Run `npm install` to install dependencies |
| `Build errors` | Run `npm run build` to check TypeScript |
| `Rate limit errors` | Use `gpt-4o-mini` model (cheaper, higher limits) |

---

Happy Learning! 🚀
