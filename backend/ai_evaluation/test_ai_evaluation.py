import os
import json
import pytest
import httpx

from pathlib import Path
from time import perf_counter
from datetime import datetime, timezone
from collections import Counter
from tempfile import NamedTemporaryFile

from dotenv import load_dotenv

from deepeval.metrics import (
    AnswerRelevancyMetric,
    FaithfulnessMetric
)

from deepeval.test_case import LLMTestCase


# ============================================================
# 1. CONFIGURATION DES CHEMINS
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent

DATASET_FILE = (
    BASE_DIR / "ai_evaluation" / "dataset.json"
)

DOCUMENTS_DIR = BASE_DIR / "documents"

REPORTS_DIR = BASE_DIR / "reports"

AI_RESULTS_FILE = REPORTS_DIR / "ai_results.json"

REPORTS_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ============================================================
# 2. CONFIGURATION DE L'ENVIRONNEMENT
# ============================================================

load_dotenv(BASE_DIR / ".env")

BASE_URL = "http://127.0.0.1:8000"

API_TIMEOUT = 60


# ============================================================
# 3. CONFIGURATION DES METRIQUES DEEPEVAL
# ============================================================

ANSWER_RELEVANCY_THRESHOLD = 0.80

FAITHFULNESS_THRESHOLD = 0.90

INCLUDE_REASON = False


# ============================================================
# 4. SELECTION DES SCENARIOS
# ============================================================

SELECTED_TEST_IDS = [

    "TC-001",

    "TC-007",

    "TC-015"

]


# ============================================================
# 5. CHARGEMENT DU DATASET
# ============================================================

def load_dataset() -> list[dict]:

    if not DATASET_FILE.is_file():

        raise FileNotFoundError(
            f"Dataset file not found: {DATASET_FILE}"
        )

    with open(
        DATASET_FILE,
        "r",
        encoding="utf-8-sig"
    ) as file:

        dataset = json.load(file)

    if not isinstance(dataset, list) or not dataset:

        raise ValueError(
            "Dataset is empty or invalid"
        )

    return dataset


# ============================================================
# 6. RECUPERATION DES TESTS SELECTIONNES
# ============================================================

def get_selected_tests() -> list[dict]:

    dataset = load_dataset()

    available_tests = {

        test["id"]: test

        for test in dataset

    }

    if len(available_tests) != len(dataset):

        raise ValueError(
            "Duplicate test IDs detected"
        )

    if len(SELECTED_TEST_IDS) != len(set(SELECTED_TEST_IDS)):

        raise ValueError(
            "Duplicate selected test IDs detected"
        )

    selected_tests = []

    for test_id in SELECTED_TEST_IDS:

        if test_id not in available_tests:

            raise ValueError(
                f"Unknown test ID: {test_id}"
            )

        selected_tests.append(
            available_tests[test_id]
        )

    return selected_tests


test_cases = get_selected_tests()


# ============================================================
# 7. INITIALISATION DU GEMINI AI JUDGE
# ============================================================

@pytest.fixture(scope="session")
def judge_model():

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:

        raise ValueError(
            "Gemini API key not found"
        )

    from ai_evaluation.custom_judge import (
        CustomGeminiJudge
    )

    print("\nInitializing Gemini AI Judge...")

    return CustomGeminiJudge()


# ============================================================
# 8. INITIALISATION DE LA CAMPAGNE AI
# ============================================================

@pytest.fixture(scope="module")
def ai_campaign(request):

    if hasattr(request.config, "workerinput"):

        pytest.fail(
            "Run AI evaluation without parallel workers using -n 0."
        )

    return {

        "execution_date": datetime.now(
            timezone.utc
        ).isoformat(),

        "results": []

    }


# ============================================================
# 9. APPEL DE L'API RAG
# ============================================================

