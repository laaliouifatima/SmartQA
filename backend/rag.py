import os
import logging

from pathlib import Path
from time import perf_counter

from dotenv import load_dotenv

from langchain_core.documents import Document
from langchain_core.vectorstores import InMemoryVectorStore
from langchain_google_genai import GoogleGenerativeAIEmbeddings

from llm import generate_rag_answer


# ============================================================
# 1. CONFIGURATION DE L'ENVIRONNEMENT
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

DOCUMENTS_DIR = BASE_DIR / "documents"

load_dotenv(BASE_DIR / ".env")

EMBEDDING_MODEL = "gemini-embedding-2"

TOP_K = 2


# ============================================================
# 2. CONFIGURATION DES LOGS
# ============================================================

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)

logger = logging.getLogger("SmartQA-RAG")


# ============================================================
# 3. CHARGEMENT DES DOCUMENTS
# ============================================================

def load_documents() -> list[Document]:

    start_time = perf_counter()

    documents = []

    logger.info("Loading banking documents...")

    if not DOCUMENTS_DIR.is_dir():

        raise FileNotFoundError(
            "Documents directory not found"
        )

    for file_path in sorted(DOCUMENTS_DIR.glob("*.txt")):

        content = file_path.read_text(
            encoding="utf-8"
        ).strip()

        if not content:

            logger.warning(
                "Empty document ignored: %s",
                file_path.name
            )

            continue

        document = Document(
            page_content=content,
            metadata={
                "source": file_path.name
            }
        )

        documents.append(document)

        logger.info(
            "Document loaded: %s",
            file_path.name
        )

    if not documents:

        raise ValueError("No documents loaded")

    loading_time = round(
        perf_counter() - start_time,
        3
    )

    logger.info(
        "Total documents loaded: %s",
        len(documents)
    )

    logger.info(
        "Document loading time: %ss",
        loading_time
    )

    return documents


# ============================================================
# 4. CREATION DES EMBEDDINGS ET DE LA BASE VECTORIELLE
# ============================================================

def create_vector_store(
    documents: list[Document]
) -> InMemoryVectorStore:

    start_time = perf_counter()

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:

        raise ValueError("Gemini API key not found")

    if not documents:

        raise ValueError("No documents to index")

    try:

        logger.info("Initializing embedding model...")

        embeddings = GoogleGenerativeAIEmbeddings(
            model=EMBEDDING_MODEL,
            google_api_key=api_key
        )

        logger.info("Creating vector store...")

        vector_store = InMemoryVectorStore(
            embedding=embeddings
        )

        logger.info("Generating document embeddings...")

        vector_store.add_documents(documents)

        indexing_time = round(
            perf_counter() - start_time,
            3
        )

        logger.info(
            "Vector store created successfully"
        )

        logger.info(
            "Indexing time: %ss",
            indexing_time
        )

        return vector_store

    except Exception as error:

        logger.error(
            "Vector store creation failed after %.3fs: %s",
            perf_counter() - start_time,
            type(error).__name__
        )

        raise


# ============================================================
# 5. RECHERCHE SEMANTIQUE
# ============================================================

def retrieve_documents(
    question: str,
    vector_store: InMemoryVectorStore,
    k: int = TOP_K
):

    if not question.strip():

        raise ValueError("Question cannot be empty")

    logger.info("Starting semantic search...")

    results = vector_store.similarity_search_with_score(
        query=question,
        k=k
    )

    if not results:

        raise ValueError("No relevant documents retrieved")

    logger.info(
        "Total retrieved documents: %s",
        len(results)
    )

    for doc, score in results:

        logger.info(
            "Source: %s | Similarity: %.4f",
            doc.metadata["source"],
            float(score)
        )

    return results


# ============================================================
# 6. CONSTRUCTION DU CONTEXTE DOCUMENTAIRE
# ============================================================

def build_context(results) -> str:

    context = "\n\n".join(
        f"Source: {doc.metadata['source']}\n"
        f"{doc.page_content}"
        for doc, score in results
    )

    return context


# ============================================================
# 7. EXTRACTION DES SOURCES
# ============================================================

def extract_sources(results) -> list[dict]:

    sources = [
        {
            "source": doc.metadata["source"],
            "score": round(float(score), 4)
        }
        for doc, score in results
    ]

    return sources


# ============================================================
# 8. PIPELINE RAG ET MONITORING DES PERFORMANCES
# ============================================================

