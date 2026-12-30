import json
import re
import time
import pytest
import httpx

from pathlib import Path


# ============================================================
# 1. CONFIGURATION
# ============================================================

BASE_URL = "http://127.0.0.1:8000"

BASE_DIR = Path(__file__).resolve().parent

DATASET_PATH = BASE_DIR / "dataset.json"

MAX_RESPONSE_TIME = 5

API_TIMEOUT = 60


# ============================================================
# 2. CHARGEMENT DU DATASET
# ============================================================

def load_dataset():

    if not DATASET_PATH.exists():
        raise FileNotFoundError("Dataset file not found")

    with open(DATASET_PATH, "r", encoding="utf-8") as file:

        dataset = json.load(file)

    if not dataset:
        raise ValueError("Dataset is empty")

    required_fields = {
        "id",
        "category",
        "question",
        "expected_answer",
        "expected_source"
    }

    for case in dataset:

        if not required_fields.issubset(case):
            raise ValueError(f"Invalid test case: {case}")

    ids = [case["id"] for case in dataset]

    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate test IDs detected")

    return dataset


test_cases = load_dataset()


# ============================================================
# 3. NORMALISATION DES REPONSES
# ============================================================

def normalize_text(text: str) -> str:

    text = text.lower()

    text = text.replace("**", "")

    text = text.replace(",", ".")

    text = text.replace("dirhams", "mad")

    text = text.replace("dirham", "mad")

    text = re.sub(r"\s+", " ", text)

    text = re.sub(r"(?<=\d) (?=\d)", "", text)

    text = re.sub(r"\s*%", "%", text)

    text = re.sub(r"(?<=\d)\s*mad\b", " mad", text)

    return text.strip()


# ============================================================
# 4. VERIFICATION DE LA REPONSE ATTENDUE
# ============================================================

def check_expected_answer(expected: str, actual: str) -> bool:

    expected = normalize_text(expected)

    actual = normalize_text(actual)

    pattern = (
        r"(?<![\d.])"
        + re.escape(expected)
        + r"(?!\w)"
    )

    return re.search(pattern, actual) is not None


# ============================================================
# 5. AFFICHAGE DES RESULTATS
# ============================================================

def display_results(test_case, result):

    print("\n" + "=" * 65)

    print("TEST ID:", test_case["id"])

    print("CATEGORY:", test_case["category"])

    print("=" * 65)

    print("Question:", test_case["question"])

    print("HTTP Status:", result["http_status"])

    print("Expected Answer:", test_case["expected_answer"])

    print("Actual Answer:", result["actual_answer"])

    print("Expected Source:", test_case["expected_source"])

    print("Actual Source:", result["actual_source"])

    print("Similarity Score:", result["similarity_score"])

    print("Response Time:", result["response_time"])

    print("Total API Time:", result["api_duration"])

    print("-" * 65)

    print("Expected Value Found:", result["answer_correct"])

    print("Retrieval Accuracy:", result["source_correct"])

    print("Performance:", result["performance_ok"])

    print("Error Type:", result["error_type"])

    print("Error Message:", result["error_message"])

    print("=" * 65)


# ============================================================
# 6. DATA-DRIVEN TESTING
# ============================================================

@pytest.mark.parametrize(
    "test_case",
    test_cases,
    ids=[case["id"] for case in test_cases]
)
def test_rag_dataset(test_case, request):

    # Récupération des données de test

    question = test_case["question"]

    expected_answer = test_case["expected_answer"]

    expected_source = test_case["expected_source"]


    # Initialisation des résultats pour le reporting

    result = {
        "http_status": None,
        "actual_answer": None,
        "actual_source": None,
        "similarity_score": None,
        "response_time": None,
        "api_duration": None,
        "answer_correct": None,
        "source_correct": None,
        "performance_ok": None,
        "error_type": None,
        "error_message": None
    }

    # Transmission des résultats vers conftest.py

    request.node.qa_result = result

    start_time = time.perf_counter()


    # ========================================================
    # 7. APPEL DE L'API
    # ========================================================

    try:

        response = httpx.post(
            f"{BASE_URL}/chat/rag",
            json={"question": question},
            timeout=API_TIMEOUT
        )

        result["http_status"] = response.status_code


    # Gestion des timeouts

    except httpx.TimeoutException:

        result["error_type"] = "TIMEOUT"

        result["error_message"] = (
            f"API timeout after {API_TIMEOUT} seconds"
        )

        pytest.fail(result["error_message"])


    # Gestion des erreurs réseau

    except httpx.RequestError as error:

        result["error_type"] = "NETWORK_ERROR"

        result["error_message"] = type(error).__name__

        pytest.fail(result["error_message"])


    finally:

        result["api_duration"] = round(
            time.perf_counter() - start_time,
            3
        )

        if result["error_type"]:
            display_results(test_case, result)


    # ========================================================
    # 8. VALIDATION DU STATUS HTTP
    # ========================================================

    if response.status_code != 200:

        result["error_type"] = "HTTP_ERROR"

        result["error_message"] = (
            f"API returned HTTP {response.status_code}"
        )

        display_results(test_case, result)

        pytest.fail(result["error_message"])


    # ========================================================
    # 9. VALIDATION DU FORMAT JSON
    # ========================================================

    try:

        data = response.json()

        actual_answer = data["answer"]

        sources = data["sources"]

        response_time = float(data["response_time"])

        if not isinstance(actual_answer, str):
            raise ValueError("Invalid answer format")

        if not actual_answer.strip():
            raise ValueError("Empty answer")

        if not isinstance(sources, list):
            raise ValueError("Invalid sources format")

        if not sources:
            raise ValueError("No sources retrieved")

        actual_source = sources[0]["source"]

        similarity_score = float(sources[0]["score"])


    except (ValueError, KeyError, TypeError, IndexError) as error:

        result["error_type"] = "INVALID_RESPONSE"

        result["error_message"] = str(error)

        display_results(test_case, result)

        pytest.fail(result["error_message"])


    # ========================================================
    # 10. EVALUATION DES INDICATEURS QUALITE
    # ========================================================

    answer_correct = check_expected_answer(
        expected_answer,
        actual_answer
    )

    source_correct = actual_source == expected_source

    performance_ok = (
        0 <= response_time <= MAX_RESPONSE_TIME
    )


    # Enregistrement des résultats

    result.update({

        "actual_answer": actual_answer,

        "actual_source": actual_source,

        "similarity_score": similarity_score,

        "response_time": response_time,

        "answer_correct": answer_correct,

        "source_correct": source_correct,

        "performance_ok": performance_ok
    })


    # ========================================================
    # 11. IDENTIFICATION DES ANOMALIES
    # ========================================================

    errors = []

    error_types = []

    if not answer_correct:

        error_types.append("ANSWER_ERROR")

        errors.append(
            f"Expected value '{expected_answer}' not found"
        )

    if not source_correct:

        error_types.append("RETRIEVAL_ERROR")

        errors.append(
            f"Expected source '{expected_source}' "
            f"but received '{actual_source}'"
        )

    if not performance_ok:

        error_types.append("PERFORMANCE_ERROR")

        errors.append(
            f"Response time {response_time}s "
            f"outside allowed range 0-{MAX_RESPONSE_TIME}s"
        )


    # ========================================================
    # 12. RESULTAT FINAL
    # ========================================================

    if errors:

        result["error_type"] = ", ".join(error_types)

        result["error_message"] = " | ".join(errors)

        display_results(test_case, result)

        pytest.fail(result["error_message"])

    display_results(test_case, result)

    print("\nFINAL STATUS: PASSED")