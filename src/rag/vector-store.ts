/**
 * Vector Store
 * 
 * This module provides in-memory vector storage for document embeddings.
 * In production, you'd use a dedicated vector database like ChromaDB, Pinecone, or Weaviate.
 * This implementation demonstrates the core concepts with minimal dependencies.
 */

import { DocumentChunk, SearchResult } from './types.js';
import { EmbeddingService } from './embeddings.js';

/**
 * In-memory vector store for document chunks
 * Supports adding documents and performing similarity search
 */
export class VectorStore {
  private chunks: Map<string, DocumentChunk> = new Map();
  private embeddingService: EmbeddingService;

  /**
   * Creates a VectorStore instance
   * @param embeddingService - Service for generating embeddings
   */
  constructor(embeddingService: EmbeddingService) {
    this.embeddingService = embeddingService;
  }

  /**
   * Add a document chunk to the store
   * The chunk will be embedded and stored
   * 
   * @param chunk - Document chunk to add
   */
  async addChunk(chunk: DocumentChunk): Promise<void> {
    // Generate embedding if not already present
    if (!chunk.embedding) {
      chunk.embedding = await this.embeddingService.embed(chunk.content);
    }
    this.chunks.set(chunk.id, chunk);
  }

  /**
   * Add multiple chunks in batch
   * More efficient than adding one by one
   * 
   * @param chunks - Array of chunks to add
   */
  async addChunks(chunks: DocumentChunk[]): Promise<void> {
    // Find chunks that need embeddings
    const chunksNeedingEmbeddings = chunks.filter((c) => !c.embedding);
    
    if (chunksNeedingEmbeddings.length > 0) {
      const texts = chunksNeedingEmbeddings.map((c) => c.content);
      const embeddings = await this.embeddingService.embedBatch(texts);
      
      // Assign embeddings back to chunks
      chunksNeedingEmbeddings.forEach((chunk, i) => {
        chunk.embedding = embeddings[i];
      });
    }

    // Store all chunks
    for (const chunk of chunks) {
      this.chunks.set(chunk.id, chunk);
    }
  }

  /**
   * Search for similar chunks based on a query
   * Uses cosine similarity to find the most relevant chunks
   * 
   * @param query - Search query text
   * @param topK - Number of results to return (default: 5)
   * @param minScore - Minimum similarity threshold (default: 0)
   * @returns Array of search results sorted by relevance
   */
  async search(
    query: string,
    topK = 5,
    minScore = 0
  ): Promise<SearchResult[]> {
    if (this.chunks.size === 0) {
      return [];
    }

    // Generate query embedding
    const queryEmbedding = await this.embeddingService.embed(query);

    // Calculate similarity with all chunks
    const results: SearchResult[] = [];
    
    for (const chunk of this.chunks.values()) {
      if (!chunk.embedding) continue;

      const score = this.embeddingService.cosineSimilarity(
        queryEmbedding,
        chunk.embedding
      );

      if (score >= minScore) {
        results.push({ document: chunk, score });
      }
    }

    // Sort by score (descending) and return top K
    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  /**
   * Get a chunk by its ID
   * 
   * @param id - Chunk ID
   * @returns The chunk or undefined if not found
   */
  getChunk(id: string): DocumentChunk | undefined {
    return this.chunks.get(id);
  }

  /**
   * Get all chunks from a specific document
   * 
   * @param documentId - Document ID
   * @returns Array of chunks belonging to the document
   */
  getDocumentChunks(documentId: string): DocumentChunk[] {
    return Array.from(this.chunks.values())
      .filter((c) => c.documentId === documentId)
      .sort((a, b) => a.chunkIndex - b.chunkIndex);
  }

  /**
   * Remove all chunks from a document
   * 
   * @param documentId - Document ID to remove
   */
  removeDocument(documentId: string): void {
    for (const [id, chunk] of this.chunks.entries()) {
      if (chunk.documentId === documentId) {
        this.chunks.delete(id);
      }
    }
  }

  /**
   * Get the total number of chunks in the store
   */
  get size(): number {
    return this.chunks.size;
  }

  /**
   * Clear all chunks from the store
   */
  clear(): void {
    this.chunks.clear();
  }
}
