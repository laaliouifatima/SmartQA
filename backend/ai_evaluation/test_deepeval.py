import os
import httpx

from pathlib import Path
from dotenv import load_dotenv

from ai_evaluation.custom_judge import CustomGeminiJudge

from deepeval.metrics import (
    AnswerRelevancyMetric,
    FaithfulnessMetric,
    HallucinationMetric
)

from deepeval.test_case import LLMTestCase


# ============================================================
# 1. CONFIGURATION DE L'ENVIRONNEMENT
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent
DOCUMENTS_DIR = BASE_DIR / "documents"

load_dotenv(BASE_DIR / ".env")

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError("Gemini API key not found")


# ============================================================
# 2. CONFIGURATION DE L'API ET DU MODELE EVALUATEUR
# ============================================================

BASE_URL = "http://127.0.0.1:8000"

judge_model = CustomGeminiJudge()


# ============================================================
# 3. FONCTION D'APPEL DU CHATBOT RAG
# ============================================================

def get_rag_response(question: str) -> dict:

    response = httpx.post(
        f"{BASE_URL}/chat/rag",
        json={"question": question},
        timeout=60
    )

    assert response.status_code == 200, (
        f"API Error: {response.status_code}"
    )

    data = response.json()

    assert data["answer"].strip(), (
        "Empty chatbot response"
    )

    return data


# ============================================================
# 4. RECUPERATION DU CONTEXTE DOCUMENTAIRE
# ============================================================

def get_retrieval_context(sources: list) -> list[str]:

    available_documents = {
        path.name: path
        for path in DOCUMENTS_DIR.glob("*.txt")
    }

    retrieval_context = []

    for source in sources:

        file_name = source["source"]

        assert file_name in available_documents, (
            f"Document not found: {file_name}"
        )

        content = available_documents[file_name].read_text(
            encoding="utf-8"
        ).strip()

        assert content, f"Empty document: {file_name}"

        retrieval_context.append(content)

    assert retrieval_context, "No retrieval context found"

    return retrieval_context


# ============================================================
# 5. AFFICHAGE DES RESULTATS
# ============================================================

def display_results(test_id, metric_name, question, data, metric):

    print("\n" + "=" * 60)

    print(f"{test_id} : {metric_name}")

    print("=" * 60)

    print("Question:", question)
    print("Answer:", data["answer"])
    print("Model:", data["model"])
    print("Score:", metric.score)
    print("Threshold:", metric.threshold)
    print("Response time:", data["response_time"], "seconds")

    if metric.reason:
        print("Reason:", metric.reason)

    print("\nRetrieved Sources:")

    for source in data["sources"]:

        print(
            f"- {source['source']} "
            f"(Score: {source['score']})"
        )

    if metric.is_successful():
        print("\nSTATUS: PASSED")
    else:
        print("\nSTATUS: FAILED")

    print("=" * 60)


# ============================================================
# TC-AI-001 : ANSWER RELEVANCY
# ============================================================

def test_answer_relevancy():

    question = (
        "Quels sont les frais annuels de la carte Visa Gold ?"
    )

    # Appel du chatbot
    data = get_rag_response(question)

    # Création du cas de test
    test_case = LLMTestCase(
        input=question,
        actual_output=data["answer"]
    )

    # Configuration de la métrique
    metric = AnswerRelevancyMetric(
        threshold=0.8,
        model=judge_model,
        include_reason=False,
        async_mode=False
    )

    # Exécution de l'évaluation
    print("\nStarting Answer Relevancy evaluation...")

    metric.measure(test_case)

    # Affichage des résultats
    display_results(
        "TC-AI-001",
        "Answer Relevancy",
        question,
        data,
        metric
    )

    # Validation automatique
    assert metric.is_successful(), (
        f"Answer Relevancy failed: "
        f"Score = {metric.score}, "
        f"Threshold = {metric.threshold}"
    )


# ============================================================
# TC-AI-002 : FAITHFULNESS
# ============================================================

def test_faithfulness():

    question = (
        "Quel est le plafond journalier de virement ?"
    )

    # Appel du chatbot
    data = get_rag_response(question)

    # Récupération du contexte documentaire
    retrieval_context = get_retrieval_context(
        data["sources"]
    )

    # Création du cas de test
    test_case = LLMTestCase(
        input=question,
        actual_output=data["answer"],
        retrieval_context=retrieval_context
    )

    # Configuration de la métrique
    metric = FaithfulnessMetric(
        threshold=0.9,
        model=judge_model,
        include_reason=False,
        async_mode=False
    )

    # Exécution de l'évaluation
    print("\nStarting Faithfulness evaluation...")

    metric.measure(test_case)

    # Affichage des résultats
    display_results(
        "TC-AI-002",
        "Faithfulness",
        question,
        data,
        metric
    )

    # Validation automatique
    assert metric.is_successful(), (
        f"Faithfulness failed: "
        f"Score = {metric.score}, "
        f"Threshold = {metric.threshold}"
    )


# ============================================================
# TC-AI-003 : HALLUCINATION DETECTION
# ============================================================

def test_hallucination_detection():

    question = (
        "Quel est le plafond journalier de virement ?"
    )

    # Chargement du document de référence
    reference_document = (
        DOCUMENTS_DIR / "virements.txt"
    ).read_text(encoding="utf-8").strip()

    assert reference_document, (
        "Reference document is empty"
    )

    # Vérification de la donnée de référence
    assert "20 000 MAD" in reference_document, (
        "Expected reference amount not found"
    )

    # Injection volontaire d'une réponse incorrecte
    fake_answer = (
        "Le plafond journalier de virement "
        "chez FinTrust Bank est de 90 000 MAD."
    )

    # Création du cas de test
    test_case = LLMTestCase(
        input=question,
        actual_output=fake_answer,
        context=[reference_document]
    )

    # Configuration de la métrique
    metric = HallucinationMetric(
        threshold=0.9,
        model=judge_model,
        include_reason=False,
        async_mode=False
    )

    # Exécution de l'évaluation
    print("\nStarting Hallucination Detection...")

    metric.measure(test_case)

    # Affichage des résultats
    print("\n" + "=" * 60)

    print("TC-AI-003 : Hallucination Detection")

    print("=" * 60)

    print("Question:", question)
    print("Reference document: virements.txt")
    print("Expected amount: 20 000 MAD")
    print("Injected answer:", fake_answer)
    print("Score:", metric.score)
    print("Threshold:", metric.threshold)
    print("Metric passed:", metric.is_successful())

    if metric.reason:
        print("Reason:", metric.reason)

    # Vérification de la présence du score
    assert metric.score is not None, (
        "No evaluation score generated"
    )

    # Vérification de la détection de l'hallucination
    assert not metric.is_successful(), (
        "The evaluator failed to detect the hallucination"
    )

    print("\nHallucination detected successfully!")
    print("STATUS: PASSED")

    print("=" * 60)