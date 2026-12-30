import json
import logging
import subprocess

from pathlib import Path
from threading import Lock
from datetime import datetime, timezone

from history_manager import archive_campaign


# ============================================================
# 1. CONFIGURATION DES CHEMINS
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

PYTHON_EXECUTABLE = (
    BASE_DIR / ".venv-eval" / "Scripts" / "python.exe"
)

AI_TEST_FILE = (
    BASE_DIR / "ai_evaluation" / "test_ai_evaluation.py"
)

REPORTS_DIR = BASE_DIR / "reports"

AI_RESULTS_FILE = REPORTS_DIR / "ai_results.json"

AI_LOG_FILE = REPORTS_DIR / "ai_execution.log"

REPORTS_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ============================================================
# 2. CONFIGURATION GENERALE
# ============================================================

EXECUTION_TIMEOUT = 1800

EXPECTED_TEST_IDS = {

    "TC-001",

    "TC-007",

    "TC-015"

}

logger = logging.getLogger("SmartQA-AIRunner")


# ============================================================
# 3. VERROUS D'EXECUTION
# ============================================================

execution_lock = Lock()

status_lock = Lock()

worker_lock = Lock()


# ============================================================
# 4. ETAT DE LA CAMPAGNE AI
# ============================================================

ai_execution_status = {

    "status": "IDLE",

    "started_at": None,

    "finished_at": None,

    "duration": None,

    "total_tests": 0,

    "passed": 0,

    "failed": 0,

    "errors": 0,

    "pass_rate": None,

    "average_answer_relevancy": None,

    "average_faithfulness": None,

    "campaign_id": None,

    "archive_status": None,

    "message": "No AI evaluation running",

    "error": None

}


# ============================================================
# 5. RECUPERATION DU STATUT
# ============================================================

def get_ai_execution_status() -> dict:

    with status_lock:

        status = ai_execution_status.copy()


    if (

        status["status"] == "RUNNING"

        and status["started_at"]

    ):

        started_at = datetime.fromisoformat(

            status["started_at"]

        )


        status["duration"] = round(

            (

                datetime.now(timezone.utc)

                - started_at

            ).total_seconds(),

            3

        )


    return status


# ============================================================
# 6. RESERVATION D'UNE CAMPAGNE
# ============================================================

def reserve_ai_campaign() -> bool:

    if not execution_lock.acquire(blocking=False):

        logger.warning(

            "An AI evaluation is already running"

        )

        return False


    with status_lock:

        ai_execution_status.update({

            "status": "RUNNING",

            "started_at": datetime.now(
                timezone.utc
            ).isoformat(),

            "finished_at": None,

            "duration": 0,

            "total_tests": 0,

            "passed": 0,

            "failed": 0,

            "errors": 0,

            "pass_rate": None,

            "average_answer_relevancy": None,

            "average_faithfulness": None,

            "campaign_id": None,

            "archive_status": "PENDING",

            "message": "AI evaluation is running",

            "error": None

        })


    logger.info(

        "AI evaluation campaign reserved successfully"

    )

    return True


# ============================================================
# 7. VALIDATION DE LA CONFIGURATION
# ============================================================

def validate_configuration():

    if not PYTHON_EXECUTABLE.is_file():

        raise FileNotFoundError(

            "Python evaluation environment not found"

        )


    if not AI_TEST_FILE.is_file():

        raise FileNotFoundError(

            "AI evaluation test file not found"

        )


    if not REPORTS_DIR.is_dir():

        raise FileNotFoundError(

            "Reports directory not found"

        )


# ============================================================
# 8. LECTURE DU RAPPORT AI
# ============================================================

def load_ai_report() -> dict:

    if not AI_RESULTS_FILE.is_file():

        raise FileNotFoundError(

            "AI evaluation report not found"

        )


    with AI_RESULTS_FILE.open(

        "r",

        encoding="utf-8-sig"

    ) as file:

        report = json.load(file)


    if not isinstance(report, dict):

        raise ValueError(

            "Invalid AI evaluation report"

        )


    if not isinstance(

        report.get("summary"),

        dict

    ):

        raise ValueError(

            "Invalid AI evaluation summary"

        )


    if not isinstance(

        report.get("results"),

        list

    ):

        raise ValueError(

            "Invalid AI evaluation results"

        )


    return report


