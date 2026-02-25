/**
 * Embedding Service
 * 
 * This module handles the creation of vector embeddings using OpenAI's embedding API.
 * Embeddings convert text into numerical vectors that capture semantic meaning,
 * enabling similarity search and semantic retrieval.
 */

import OpenAI from 'openai';

/**
 * Service for generating text embeddings
 * Uses OpenAI's text-embedding-3-small model by default for efficiency
 */
export class EmbeddingService {
  private openai: OpenAI;
  private model: string;

  /**
   * Creates an instance of EmbeddingService
   * @param apiKey - OpenAI API key
   * @param model - Embedding model to use (default: text-embedding-3-small)
   */
  constructor(apiKey: string, model = 'text-embedding-3-small') {
    this.openai = new OpenAI({ apiKey });
    this.model = model;
  }

  /**
   * Generate embedding for a single text
   * 
   * @param text - The text to embed
   * @returns Array of numbers representing the embedding vector
   */
  async embed(text: string): Promise<number[]> {
    const response = await this.openai.embeddings.create({
      model: this.model,
      input: text,
    });
    return response.data[0].embedding;
  }

  /**
   * Generate embeddings for multiple texts in a single API call
   * More efficient than calling embed() multiple times
   * 
   * @param texts - Array of texts to embed
   * @returns Array of embedding vectors
   */
  async embedBatch(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const response = await this.openai.embeddings.create({
      model: this.model,
      input: texts,
    });

    // Sort by index to maintain order
    return response.data
      .sort((a, b) => a.index - b.index)
      .map((d) => d.embedding);
  }

  /**
   * Calculate cosine similarity between two vectors
   * Cosine similarity measures the angle between two vectors
   * Range: -1 (opposite) to 1 (identical), 0 = orthogonal
   * 
   * @param a - First vector
   * @param b - Second vector
   * @returns Similarity score between -1 and 1
   */
  cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Vectors must have the same dimension');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    // Handle zero vectors
    if (normA === 0 || normB === 0) return 0;

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}