def get_rag_response(
    question: str,
    result: dict | None = None
) -> dict:

    start_time = perf_counter()

    try:

        response = httpx.post(

            f"{BASE_URL}/chat/rag",

            json={

                "question": question

            },

            timeout=API_TIMEOUT

        )

    finally:

        if result is not None:

            result["api_duration"] = round(

                perf_counter() - start_time,

                3

            )

    if result is not None:

        result["http_status"] = response.status_code

    assert response.status_code == 200, (

        f"API request failed: "
        f"HTTP {response.status_code}"

    )

    data = response.json()

    assert isinstance(data, dict), (
        "Invalid API response format"
    )

    if result is not None:

        result.update({

            "actual_answer": data.get("answer"),

            "model": data.get("model"),

            "response_time": data.get(
                "response_time"
            ),

            "sources": data.get("sources") or [],

            "retrieval_time": data.get(
                "retrieval_time"
            ),

            "generation_time": data.get(
                "generation_time"
            ),

            "context_time": data.get(
                "context_time"
            )

        })

    assert isinstance(
        data.get("answer"),
        str
    ), "Invalid chatbot response"

    assert data["answer"].strip(), (
        "Empty chatbot response"
    )

    assert isinstance(
        data.get("sources"),
        list
    ) and data["sources"], (
        "No retrieved sources"
    )

    return data


# ============================================================
# 10. RECUPERATION DU CONTEXTE DOCUMENTAIRE
# ============================================================

def get_retrieval_context(
    sources: list[dict]
) -> list[str]:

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

        content = available_documents[
            file_name
        ].read_text(

            encoding="utf-8"

        ).strip()

        assert content, (

            f"Empty document: {file_name}"

        )

        retrieval_context.append(content)

    assert retrieval_context, (
        "Empty retrieval context"
    )

    return retrieval_context


# ============================================================
# 11. CREATION DU LLM TEST CASE
# ============================================================

def create_llm_test_case(

    test_data: dict,

    chatbot_response: dict,

    retrieval_context: list[str]

) -> LLMTestCase:

    return LLMTestCase(

        input=test_data["question"],

        actual_output=chatbot_response["answer"],

        expected_output=test_data["expected_answer"],

        retrieval_context=retrieval_context

    )


# ============================================================
# 12. ANSWER RELEVANCY METRIC
# ============================================================

def evaluate_answer_relevancy(

    test_case: LLMTestCase,

    judge_model

) -> dict:

    metric = AnswerRelevancyMetric(

        threshold=ANSWER_RELEVANCY_THRESHOLD,

        model=judge_model,

        include_reason=INCLUDE_REASON,

        async_mode=False

    )

    print("\nEvaluating Answer Relevancy...")

    start_time = perf_counter()

    metric.measure(test_case)

    duration = round(

        perf_counter() - start_time,

        3

    )

    assert metric.score is not None, (
        "Missing Answer Relevancy score"
    )

    passed = metric.score >= metric.threshold

    return {

        "metric": "Answer Relevancy",

        "score": float(metric.score),

        "threshold": float(metric.threshold),

        "passed": bool(passed),

        "status": (
            "PASSED" if passed else "FAILED"
        ),

        "reason": metric.reason,

        "duration": duration

    }


# ============================================================
# 13. FAITHFULNESS METRIC
# ============================================================

def evaluate_faithfulness(

    test_case: LLMTestCase,

    judge_model

) -> dict:

    metric = FaithfulnessMetric(

        threshold=FAITHFULNESS_THRESHOLD,

        model=judge_model,

        include_reason=INCLUDE_REASON,

        async_mode=False

    )

    print("\nEvaluating Faithfulness...")

    start_time = perf_counter()

    metric.measure(test_case)

    duration = round(

        perf_counter() - start_time,

        3

    )

    assert metric.score is not None, (
        "Missing Faithfulness score"
    )

    passed = metric.score >= metric.threshold

    return {

        "metric": "Faithfulness",

        "score": float(metric.score),

        "threshold": float(metric.threshold),

        "passed": bool(passed),

        "status": (
            "PASSED" if passed else "FAILED"
        ),

        "reason": metric.reason,

        "duration": duration

    }