def ask_rag(
    question: str,
    vector_store: InMemoryVectorStore
) -> dict:

    logger.info("=" * 60)
    logger.info("STARTING RAG PIPELINE")
    logger.info("=" * 60)

    total_start = perf_counter()

    current_step = "INITIALIZATION"

    try:

        # ----------------------------------------------------
        # ETAPE 1 : DOCUMENT RETRIEVAL
        # ----------------------------------------------------

        current_step = "DOCUMENT_RETRIEVAL"

        logger.info("Starting document retrieval...")

        retrieval_start = perf_counter()

        results = retrieve_documents(
            question=question,
            vector_store=vector_store,
            k=TOP_K
        )

        retrieval_time = round(
            perf_counter() - retrieval_start,
            3
        )

        logger.info(
            "Retrieval time: %ss",
            retrieval_time
        )


        # ----------------------------------------------------
        # ETAPE 2 : CONTEXT CONSTRUCTION
        # ----------------------------------------------------

        current_step = "CONTEXT_CONSTRUCTION"

        logger.info("Building document context...")

        context_start = perf_counter()

        context = build_context(results)

        sources = extract_sources(results)

        context_time = round(
            perf_counter() - context_start,
            3
        )

        logger.info(
            "Context construction time: %ss",
            context_time
        )


        # ----------------------------------------------------
        # ETAPE 3 : LLM GENERATION
        # ----------------------------------------------------

        current_step = "LLM_GENERATION"

        logger.info("Starting Gemini generation...")

        generation_start = perf_counter()

        answer = generate_rag_answer(
            question=question,
            context=context
        )

        generation_time = round(
            perf_counter() - generation_start,
            3
        )

        logger.info(
            "Generation time: %ss",
            generation_time
        )


        # ----------------------------------------------------
        # ETAPE 4 : VALIDATION DE LA REPONSE
        # ----------------------------------------------------

        current_step = "RESPONSE_VALIDATION"

        if not answer or not answer.strip():

            raise ValueError("Empty Gemini response")


        # ----------------------------------------------------
        # ETAPE 5 : CALCUL DU TEMPS TOTAL
        # ----------------------------------------------------

        total_time = round(
            perf_counter() - total_start,
            3
        )

        logger.info("=" * 60)
        logger.info("RAG PIPELINE COMPLETED")

        logger.info(
            "Retrieval time: %ss",
            retrieval_time
        )

        logger.info(
            "Context time: %ss",
            context_time
        )

        logger.info(
            "Generation time: %ss",
            generation_time
        )

        logger.info(
            "Total RAG time: %ss",
            total_time
        )

        logger.info("=" * 60)


        # ----------------------------------------------------
        # ETAPE 6 : RETOUR DES RESULTATS
        # ----------------------------------------------------

        return {

            "question": question,

            "answer": answer,

            "sources": sources,

            "retrieval_time": retrieval_time,

            "context_time": context_time,

            "generation_time": generation_time,

            "total_time": total_time
        }


    # --------------------------------------------------------
    # GESTION DES ERREURS
    # --------------------------------------------------------

    except Exception as error:

        elapsed_time = round(
            perf_counter() - total_start,
            3
        )

        logger.error("=" * 60)

        logger.error("RAG PIPELINE FAILED")

        logger.error(
            "Failed step: %s",
            current_step
        )

        logger.error(
            "Error type: %s",
            type(error).__name__
        )

        logger.error(
            "Elapsed time: %ss",
            elapsed_time
        )

        logger.error("=" * 60)

        raise


# ============================================================
# 9. TEST DU PIPELINE RAG COMPLET
# ============================================================

if __name__ == "__main__":

    print("\n" + "=" * 65)
    print("SMARTQA AI - RAG PERFORMANCE TEST")
    print("=" * 65)

    initialization_start = perf_counter()

    # Chargement des documents
    documents = load_documents()

    # Création de la base vectorielle
    vector_store = create_vector_store(documents)

    initialization_time = round(
        perf_counter() - initialization_start,
        3
    )

    # Question de test
    question = (
        "Quel est le plafond exact de virement "
        "journalier chez FinTrust Bank ?"
    )

    # Exécution du pipeline
    result = ask_rag(
        question=question,
        vector_store=vector_store
    )

    # Affichage des résultats
    print("\n" + "=" * 65)

    print("QUESTION:")
    print(result["question"])

    print("\nANSWER:")
    print(result["answer"])

    print("\nRETRIEVED SOURCES:")

    for source in result["sources"]:

        print(
            f"- {source['source']} "
            f"(Score: {source['score']})"
        )

    print("\n" + "=" * 65)

    print("PERFORMANCE METRICS")

    print("=" * 65)

    print(
        f"Initialization Time: "
        f"{initialization_time}s"
    )

    print(
        f"Retrieval Time: "
        f"{result['retrieval_time']}s"
    )

    print(
        f"Context Construction Time: "
        f"{result['context_time']}s"
    )

    print(
        f"Generation Time: "
        f"{result['generation_time']}s"
    )

    print(
        f"Total RAG Time: "
        f"{result['total_time']}s"
    )

    print("\n" + "=" * 65)