# ============================================================
# 9. VALIDATION DU RAPPORT AI
# ============================================================

def validate_ai_report(

    report: dict,

    started_at: datetime

):

    summary = report["summary"]

    results = report["results"]


    # Vérification des champs obligatoires

    required_fields = {

        "execution_date",

        "total_tests",

        "passed",

        "failed",

        "errors",

        "pass_rate"

    }


    if not required_fields.issubset(summary):

        raise ValueError(

            "Missing AI evaluation summary fields"

        )


    # Vérification de la date d'exécution

    report_date = datetime.fromisoformat(

        summary["execution_date"]

    )


    if report_date.tzinfo is None:

        raise ValueError(

            "AI report execution date must include timezone"

        )


    if report_date < started_at:

        raise RuntimeError(

            "The AI report belongs to a previous campaign"

        )


    # Vérification du nombre de tests

    if (

        summary["total_tests"] == 0

        or summary["total_tests"] != len(results)

    ):

        raise RuntimeError(

            "Incomplete AI evaluation report"

        )


    # Vérification de la structure des résultats

    for result in results:

        if not isinstance(result, dict):

            raise ValueError(

                "Invalid AI test result"

            )


        if not isinstance(result.get("id"), str):

            raise ValueError(

                "Missing AI test ID"

            )


        if result.get("status") not in {

            "PASSED",

            "FAILED",

            "ERROR"

        }:

            raise ValueError(

                "Invalid AI test status"

            )


    # Vérification des scénarios attendus

    executed_ids = {

        result["id"]

        for result in results

    }


    if (

        executed_ids != EXPECTED_TEST_IDS

        or len(results) != len(EXPECTED_TEST_IDS)

    ):

        raise RuntimeError(

            "The AI evaluation campaign is incomplete"

        )


    # Vérification de la cohérence des KPI

    for status, field in [

        ("PASSED", "passed"),

        ("FAILED", "failed"),

        ("ERROR", "errors")

    ]:

        actual_count = sum(

            1

            for result in results

            if result["status"] == status

        )


        if actual_count != summary[field]:

            raise ValueError(

                f"Inconsistent AI evaluation count: {field}"

            )


    logger.info(

        "AI evaluation report validated successfully"

    )


# ============================================================
# 10. CONSTRUCTION DE LA COMMANDE PYTEST
# ============================================================

def build_ai_command() -> list[str]:

    return [

        str(PYTHON_EXECUTABLE),

        "-m",

        "pytest",

        str(AI_TEST_FILE),

        "-v",

        "-s",

        "--tb=short",

        "--disable-warnings",

        "--noconftest",

        "-n",

        "0"

    ]


# ============================================================
# 11. ARCHIVAGE AUTOMATIQUE SQLITE
# ============================================================

def archive_ai_results(

    report: dict

) -> tuple[str | None, str]:

    try:

        logger.info(

            "Starting automatic DeepEval archiving..."

        )


        campaign_id = archive_campaign(

            campaign_type="DEEPEVAL",

            report=report

        )


        if campaign_id is not None:

            logger.info(

                "DeepEval campaign archived: %s",

                campaign_id

            )

            return campaign_id, "ARCHIVED"


        # archive_campaign retourne également None
        # lorsqu'un rapport est déjà enregistré ou
        # lorsqu'une erreur interne est interceptée.

        logger.warning(

            "DeepEval archive insertion not confirmed. "

            "Check history logs."

        )

        return None, "UNCONFIRMED"


    except Exception:

        logger.exception(

            "Unable to archive DeepEval campaign"

        )

        return None, "ERROR"


# ============================================================
# 12. PREPARATION DU MESSAGE FINAL
# ============================================================