# ============================================================
# 14. CALCUL DE LA MOYENNE DES METRIQUES
# ============================================================

def calculate_metric_average(

    results: list[dict],

    metric_name: str

) -> float | None:

    scores = [

        metric["score"]

        for result in results

        for metric in result["metrics"]

        if (

            metric["metric"] == metric_name

            and metric["score"] is not None

        )

    ]

    if not scores:

        return None

    return round(

        sum(scores) / len(scores),

        4

    )


# ============================================================
# 15. CALCUL DES KPI DE LA CAMPAGNE
# ============================================================

def calculate_summary(
    campaign: dict
) -> dict:

    results = campaign["results"]

    total_tests = len(results)

    status_counts = Counter(

        result["status"]

        for result in results

    )

    passed = status_counts["PASSED"]

    failed = status_counts["FAILED"]

    errors = status_counts["ERROR"]


    pass_rate = (

        round(
            passed / total_tests * 100,
            2
        )

        if total_tests > 0

        else 0

    )


    average_answer_relevancy = (

        calculate_metric_average(

            results,

            "Answer Relevancy"

        )

    )


    average_faithfulness = (

        calculate_metric_average(

            results,

            "Faithfulness"

        )

    )


    response_times = [

        result["response_time"]

        for result in results

        if isinstance(

            result.get("response_time"),

            (int, float)

        )

    ]


    average_response_time = (

        round(

            sum(response_times) /
            len(response_times),

            3

        )

        if response_times

        else None

    )


    total_duration = round(

        sum(

            result["duration"]

            for result in results

        ),

        3

    )


    total_metrics = sum(

        len(result["metrics"])

        for result in results

    )


    passed_metrics = sum(

        1

        for result in results

        for metric in result["metrics"]

        if metric["passed"]

    )


    failed_metrics = total_metrics - passed_metrics


    return {

        "execution_date": campaign["execution_date"],

        "updated_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "total_tests": total_tests,

        "passed": passed,

        "failed": failed,

        "errors": errors,

        "pass_rate": pass_rate,

        "total_metrics": total_metrics,

        "passed_metrics": passed_metrics,

        "failed_metrics": failed_metrics,

        "average_answer_relevancy":
            average_answer_relevancy,

        "average_faithfulness":
            average_faithfulness,

        "average_response_time":
            average_response_time,

        "total_duration": total_duration,

        "answer_relevancy_threshold":
            ANSWER_RELEVANCY_THRESHOLD,

        "faithfulness_threshold":
            FAITHFULNESS_THRESHOLD

    }


# ============================================================
# 16. SAUVEGARDE AUTOMATIQUE DU RAPPORT JSON
# ============================================================

def save_ai_report(
    campaign: dict
):

    report = {

        "summary": calculate_summary(
            campaign
        ),

        "results": campaign["results"]

    }


    content = json.dumps(

        report,

        ensure_ascii=False,

        indent=4,

        allow_nan=False

    )


    # Ecriture temporaire pour éviter un rapport incomplet
    # pendant la lecture par FastAPI.

    with NamedTemporaryFile(

        dir=REPORTS_DIR,

        suffix=".tmp",

        delete=False

    ) as temporary_file:

        temporary_path = Path(
            temporary_file.name
        )


    try:

        temporary_path.write_text(

            content,

            encoding="utf-8"

        )

        temporary_path.replace(
            AI_RESULTS_FILE
        )

    finally:

        temporary_path.unlink(
            missing_ok=True
        )


    print("\n" + "=" * 70)

    print("AI REPORT SAVED SUCCESSFULLY")

    print("=" * 70)

    print(
        f"Report path: {AI_RESULTS_FILE}"
    )

    print(
        f"Total evaluated tests: "
        f"{len(campaign['results'])}"
    )

    print("=" * 70)


