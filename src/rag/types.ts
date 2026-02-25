/**
 * RAG (Retrieval-Augmented Generation) Types
 * 
 * These types define the data structures used throughout the RAG system.
 * RAG enhances LLM responses by retrieving relevant context from a knowledge base.
 */

/**
 * Represents a document in the knowledge base
 * Each document has content, optional metadata, and an ID
 */
export interface Document {
  /** Unique identifier for the document */
  id: string;
  /** The actual text content of the document */
  content: string;
  /** Optional metadata (e.g., source, author, date) */
  metadata: Record<string, any>;
}

/**
 * Represents a document with its vector embedding
 * Embeddings are numerical representations that capture semantic meaning
 */
export interface EmbeddedDocument extends Document {
  /** Vector embedding - array of numbers representing semantic meaning */
  embedding: number[];
}

/**
 * A chunk of a larger document
 * Documents are split into chunks for better retrieval granularity
 */
export interface DocumentChunk {
  id: string;
  /** The chunk text content */
  content: string;
  /** ID of the parent document */
  documentId: string;
  /** Position of this chunk in the original document */
  chunkIndex: number;
  /** Metadata inherited from parent document */
  metadata: Record<string, any>;
  /** Vector embedding of the chunk */
  embedding?: number[];
}

/**
 * Result from a similarity search
 * Contains the matched document and similarity score
 */
export interface SearchResult {
  /** The matched document/chunk */
  document: Document | DocumentChunk;
  /** Similarity score (0-1, higher is more similar) */
  score: number;
}

/**
 * Configuration for the RAG system
 */
export interface RAGConfig {
  /** Number of documents to retrieve per query */
  topK: number;
  /** Minimum similarity score threshold */
  minScore: number;
  /** Chunk size for document splitting */
  chunkSize: number;
  /** Overlap between chunks to maintain context */
  chunkOverlap: number;
}

/**
 * Query result containing retrieved context and generated response
 */
export interface RAGQueryResult {
  /** The LLM-generated response */
  answer: string;
  /** Documents used as context */
  sources: SearchResult[];
  /** The original query */
  query: string;
}
