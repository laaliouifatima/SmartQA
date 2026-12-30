import json
import pytest

from pathlib import Path
from datetime import datetime, timezone


# ============================================================
# 1. CONFIGURATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent

REPORTS_DIR = BASE_DIR / "reports"

REPORTS_DIR.mkdir(exist_ok=True)

RESULTS_FILE = REPORTS_DIR / "results.json"

results = {}


# ============================================================
# 2. RECUPERATION DES RESULTATS PYTEST
# ============================================================

@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):

    outcome = yield

    report = outcome.get_result()

    # Traiter uniquement les tests du dataset
    if item.path.name != "test_dataset.py":
        return

    if not hasattr(item, "callspec"):
        return

    test_case = item.callspec.params.get("test_case")

    if not test_case:
        return

    test_id = test_case["id"]

    # Initialiser le résultat
    if test_id not in results:

        results[test_id] = {
            "id": test_id,
            "category": test_case["category"],
            "question": test_case["question"],
            "expected_answer": test_case["expected_answer"],
            "expected_source": test_case["expected_source"],
            "status": "PENDING",
            "actual_answer": None,
            "actual_source": None,
            "similarity_score": None,
            "response_time": None,
            "answer_correct": None,
            "source_correct": None,
            "performance_ok": None,
            "error": None
        }

    result = results[test_id]

    # Récupérer les données métier
    if report.when == "call":

        result.update(
            getattr(item, "qa_result", {})
        )

        result["duration"] = round(report.duration, 3)

        if report.passed:
            result["status"] = "PASSED"

    # Gestion des erreurs et échecs
    if report.failed:

        result["status"] = (
            "FAILED" if report.when == "call" else "ERROR"
        )

        if call.excinfo:
            result["error"] = call.excinfo.typename

    elif report.skipped:

        if result["status"] not in ("FAILED", "ERROR"):
            result["status"] = "SKIPPED"


# ============================================================
# 3. GENERATION AUTOMATIQUE DU RAPPORT JSON
# ============================================================

def pytest_sessionfinish(session, exitstatus):

    if not results:
        return

    test_results = list(results.values())

    total = len(test_results)

    passed = sum(
        r["status"] == "PASSED"
        for r in test_results
    )

    failed = sum(
        r["status"] == "FAILED"
        for r in test_results
    )

    errors = sum(
        r["status"] == "ERROR"
        for r in test_results
    )

    skipped = sum(
        r["status"] == "SKIPPED"
        for r in test_results
    )

    response_times = [
        r["response_time"]
        for r in test_results
        if r["response_time"] is not None
    ]

    similarity_scores = [
        r["similarity_score"]
        for r in test_results
        if r["similarity_score"] is not None
    ]

    evaluated_sources = [
        r["source_correct"]
        for r in test_results
        if r["source_correct"] is not None
    ]

    evaluated_answers = [
        r["answer_correct"]
        for r in test_results
        if r["answer_correct"] is not None
    ]

    executed = passed + failed + errors

    summary = {

        "execution_date": datetime.now(
            timezone.utc
        ).isoformat(),

        "total_tests": total,

        "passed": passed,

        "failed": failed,

        "errors": errors,

        "skipped": skipped,

        "pass_rate": round(
            passed / executed * 100, 2
        ) if executed else None,

        "average_response_time": round(
            sum(response_times) / len(response_times), 3
        ) if response_times else None,

        "average_similarity_score": round(
            sum(similarity_scores) / len(similarity_scores), 4
        ) if similarity_scores else None,

        "retrieval_accuracy": round(
            sum(evaluated_sources) / len(evaluated_sources) * 100,
            2
        ) if evaluated_sources else None,

        "expected_value_match": round(
            sum(evaluated_answers) / len(evaluated_answers) * 100,
            2
        ) if evaluated_answers else None
    }

    report_data = {
        "summary": summary,
        "results": test_results
    }

    with open(RESULTS_FILE, "w", encoding="utf-8") as file:

        json.dump(
            report_data,
            file,
            indent=4,
            ensure_ascii=False
        )

    print("\nJSON report generated successfully!")
    print(f"Report location: {RESULTS_FILE}")