# ============================================================
# 17. IDENTIFICATION DES ERREURS TECHNIQUES
# ============================================================

def get_error_details(

    error: Exception,

    stage: str

) -> dict:

    error_code = getattr(
        error,
        "code",
        None
    )

    if isinstance(error, httpx.ConnectError):

        error_type = "API_CONNECTION_ERROR"

        message = (
            "Unable to connect to the FastAPI backend."
        )


    elif isinstance(error, httpx.TimeoutException):

        error_type = "API_TIMEOUT"

        message = (
            "The API request exceeded its timeout."
        )


    elif str(error_code) == "504":

        error_type = "GEMINI_TIMEOUT"

        message = (
            "Gemini Judge exceeded the allowed "
            "execution deadline."
        )


    elif str(error_code) == "429":

        error_type = "GEMINI_RATE_LIMIT"

        message = (
            "Gemini API rate limit or quota exceeded."
        )


    elif isinstance(error, AssertionError):

        error_type = "VALIDATION_ERROR"

        message = str(error).splitlines()[0] if str(
            error
        ) else "Validation failed."


    elif isinstance(error, FileNotFoundError):

        error_type = "DOCUMENT_NOT_FOUND"

        message = (
            "A required document was not found."
        )


    else:

        error_type = type(error).__name__

        message = (
            f"An error occurred during {stage}."
        )


    return {

        "stage": stage,

        "error_type": error_type,

        "error_message": message,

        "error_code": (

            error_code

            if isinstance(error_code, (int, str))

            else None

        )

    }


# ============================================================
# 18. AFFICHAGE DES RESULTATS DANS LE TERMINAL
# ============================================================

def display_results(
    result: dict
):

    print("\n" + "=" * 70)

    print("SMARTQA AI - DEEPEVAL EVALUATION REPORT")

    print("=" * 70)

    print(
        "Test ID:",
        result["id"]
    )

    print(
        "Category:",
        result["category"]
    )

    print(
        "Question:",
        result["question"]
    )

    print(
        "Expected Answer:",
        result["expected_answer"]
    )

    print(
        "Actual Answer:",
        result["actual_answer"]
    )

    print(
        "Model:",
        result["model"]
    )

    print(
        "API Response Time:",
        result["response_time"]
    )


    # Sources documentaires

    print("\nRETRIEVED SOURCES")

    print("-" * 70)

    for source in result["sources"]:

        if not isinstance(source, dict):

            continue

        print(

            f"- {source.get('source', 'Unknown')} "

            f"(Similarity: {source.get('score', 'N/A')})"

        )


    # Métriques IA

    print("\nAI QUALITY METRICS")

    print("-" * 70)

    for metric in result["metrics"]:

        print(
            f"\nMetric: {metric['metric']}"
        )

        print(
            f"Score: {metric['score']:.4f}"
        )

        print(
            f"Threshold: {metric['threshold']}"
        )

        print(
            f"Status: {metric['status']}"
        )

        print(
            f"Evaluation Time: {metric['duration']}s"
        )

        if metric["reason"]:

            print(
                f"Reason: {metric['reason']}"
            )


    # Causes d'échec

    if result["failure_reasons"]:

        print("\nFAILURE REASONS")

        print("-" * 70)

        for reason in result["failure_reasons"]:

            print(f"- {reason}")


    # Erreurs techniques

    if result["error"]:

        print("\nTECHNICAL ERROR")

        print("-" * 70)

        print(
            "Stage:",
            result["error"]["stage"]
        )

        print(
            "Error Type:",
            result["error"]["error_type"]
        )

        print(
            "Error Message:",
            result["error"]["error_message"]
        )


    # Résultat final

    print("\n" + "-" * 70)

    print(

        f"Passed Metrics: "

        f"{result['passed_metrics']}/"

        f"{result['total_metrics']}"

    )

    print(
        f"Total Duration: {result['duration']}s"
    )

    print(
        "FINAL STATUS:",
        result["status"]
    )

    print("=" * 70)


