/**
 * RAG (Retrieval-Augmented Generation) Module
 * 
 * This module provides a complete RAG implementation including:
 * - Document chunking
 * - Vector embeddings
 * - Similarity search
 * - Context-augmented generation
 * 
 * RAG enhances LLM responses by retrieving relevant context from a knowledge base
 * before generating responses, reducing hallucinations and improving accuracy.
 */

import OpenAI from 'openai';
import { Document, RAGConfig, RAGQueryResult, SearchResult } from './types.js';
import { EmbeddingService } from './embeddings.js';
import { DocumentChunker } from './chunker.js';
import { VectorStore } from './vector-store.js';

export * from './types.js';
export { EmbeddingService } from './embeddings.js';
export { DocumentChunker } from './chunker.js';
export { VectorStore } from './vector-store.js';

/**
 * Main RAG class that orchestrates the retrieval and generation pipeline
 */
export class RAG {
  private embeddingService: EmbeddingService;
  private chunker: DocumentChunker;
  private vectorStore: VectorStore;
  private openai: OpenAI;
  private config: RAGConfig;

  /**
   * Creates a RAG instance
   * 
   * @param apiKey - OpenAI API key
   * @param config - RAG configuration options
   */
  constructor(
    apiKey: string,
    config: Partial<RAGConfig> = {}
  ) {
    this.config = {
      topK: 5,
      minScore: 0.7,
      chunkSize: 1000,
      chunkOverlap: 200,
      ...config,
    };

    this.embeddingService = new EmbeddingService(apiKey);
    this.chunker = new DocumentChunker(
      this.config.chunkSize,
      this.config.chunkOverlap
    );
    this.vectorStore = new VectorStore(this.embeddingService);
    this.openai = new OpenAI({ apiKey });
  }

  /**
   * Add a document to the knowledge base
   * The document will be chunked, embedded, and stored
   * 
   * @param document - Document to add
   */
  async addDocument(document: Document): Promise<void> {
    // Split document into chunks
    const chunks = this.chunker.chunk(
      document.id,
      document.content,
      document.metadata
    );

    // Add chunks to vector store
    await this.vectorStore.addChunks(chunks);
  }

  /**
   * Add multiple documents to the knowledge base
   * 
   * @param documents - Array of documents to add
   */
  async addDocuments(documents: Document[]): Promise<void> {
    for (const doc of documents) {
      await this.addDocument(doc);
    }
  }

  /**
   * Query the RAG system
   * 1. Retrieves relevant context from the vector store
   * 2. Constructs a prompt with the retrieved context
   * 3. Generates a response using the LLM
   * 
   * @param query - User query
   * @param systemPrompt - Optional system prompt override
   * @returns Query result with answer and sources
   */
  async query(
    query: string,
    systemPrompt?: string
  ): Promise<RAGQueryResult> {
    // Step 1: Retrieve relevant context
    const searchResults = await this.vectorStore.search(
      query,
      this.config.topK,
      this.config.minScore
    );

    // Step 2: Build context from search results
    const context = this.buildContext(searchResults);

    // Step 3: Generate response with context
    const answer = await this.generateResponse(
      query,
      context,
      systemPrompt
    );

    return {
      answer,
      sources: searchResults,
      query,
    };
  }

  /**
   * Build context string from search results
   * Formats retrieved documents for inclusion in the LLM prompt
   * 
   * @param results - Search results
   * @returns Formatted context string
   */
  private buildContext(results: SearchResult[]): string {
    if (results.length === 0) {
      return 'No relevant context found.';
    }

    return results
      .map((result, i) => {
        const doc = result.document;
        const meta = Object.entries(doc.metadata)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ');
        
        return `[Document ${i + 1}]${meta ? ` (${meta})` : ''}:\n${doc.content}`;
      })
      .join('\n\n---\n\n');
  }

  /**
   * Generate LLM response with retrieved context
   * 
   * @param query - User query
   * @param context - Retrieved context
   * @param customSystemPrompt - Optional custom system prompt
   * @returns Generated response
   */
  private async generateResponse(
    query: string,
    context: string,
    customSystemPrompt?: string
  ): Promise<string> {
    const defaultSystemPrompt = `You are a helpful assistant that answers questions based on the provided context.
Answer the question using ONLY the information from the context provided.
If the context doesn't contain enough information to answer the question, say "I don't have enough information to answer this question."
Be concise and accurate.`;

    const response = await this.openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: customSystemPrompt || defaultSystemPrompt,
        },
        {
          role: 'user',
          content: `Context:\n${context}\n\nQuestion: ${query}`,
        },
      ],
      temperature: 0.3, // Lower temperature for more factual responses
    });

    return response.choices[0].message.content || 'No response generated';
  }

  /**
   * Get statistics about the knowledge base
   */
  getStats(): { totalChunks: number } {
    return {
      totalChunks: this.vectorStore.size,
    };
  }
}
