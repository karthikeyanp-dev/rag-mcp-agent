/**
 * RAG-MCP-Agent Demo
 * 
 * This example demonstrates all three concepts working together:
 * 1. RAG: Documents are added to a knowledge base and retrieved
 * 2. MCP: Tools are exposed through the Model Context Protocol
 * 3. Agent: An AI agent uses RAG and MCP tools to answer questions
 * 
 * To run this demo:
 * 1. Copy .env.example to .env and add your OpenAI API key
 * 2. Run: npm install
 * 3. Run: npm run example
 */

import { createRAGMCPAgentSystem } from '../integration/index.js';
import { Document } from '../rag/index.js';

// Sample documents for the knowledge base
const sampleDocuments: Document[] = [
  {
    id: 'doc1',
    content: `
      TypeScript is a strongly typed programming language that builds on JavaScript.
      It was developed by Microsoft and first released in 2012.
      TypeScript adds optional static typing to JavaScript, enabling better tooling,
      error detection, and code documentation.
      Key features include: interfaces, generics, decorators, and enum support.
    `,
    metadata: { source: 'TypeScript Documentation', topic: 'programming' },
  },
  {
    id: 'doc2',
    content: `
      Retrieval-Augmented Generation (RAG) is a technique that enhances LLM responses
      by retrieving relevant information from a knowledge base before generating answers.
      RAG reduces hallucinations and improves accuracy by grounding responses in facts.
      The RAG pipeline typically includes: document ingestion, chunking, embedding,
      vector storage, retrieval, and context-augmented generation.
    `,
    metadata: { source: 'AI Research Paper', topic: 'AI/ML' },
  },
  {
    id: 'doc3',
    content: `
      The Model Context Protocol (MCP) is a standard for AI model tool integration.
      MCP enables models to discover and use tools in a standardized way.
      It defines schemas for tool parameters, request/response formats,
      and resource access patterns. MCP makes AI applications more composable.
    `,
    metadata: { source: 'MCP Specification', topic: 'AI/ML' },
  },
  {
    id: 'doc4',
    content: `
      AI Agents are autonomous systems that can reason, plan, and execute tasks.
      They use tools to interact with the environment and gather information.
      The ReAct pattern (Reasoning + Acting) is a common approach for agents.
      Agents maintain state, make decisions, and can handle multi-step tasks.
    `,
    metadata: { source: 'Agent Research', topic: 'AI/ML' },
  },
];

async function main() {
  // Check for API key
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error('Error: OPENAI_API_KEY environment variable is required');
    console.error('Please copy .env.example to .env and add your API key');
    process.exit(1);
  }

  console.log('========================================');
  console.log('RAG-MCP-Agent Demo');
  console.log('========================================\n');

  // Initialize the integrated system
  console.log('1. Initializing RAG-MCP-Agent System...');
  const system = await createRAGMCPAgentSystem({
    openaiApiKey: apiKey,
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    maxIterations: 5,
  });

  // Add documents to the knowledge base
  console.log('\n2. Adding documents to knowledge base...');
  await system.addDocuments(sampleDocuments);
  const stats = system.getRAGStats();
  console.log(`   Added ${sampleDocuments.length} documents (${stats.totalChunks} chunks)`);

  // Show MCP capabilities
  console.log('\n3. MCP Server Capabilities:');
  const capabilities = system.getMCPCapabilities();
  if (capabilities) {
    console.log(`   Server: ${capabilities.name} v${capabilities.version}`);
    console.log(`   Tools: ${capabilities.tools.map((t) => t.name).join(', ')}`);
  }

  // Demo 1: Direct RAG Query
  console.log('\n========================================');
  console.log('Demo 1: Direct RAG Query');
  console.log('========================================');
  const ragQuery = 'What is TypeScript and when was it released?';
  console.log(`Query: "${ragQuery}"`);
  const ragResult = await system.queryRAG(ragQuery);
  console.log(`\nAnswer: ${ragResult.answer}`);
  console.log(`\nSources used: ${ragResult.sources.length}`);
  ragResult.sources.forEach((s, i) => {
    console.log(`  ${i + 1}. Score: ${s.score.toFixed(3)} - ${s.document.metadata.topic}`);
  });

  // Demo 2: Agent with RAG Tool
  console.log('\n========================================');
  console.log('Demo 2: Agent Using RAG Tool');
  console.log('========================================');
  const agentTask1 = 'What are the key features of TypeScript? Search the knowledge base and summarize.';
  console.log(`Task: "${agentTask1}"`);
  const agentResult1 = await system.runAgent(agentTask1);
  console.log(`\nAgent Answer: ${agentResult1.answer}`);
  console.log(`Iterations: ${agentResult1.iterations}`);
  console.log(`Tools used: ${agentResult1.toolsUsed.join(', ') || 'none'}`);

  // Demo 3: Agent with Multiple Tools
  console.log('\n========================================');
  console.log('Demo 3: Agent with Multiple Tools');
  console.log('========================================');
  const agentTask2 = 'Calculate the sum of 123 and 456, then search for information about RAG in the knowledge base.';
  console.log(`Task: "${agentTask2}"`);
  const agentResult2 = await system.runAgent(agentTask2);
  console.log(`\nAgent Answer: ${agentResult2.answer}`);
  console.log(`Iterations: ${agentResult2.iterations}`);
  console.log(`Tools used: ${agentResult2.toolsUsed.join(', ') || 'none'}`);

  // Demo 4: Complex Reasoning Task
  console.log('\n========================================');
  console.log('Demo 4: Complex Reasoning Task');
  console.log('========================================');
  const agentTask3 = 'Compare and contrast RAG, MCP, and AI Agents based on the knowledge base. Which one is a protocol?';
  console.log(`Task: "${agentTask3}"`);
  const agentResult3 = await system.runAgent(agentTask3);
  console.log(`\nAgent Answer: ${agentResult3.answer}`);
  console.log(`Iterations: ${agentResult3.iterations}`);
  console.log(`Tools used: ${agentResult3.toolsUsed.join(', ') || 'none'}`);

  console.log('\n========================================');
  console.log('Demo Complete!');
  console.log('========================================');
}

// Run the demo
main().catch((error) => {
  console.error('Demo failed:', error);
  process.exit(1);
});