def get_completion_message(

    summary: dict,

    return_code: int

) -> str:

    if summary["errors"] > 0:

        return (

            "AI evaluation completed with technical errors"

        )


    if summary["failed"] > 0:

        return (

            "AI evaluation completed with failed metrics"

        )


    if return_code == 1:

        raise RuntimeError(

            "Pytest reported an unexpected failure. "

            "Check ai_execution.log."

        )


    return (

        "AI evaluation completed successfully"

    )


# ============================================================
# 13. EXECUTION DE LA CAMPAGNE DEEPEVAL
# ============================================================

def run_ai_evaluation() -> bool:

    # Protection contre deux workers simultanés

    if not worker_lock.acquire(blocking=False):

        logger.warning(

            "AI evaluation worker already running"

        )

        return False


    with status_lock:

        reserved = (

            execution_lock.locked()

            and ai_execution_status["status"] == "RUNNING"

            and ai_execution_status["started_at"] is not None

        )


    if not reserved:

        worker_lock.release()

        logger.error(

            "AI campaign must be reserved before execution"

        )

        return False


    started_at = None


    try:

        # ====================================================
        # RECUPERATION DE LA DATE DE DEBUT
        # ====================================================

        with status_lock:

            started_at = datetime.fromisoformat(

                ai_execution_status["started_at"]

            )


        logger.info(

            "Starting DeepEval AI evaluation..."

        )


        # ====================================================
        # VALIDATION DE LA CONFIGURATION
        # ====================================================

        validate_configuration()


        # ====================================================
        # PREPARATION DE LA COMMANDE
        # ====================================================

        command = build_ai_command()


        # ====================================================
        # DATE DU RAPPORT PRECEDENT
        # ====================================================

        previous_time = (

            AI_RESULTS_FILE.stat().st_mtime_ns

            if AI_RESULTS_FILE.exists()

            else None

        )


        # ====================================================
        # EXECUTION PYTEST
        # ====================================================

        with AI_LOG_FILE.open(

            "w",

            encoding="utf-8"

        ) as log_file:

            process = subprocess.run(

                command,

                cwd=BASE_DIR,

                stdout=log_file,

                stderr=subprocess.STDOUT,

                timeout=EXECUTION_TIMEOUT,

                check=False

            )


        logger.info(

            "AI evaluation exit code: %s",

            process.returncode

        )


        # ====================================================
        # VERIFICATION DU CODE RETOUR PYTEST
        # ====================================================

        # Code 0 : tous les tests ont réussi
        # Code 1 : au moins un test a échoué

        if process.returncode not in (0, 1):

            raise RuntimeError(

                f"Pytest execution error. "

                f"Exit code: {process.returncode}. "

                f"Check ai_execution.log."

            )


        # ====================================================
        # VERIFICATION DU NOUVEAU RAPPORT
        # ====================================================

        if not AI_RESULTS_FILE.is_file():

            raise RuntimeError(

                "No AI evaluation report generated"

            )


        if (

            AI_RESULTS_FILE.stat().st_mtime_ns

            == previous_time

        ):

            raise RuntimeError(

                "No new AI evaluation report generated"

            )


        # ====================================================
        # LECTURE DU RAPPORT DEEPEVAL
        # ====================================================

        report = load_ai_report()

        summary = report["summary"]


        # ====================================================
        # VALIDATION DU RAPPORT
        # ====================================================

        validate_ai_report(

            report,

            started_at

        )


        # ====================================================
        # PREPARATION DU MESSAGE FINAL
        # ====================================================

        message = get_completion_message(

            summary,

            process.returncode

        )


        # ====================================================
        # ARCHIVAGE AUTOMATIQUE DANS SQLITE
        # ====================================================

        campaign_id, archive_status = archive_ai_results(

            report

        )


        if archive_status != "ARCHIVED":

            message += (

                " Archive not confirmed. Check history logs."

            )


        # ====================================================
        # CALCUL DE LA DUREE TOTALE
        # ====================================================

        finished_at = datetime.now(

            timezone.utc

        )


        duration = round(

            (

                finished_at - started_at

            ).total_seconds(),

            3

        )


        # ====================================================
        # MISE A JOUR DU STATUT FINAL
        # ====================================================

        with status_lock:

            ai_execution_status.update({

                "status": "COMPLETED",

                "finished_at": finished_at.isoformat(),

                "duration": duration,

                "total_tests": summary["total_tests"],

                "passed": summary["passed"],

                "failed": summary["failed"],

                "errors": summary["errors"],

                "pass_rate": summary["pass_rate"],

                "average_answer_relevancy":

                    summary.get(

                        "average_answer_relevancy"

                    ),

                "average_faithfulness":

                    summary.get(

                        "average_faithfulness"

                    ),

                "campaign_id": campaign_id,

                "archive_status": archive_status,

                "message": message,

                "error": None

            })


        # ====================================================
        # JOURNALISATION
        # ====================================================

        logger.info(

            "AI evaluation completed"

        )

        logger.info(

            "Total AI tests: %s",

            summary["total_tests"]

        )

        logger.info(

            "Passed: %s",

            summary["passed"]

        )

        logger.info(

            "Failed: %s",

            summary["failed"]

        )

        logger.info(

            "Errors: %s",

            summary["errors"]

        )

        logger.info(

            "Pass rate: %s%%",

            summary["pass_rate"]

        )

        logger.info(

            "Campaign ID: %s",

            campaign_id

        )

        logger.info(

            "Archive status: %s",

            archive_status

        )


        return True


    # ========================================================
    # TIMEOUT
    # ========================================================

    except subprocess.TimeoutExpired:

        error_message = (

            f"AI evaluation exceeded "

            f"{EXECUTION_TIMEOUT} seconds"

        )


        logger.error(error_message)


        with status_lock:

            ai_execution_status.update({

                "status": "ERROR",

                "archive_status": "NOT_ARCHIVED",

                "message": "AI evaluation timeout",

                "error": error_message

            })


        return False


    # ========================================================
    # AUTRES ERREURS TECHNIQUES
    # ========================================================

    except Exception as error:

        logger.exception(

            "AI evaluation failed"

        )


        with status_lock:

            ai_execution_status.update({

                "status": "ERROR",

                "archive_status": "NOT_ARCHIVED",

                "message": "AI evaluation failed",

                "error": str(error)

            })


        return False


    # ========================================================
    # LIBERATION DES VERROUS
    # ========================================================

    finally:

        finished_at = datetime.now(

            timezone.utc

        )


        with status_lock:

            if ai_execution_status["finished_at"] is None:

                ai_execution_status["finished_at"] = (

                    finished_at.isoformat()

                )


                if started_at is not None:

                    ai_execution_status["duration"] = round(

                        (

                            finished_at - started_at

                        ).total_seconds(),

                        3

                    )


        worker_lock.release()

        execution_lock.release()


# ============================================================
# 14. VERIFICATION MANUELLE DE LA CONFIGURATION
# ============================================================

if __name__ == "__main__":

    print("\n" + "=" * 70)

    print("SMARTQA AI - DEEPEVAL RUNNER CONFIGURATION")

    print("=" * 70)


    print(

        "Python environment:",

        PYTHON_EXECUTABLE.is_file()

    )

    print(

        "AI evaluation file:",

        AI_TEST_FILE.is_file()

    )

    print(

        "Reports directory:",

        REPORTS_DIR.is_dir()

    )

    print(

        "AI results file:",

        AI_RESULTS_FILE.is_file()

    )

    print(

        "Execution status:",

        get_ai_execution_status()["status"]

    )

    print(

        "Execution timeout:",

        EXECUTION_TIMEOUT,

        "seconds"

    )

    print(

        "Expected test cases:",

        len(EXPECTED_TEST_IDS)

    )

    print(

        "Automatic SQLite archiving:",

        "ENABLED"

    )

    print(

        "Archive function available:",

        callable(archive_campaign)

    )


    validate_configuration()


    print("\nConfiguration validated successfully!")

    print("=" * 70)