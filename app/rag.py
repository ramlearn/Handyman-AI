import os
import glob
import chromadb
from google import genai
from dotenv import load_dotenv

load_dotenv()

# Using ChromaDB for local vector storage
db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "chroma_db"))
chroma_client = chromadb.PersistentClient(path=db_path)
collection_name = "handyman_knowledge"

def get_gemini_client():
    # Force use of AI Studio by removing Vertex vars if they leaked in
    os.environ.pop("GOOGLE_CLOUD_PROJECT", None)
    os.environ.pop("GOOGLE_CLOUD_LOCATION", None)
    os.environ.pop("GOOGLE_GENAI_USE_VERTEXAI", None)
    
    # Use API key from environment, or default auth
    api_key = os.environ.get("GEMINI_API_KEY")
    if api_key:
        return genai.Client(api_key=api_key)
    return genai.Client()

def get_embedding(text: str) -> list[float]:
    """Generate an embedding for the given text using Gemini."""
    client = get_gemini_client()
    response = client.models.embed_content(
        model='gemini-embedding-2',
        contents=text,
    )
    return response.embeddings[0].values

def load_and_chunk_documents(base_dir: str = "./documents", chunk_size: int = 500) -> list[dict]:
    """Reads all text files in the documents directory and splits them into chunks."""
    documents = []
    
    # Recursively find all text files in the documents directory
    for filepath in glob.glob(f"{base_dir}/**/*.txt", recursive=True):
        category = os.path.basename(os.path.dirname(filepath))
        source = os.path.basename(filepath)
        
        with open(filepath, 'r', encoding='utf-8') as f:
            text = f.read()
            
            # Simple naive chunking by character length
            # In a real production app, use Semantic Chunking or LangChain's RecursiveCharacterTextSplitter
            for i in range(0, len(text), chunk_size):
                chunk = text[i:i + chunk_size]
                if len(chunk) > 50: # Ignore very small trailing chunks
                    documents.append({
                        "id": f"{source}_chunk_{i}",
                        "text": chunk,
                        "metadata": {"source": source, "category": category}
                    })
    return documents

def build_knowledge_base():
    """Ingests documents, generates embeddings, and stores them in ChromaDB."""
    collection = chroma_client.get_or_create_collection(name=collection_name)
    docs = load_and_chunk_documents()
    
    if not docs:
        print("No documents found to ingest.")
        return

    ids = []
    embeddings = []
    metadatas = []
    texts = []

    print(f"Generating embeddings for {len(docs)} chunks...")
    for doc in docs:
        ids.append(doc["id"])
        texts.append(doc["text"])
        metadatas.append(doc["metadata"])
        embeddings.append(get_embedding(doc["text"]))
        
    # Add to ChromaDB
    collection.upsert(
        ids=ids,
        embeddings=embeddings,
        metadatas=metadatas,
        documents=texts
    )
    print("Knowledge base built successfully.")

def search_knowledge_base(query: str, n_results: int = 3) -> str:
    """Searches the knowledge base and formats the output for context injection."""
    collection = chroma_client.get_or_create_collection(name=collection_name)
    query_embedding = get_embedding(query)
    
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=n_results
    )
    
    if not results['documents'] or not results['documents'][0]:
        return "No relevant information found."
        
    context_pieces = []
    for doc, metadata in zip(results['documents'][0], results['metadatas'][0]):
        source = metadata.get('source', 'Unknown')
        context_pieces.append(f"[Source: {source}]\n{doc}")
        
    return "\n\n---\n\n".join(context_pieces)

if __name__ == "__main__":
    # If run directly, build the knowledge base
    build_knowledge_base()