# ============================================================
# 19. DATA-DRIVEN AI EVALUATION
# ============================================================

@pytest.mark.parametrize(

    "test_data",

    test_cases,

    ids=[

        test["id"]

        for test in test_cases

    ]

)
def test_ai_evaluation(

    test_data,

    ai_campaign,

    request

):

    start_time = perf_counter()


    print("\n" + "=" * 70)

    print(

        f"STARTING AI EVALUATION - "

        f"{test_data['id']}"

    )

    print("=" * 70)


    # Initialisation du résultat

    result = {

        "id": test_data["id"],

        "category": test_data["category"],

        "question": test_data["question"],

        "expected_answer":
            test_data["expected_answer"],

        "expected_source":
            test_data["expected_source"],

        "actual_answer": None,

        "model": None,

        "sources": [],

        "http_status": None,

        "response_time": None,

        "api_duration": None,

        "retrieval_time": None,

        "generation_time": None,

        "context_time": None,

        "metrics": [],

        "total_metrics": 2,

        "passed_metrics": 0,

        "failed_metrics": 0,

        "failure_reasons": [],

        "status": "ERROR",

        "error": None,

        "duration": None,

        "executed_at": datetime.now(
            timezone.utc
        ).isoformat()

    }


    current_stage = "Gemini Judge Initialization"


    try:

        # Initialisation du juge IA

        judge = request.getfixturevalue(
            "judge_model"
        )


        # Appel du chatbot

        current_stage = "RAG API Request"

        question = test_data["question"]

        print("Question:", question)

        response = get_rag_response(

            question,

            result

        )

        print(

            "Chatbot Answer:",

            response["answer"]

        )


        # Récupération du contexte

        current_stage = "Retrieval Context"

        retrieval_context = get_retrieval_context(

            response["sources"]

        )


        # Création du test DeepEval

        current_stage = "LLM Test Case Creation"

        test_case = create_llm_test_case(

            test_data,

            response,

            retrieval_context

        )


        # Liste des métriques à exécuter

        evaluations = [

            (

                "Answer Relevancy",

                evaluate_answer_relevancy

            ),

            (

                "Faithfulness",

                evaluate_faithfulness

            )

        ]


        # Exécution des métriques

        for metric_name, evaluate in evaluations:

            current_stage = metric_name

            metric_result = evaluate(

                test_case,

                judge

            )


            # Sauvegarde immédiate du score en mémoire

            result["metrics"].append(
                metric_result
            )


            if metric_result["passed"]:

                result["passed_metrics"] += 1

            else:

                result["failed_metrics"] += 1

                failure_reason = (

                    f"{metric_name}: "

                    f"{metric_result['score']:.4f} "

                    f"< "

                    f"{metric_result['threshold']}"

                )

                result["failure_reasons"].append(
                    failure_reason
                )


        # Détermination du statut final

        if result["failed_metrics"] > 0:

            result["status"] = "FAILED"

        else:

            result["status"] = "PASSED"


    except Exception as error:

        result["status"] = "ERROR"

        result["error"] = get_error_details(

            error,

            current_stage

        )

        raise


    finally:

        # Durée totale du scénario

        result["duration"] = round(

            perf_counter() - start_time,

            3

        )


        # Ajout du résultat à la campagne

        ai_campaign["results"].append(
            result
        )


        # Sauvegarde automatique du rapport

        save_ai_report(
            ai_campaign
        )


        # Affichage dans le terminal

        display_results(
            result
        )


    # Faire échouer Pytest si une métrique est insuffisante

    assert not result["failure_reasons"], (

        "AI evaluation failed: "

        + " | ".join(
            result["failure_reasons"]
        )

    )