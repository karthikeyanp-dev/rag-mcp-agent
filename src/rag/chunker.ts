/**
 * Document Chunker
 * 
 * This module splits large documents into smaller chunks.
 * Chunking is essential for RAG because:
 * 1. LLMs have context limits - we can't fit entire documents
 * 2. Smaller chunks improve retrieval precision
 * 3. Overlapping chunks preserve context across boundaries
 */

import { DocumentChunk } from './types.js';

/**
 * Splits text into chunks with configurable size and overlap
 * Uses a simple character-based approach with sentence awareness
 */
export class DocumentChunker {
  private chunkSize: number;
  private chunkOverlap: number;

  /**
   * Creates a DocumentChunker instance
   * @param chunkSize - Maximum characters per chunk (default: 1000)
   * @param chunkOverlap - Characters to overlap between chunks (default: 200)
   */
  constructor(chunkSize = 1000, chunkOverlap = 200) {
    this.chunkSize = chunkSize;
    this.chunkOverlap = chunkOverlap;
  }

  /**
   * Split a document into chunks
   * 
   * @param documentId - ID of the parent document
   * @param content - Document content to chunk
   * @param metadata - Metadata to attach to each chunk
   * @returns Array of document chunks
   */
  chunk(
    documentId: string,
    content: string,
    metadata: Record<string, any> = {}
  ): DocumentChunk[] {
    const chunks: DocumentChunk[] = [];
    const sentences = this.splitIntoSentences(content);
    
    let currentChunk = '';
    let currentSentences: string[] = [];
    let chunkIndex = 0;

    for (const sentence of sentences) {
      // Check if adding this sentence would exceed chunk size
      if (currentChunk.length + sentence.length > this.chunkSize && currentChunk.length > 0) {
        // Save current chunk
        chunks.push({
          id: `${documentId}_chunk_${chunkIndex}`,
          content: currentChunk.trim(),
          documentId,
          chunkIndex,
          metadata: { ...metadata, chunkIndex, totalChunks: 0 },
        });

        // Start new chunk with overlap
        const overlapText = this.getOverlapText(currentSentences);
        currentChunk = overlapText + sentence;
        currentSentences = [sentence];
        chunkIndex++;
      } else {
        // Add sentence to current chunk
        currentChunk += sentence;
        currentSentences.push(sentence);
      }
    }

    // Don't forget the last chunk
    if (currentChunk.trim().length > 0) {
      chunks.push({
        id: `${documentId}_chunk_${chunkIndex}`,
        content: currentChunk.trim(),
        documentId,
        chunkIndex,
        metadata: { ...metadata, chunkIndex, totalChunks: 0 },
      });
    }

    // Update totalChunks in metadata
    chunks.forEach((chunk) => {
      chunk.metadata.totalChunks = chunks.length;
    });

    return chunks;
  }

  /**
   * Split text into sentences
   * Simple implementation - splits on sentence-ending punctuation
   * 
   * @param text - Text to split
   * @returns Array of sentences
   */
  private splitIntoSentences(text: string): string[] {
    // Split on sentence boundaries while keeping the punctuation
    const sentences = text
      .replace(/([.!?]+)\s+/g, '$1\n')
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    // If no sentences found, return the whole text
    return sentences.length > 0 ? sentences : [text];
  }

  /**
   * Get overlap text from previous sentences
   * Takes sentences from the end until we reach the overlap size
   * 
   * @param sentences - Previous sentences
   * @returns Combined overlap text
   */
  private getOverlapText(sentences: string[]): string {
    let overlap = '';
    for (let i = sentences.length - 1; i >= 0; i--) {
      const candidate = sentences[i] + overlap;
      if (candidate.length > this.chunkOverlap) {
        break;
      }
      overlap = sentences[i] + overlap;
    }
    return overlap;
  }
}
