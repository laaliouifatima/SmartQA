import subprocess
import logging
import json
import os
import re
import sys

from pathlib import Path
from threading import Lock
from datetime import datetime, timezone
from time import perf_counter

from history_manager import save_campaign


# ============================================================
# 1. CONFIGURATION DES CHEMINS
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

PYTHON_EXECUTABLE = (
    BASE_DIR / ".venv-eval" / "Scripts" / "python.exe"
)

TEST_FILE = (
    BASE_DIR / "ai_evaluation" / "test_dataset.py"
)

DATASET_FILE = (
    BASE_DIR / "ai_evaluation" / "dataset.json"
)

REPORTS_DIR = BASE_DIR / "reports"

HTML_REPORT = REPORTS_DIR / "report.html"

RESULTS_FILE = REPORTS_DIR / "results.json"

LOG_FILE = REPORTS_DIR / "execution.log"

REPORTS_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ============================================================
# 2. CONFIGURATION GENERALE
# ============================================================

logger = logging.getLogger(
    "SmartQA-TestRunner"
)

EXECUTION_TIMEOUT = 1800


# ============================================================
# 3. VERROUS D'EXECUTION
# ============================================================

execution_lock = Lock()

status_lock = Lock()


# ============================================================
# 4. ETAT INITIAL DE LA CAMPAGNE
# ============================================================

INITIAL_STATUS = {

    "status": "IDLE",

    "execution_mode": None,

    "started_at": None,

    "finished_at": None,

    "duration": None,

    "total_tests": 0,

    "passed": 0,

    "failed": 0,

    "errors": 0,

    "skipped": 0,

    "pass_rate": None,

    "campaign_id": None,

    "archive_status": None,

    "message": "No test campaign running",

    "error": None

}


execution_status = INITIAL_STATUS.copy()


# ============================================================
# 5. RECUPERATION DU STATUT
# ============================================================

def get_execution_status() -> dict:

    with status_lock:

        return execution_status.copy()


# ============================================================
# 6. MISE A JOUR DU STATUT
# ============================================================

def update_execution_status(**kwargs):

    with status_lock:

        execution_status.update(kwargs)


# ============================================================
# 7. RESERVATION DE LA CAMPAGNE
# ============================================================

def reserve_campaign() -> bool:

    if not execution_lock.acquire(blocking=False):

        logger.warning(

            "A test campaign is already running"

        )

        return False


    with status_lock:

        execution_status.update(
            INITIAL_STATUS
        )

        execution_status.update(

            status="RUNNING",

            started_at=datetime.now(
                timezone.utc
            ).isoformat(),

            archive_status="PENDING",

            message="Preparing test campaign"

        )


    logger.info(

        "Test campaign reserved successfully"

    )

    return True


# ============================================================
# 8. CHARGEMENT DU DATASET
# ============================================================

def load_dataset() -> list[dict]:

    with DATASET_FILE.open(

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
# 9. VALIDATION DU FORMAT DES IDENTIFIANTS
# ============================================================

def check_ids(

    ids: list[str]

) -> list[str]:

    if not isinstance(ids, list) or not ids:

        raise ValueError(

            "Select at least one test case"

        )


    for test_id in ids:

        if (

            not isinstance(test_id, str)

            or not re.fullmatch(

                r"TC-[0-9]+",

                test_id

            )

        ):

            raise ValueError(

                f"Invalid test ID: {test_id}"

            )


    # Vérification des doublons

    if len(ids) != len(set(ids)):

        raise ValueError(

            "Duplicate test IDs are not allowed"

        )


    return ids.copy()


# ============================================================
# 10. RECUPERATION DES IDENTIFIANTS DU DATASET
# ============================================================

def get_test_ids() -> list[str]:

    dataset = load_dataset()


    if not all(

        isinstance(row, dict)

        for row in dataset

    ):

        raise ValueError(

            "Invalid test case structure"

        )


    test_ids = [

        row.get("id")

        for row in dataset

    ]


    return check_ids(test_ids)


# ============================================================
# 11. NOMBRE TOTAL DE TESTS
# ============================================================

def get_total_tests() -> int:

    return len(get_test_ids())


# ============================================================
# 12. VALIDATION DES TESTS SELECTIONNES
# ============================================================

def validate_selected_ids(

    test_ids: list[str]

) -> list[str]:

    selected = check_ids(
        test_ids
    )


    available_ids = set(
        get_test_ids()
    )


    unknown_ids = (

        set(selected) - available_ids

    )


    if unknown_ids:

        raise ValueError(

            "Unknown test IDs: "

            + ", ".join(sorted(unknown_ids))

        )


    logger.info(

        "Selected test cases validated: %s",

        selected

    )


    return selected


# ============================================================
# 13. VALIDATION DE L'ENVIRONNEMENT
# ============================================================

def validate_environment():

    logger.info(

        "Checking execution environment..."

    )


    required_files = (

        PYTHON_EXECUTABLE,

        TEST_FILE,

        DATASET_FILE

    )


    for path in required_files:

        if not path.is_file():

            raise FileNotFoundError(

                f"Required file not found: {path}"

            )


    if not REPORTS_DIR.is_dir():

        raise FileNotFoundError(

            "Reports directory not found"

        )


    logger.info(

        "Execution environment is ready"

    )


# ============================================================
# 14. CONSTRUCTION DE LA COMMANDE PYTEST
# ============================================================

def build_pytest_command(

    test_ids: list[str] | None = None

) -> list[str]:


    # Exécution de tous les tests

    if test_ids is None:

        targets = [

            str(TEST_FILE)

        ]


    # Exécution des tests sélectionnés

    else:

        selected_ids = validate_selected_ids(

            test_ids

        )


        targets = [

            f"{TEST_FILE}::test_rag_dataset[{test_id}]"

            for test_id in selected_ids

        ]


    command = [

        str(PYTHON_EXECUTABLE),

        "-m",

        "pytest",

        *targets,

        "-v",

        "--tb=short",

        "--disable-warnings",

        f"--html={HTML_REPORT}",

        "--self-contained-html"

    ]


    return command


# ============================================================
# 15. LECTURE DU RAPPORT JSON
# ============================================================

def load_test_results() -> dict:

    with RESULTS_FILE.open(

        "r",

        encoding="utf-8-sig"

    ) as file:

        report = json.load(file)


    if not isinstance(report, dict):

        raise ValueError(

            "Invalid test report format"

        )


    if not isinstance(

        report.get("summary"),

        dict

    ):

        raise ValueError(

            "Missing or invalid summary in test report"

        )


    if not isinstance(

        report.get("results"),

        list

    ):

        raise ValueError(

            "Missing or invalid results in test report"

        )


    return report


# ============================================================
# 16. VALIDATION DU RAPPORT D'EXECUTION
# ============================================================

def validate_report(

    report: dict,

    expected_ids: list[str]

) -> None:

    summary = report["summary"]

    results = report["results"]


    # Vérification de la date d'exécution

    if not summary.get("execution_date"):

        raise ValueError(

            "Missing execution date"

        )


    # Vérification du taux de réussite

    if "pass_rate" not in summary:

        raise ValueError(

            "Missing pass rate"

        )


    # Vérification du nombre de scénarios

    if (

        summary.get("total_tests") != len(expected_ids)

        or len(results) != len(expected_ids)

    ):

        raise ValueError(

            "Incomplete test campaign report"

        )


    # Vérification de la structure des résultats

    if not all(

        isinstance(row, dict)

        for row in results

    ):

        raise ValueError(

            "Invalid test result structure"

        )


    # Vérification des identifiants exécutés

    actual_ids = check_ids([

        row.get("id")

        for row in results

    ])


    if set(actual_ids) != set(expected_ids):

        raise ValueError(

            "Executed IDs do not match "

            "the requested test cases"

        )


    # Vérification des statistiques

    fields = (

        "passed",

        "failed",

        "errors",

        "skipped"

    )


    for field in fields:

        if (

            type(summary.get(field)) is not int

            or summary[field] < 0

        ):

            raise ValueError(

                f"Invalid counter: {field}"

            )


    # Vérification de la cohérence des compteurs

    total_statistics = sum(

        summary[field]

        for field in fields

    )


    if total_statistics != len(results):

        raise ValueError(

            "Inconsistent test counters"

        )


    logger.info(

        "Test campaign report validated successfully"

    )


# ============================================================
# 17. ARCHIVAGE AUTOMATIQUE SQLITE
# ============================================================

def archive_functional_results(

    report: dict

) -> tuple[str | None, str]:

    try:

        logger.info(

            "Starting automatic functional campaign archiving..."

        )


        # Sauvegarde du rapport complet dans SQLite

        campaign_id = save_campaign(

            "FUNCTIONAL",

            report=report

        )


    except Exception:

        logger.exception(

            "SQLite archiving failed "

            "for the functional campaign"

        )

        return None, "ERROR"


    # Rapport déjà enregistré

    if campaign_id is None:

        logger.info(

            "Functional report already archived"

        )

        return None, "ALREADY_SAVED"


    # Archivage réussi

    logger.info(

        "Functional campaign archived successfully: %s",

        campaign_id

    )


    return campaign_id, "ARCHIVED"


# ============================================================
# 18. EXECUTION DE TOUS LES TESTS
# ============================================================

def run_all_tests() -> bool:

    logger.info(

        "Starting full test campaign..."

    )

    return execute_test_campaign(

        test_ids=None

    )


# ============================================================
# 19. EXECUTION DES TESTS SELECTIONNES
# ============================================================

def run_selected_tests(

    test_ids: list[str]

) -> bool:

    logger.info(

        "Starting selected test campaign..."

    )

    logger.info(

        "Selected tests: %s",

        test_ids

    )


    # Une sélection invalide ne doit jamais
    # déclencher l'exécution du dataset complet.

    if not isinstance(test_ids, list):

        test_ids = []


    return execute_test_campaign(

        test_ids=test_ids

    )


# ============================================================
# 20. EXECUTION PRINCIPALE DE LA CAMPAGNE
# ============================================================

def execute_test_campaign(

    test_ids: list[str] | None = None

) -> bool:

    execution_mode = (

        "ALL"

        if test_ids is None

        else "SELECTED"

    )


    # ========================================================
    # VERIFICATION DE LA RESERVATION
    # ========================================================

    with status_lock:

        if (

            not execution_lock.locked()

            or execution_status["status"] != "RUNNING"

            or execution_status["execution_mode"] is not None

        ):

            raise RuntimeError(

                "No unused campaign reservation"

            )


        execution_status["execution_mode"] = (

            execution_mode

        )


    start_time = perf_counter()


    try:

        logger.info("=" * 65)

        logger.info(

            "STARTING AUTOMATED TEST CAMPAIGN"

        )

        logger.info("=" * 65)


        # ====================================================
        # VALIDATION DE L'ENVIRONNEMENT
        # ====================================================

        validate_environment()


        # ====================================================
        # RECUPERATION DES TESTS ATTENDUS
        # ====================================================

        if test_ids is None:

            expected_ids = get_test_ids()

        else:

            expected_ids = validate_selected_ids(

                test_ids

            )


        total_tests = len(expected_ids)


        logger.info(

            "Execution mode: %s",

            execution_mode

        )

        logger.info(

            "Total test cases: %s",

            total_tests

        )

        logger.info(

            "Test IDs: %s",

            expected_ids

        )


        # ====================================================
        # CONSTRUCTION DE LA COMMANDE
        # ====================================================

        command = build_pytest_command(

            None if test_ids is None else expected_ids

        )


        # ====================================================
        # MISE A JOUR DU STATUT
        # ====================================================

        update_execution_status(

            total_tests=total_tests,

            message=(

                f"Running {total_tests} test cases"

            )

        )


        logger.info(

            "Pytest command prepared successfully"

        )


        # ====================================================
        # VERIFICATION DU RAPPORT PRECEDENT
        # ====================================================

        previous_time = (

            RESULTS_FILE.stat().st_mtime_ns

            if RESULTS_FILE.is_file()

            else None

        )


        # ====================================================
        # EXECUTION PYTEST
        # ====================================================

        logger.info(

            "Executing Pytest..."

        )


        with LOG_FILE.open(

            "w",

            encoding="utf-8"

        ) as log_file:

            process = subprocess.run(

                command,

                cwd=BASE_DIR,

                stdout=log_file,

                stderr=subprocess.STDOUT,

                timeout=EXECUTION_TIMEOUT,

                env={

                    **os.environ,

                    "PYTHONIOENCODING": "utf-8",

                    "PYTHONUNBUFFERED": "1"

                },

                check=False

            )


        logger.info(

            "Pytest exit code: %s",

            process.returncode

        )


        # ====================================================
        # VERIFICATION DU CODE RETOUR
        # ====================================================

        # Code 0 : tous les tests ont réussi
        # Code 1 : au moins un échec Pytest

        if process.returncode not in (0, 1):

            raise RuntimeError(

                f"Pytest exit code {process.returncode}. "

                f"Check execution.log"

            )


        # ====================================================
        # VERIFICATION DU NOUVEAU RAPPORT JSON
        # ====================================================

        if not RESULTS_FILE.is_file():

            raise RuntimeError(

                "No JSON report generated"

            )


        if (

            RESULTS_FILE.stat().st_mtime_ns

            == previous_time

        ):

            raise RuntimeError(

                "JSON report was not updated"

            )


        # ====================================================
        # LECTURE ET VALIDATION DES RESULTATS
        # ====================================================

        report = load_test_results()


        validate_report(

            report,

            expected_ids

        )


        summary = report["summary"]


        # ====================================================
        # VERIFICATION DE LA COHERENCE PYTEST
        # ====================================================

        if (

            process.returncode == 1

            and not (

                summary["failed"]

                or summary["errors"]

            )

        ):

            raise RuntimeError(

                "Unexpected Pytest failure. "

                "Check execution.log"

            )


        # ====================================================
        # PREPARATION DU MESSAGE FINAL
        # ====================================================

        if summary["errors"] > 0:

            message = (

                "Campaign completed with technical errors"

            )


        elif summary["failed"] > 0:

            message = (

                "Campaign completed with failed tests"

            )


        elif summary["skipped"] > 0:

            message = (

                "Campaign completed with skipped tests"

            )


        else:

            message = (

                "Test campaign completed successfully"

            )


        # ====================================================
        # ARCHIVAGE AUTOMATIQUE DANS SQLITE
        # ====================================================

        campaign_id, archive_status = (

            archive_functional_results(

                report

            )

        )


        if archive_status == "ERROR":

            message += (

                " SQLite archiving failed. "

                "Keep results.json for recovery."

            )


        # ====================================================
        # CALCUL DE LA DUREE
        # ====================================================

        total_duration = round(

            perf_counter() - start_time,

            3

        )


        # ====================================================
        # MISE A JOUR DU STATUT FINAL
        # ====================================================

        update_execution_status(

            status="COMPLETED",

            execution_mode=execution_mode,

            finished_at=datetime.now(

                timezone.utc

            ).isoformat(),

            duration=total_duration,

            total_tests=summary["total_tests"],

            passed=summary["passed"],

            failed=summary["failed"],

            errors=summary["errors"],

            skipped=summary["skipped"],

            pass_rate=summary["pass_rate"],

            campaign_id=campaign_id,

            archive_status=archive_status,

            message=message,

            error=None

        )


        # ====================================================
        # JOURNALISATION DES RESULTATS
        # ====================================================

        logger.info("=" * 65)

        logger.info(

            "TEST CAMPAIGN COMPLETED"

        )

        logger.info(

            "Execution Mode: %s",

            execution_mode

        )

        logger.info(

            "Campaign ID: %s",

            campaign_id

        )

        logger.info(

            "Archive Status: %s",

            archive_status

        )

        logger.info(

            "Total Tests: %s",

            summary["total_tests"]

        )

        logger.info(

            "Passed Tests: %s",

            summary["passed"]

        )

        logger.info(

            "Failed Tests: %s",

            summary["failed"]

        )

        logger.info(

            "Errors: %s",

            summary["errors"]

        )

        logger.info(

            "Skipped Tests: %s",

            summary["skipped"]

        )

        logger.info(

            "Pass Rate: %s%%",

            summary["pass_rate"]

        )

        logger.info(

            "Execution Duration: %ss",

            total_duration

        )

        logger.info("=" * 65)


        return True


    # ========================================================
    # 21. GESTION DES ERREURS ET TIMEOUT
    # ========================================================

    except Exception as error:

        timeout = isinstance(

            error,

            subprocess.TimeoutExpired

        )


        logger.exception(

            "Test campaign failed"

        )


        update_execution_status(

            status="ERROR",

            finished_at=datetime.now(

                timezone.utc

            ).isoformat(),

            duration=round(

                perf_counter() - start_time,

                3

            ),

            archive_status="NOT_ARCHIVED",

            message=(

                "Test campaign timeout"

                if timeout

                else str(error)

            ),

            error=(

                "EXECUTION_TIMEOUT"

                if timeout

                else type(error).__name__

            )

        )


        return False


    # ========================================================
    # 22. LIBERATION DU VERROU
    # ========================================================

    finally:

        execution_lock.release()

        logger.info(

            "Execution lock released"

        )


# ============================================================
# 23. VERIFICATION MANUELLE DE LA CONFIGURATION
# ============================================================

if __name__ == "__main__":

    print("\n" + "=" * 70)

    print(

        "SMARTQA AI - TEST RUNNER CONFIGURATION"

    )

    print("=" * 70)


    print(

        "Python environment:",

        PYTHON_EXECUTABLE.is_file()

    )


    print(

        "Test file:",

        TEST_FILE.is_file()

    )


    print(

        "Dataset file:",

        DATASET_FILE.is_file()

    )


    print(

        "Reports directory:",

        REPORTS_DIR.is_dir()

    )


    try:

        validate_environment()


        print(

            "Total test cases:",

            get_total_tests()

        )


        print(

            "Execution status:",

            get_execution_status()["status"]

        )


        print(

            "Execution timeout:",

            EXECUTION_TIMEOUT,

            "seconds"

        )


        print(

            "Automatic SQLite archiving: ENABLED"

        )


        print(

            "SQLite archive function available:",

            callable(save_campaign)

        )


        print(

            "Duplicate protection: ENABLED"

        )


        print(

            "Report validation: ENABLED"

        )


        # ====================================================
        # PREVISUALISATION DES TESTS SELECTIONNES
        # ====================================================

        if len(sys.argv) > 1:

            selected_ids = validate_selected_ids(

                sys.argv[1:]

            )


            print("\n" + "-" * 70)

            print(

                "RUN SELECTED TESTS - PREVIEW"

            )

            print("-" * 70)


            print(

                "Selected test cases:",

                len(selected_ids)

            )


            print(

                "Selected IDs:",

                selected_ids

            )


            command = build_pytest_command(

                selected_ids

            )


            print(

                "\nGenerated Pytest command:"

            )


            print(

                subprocess.list2cmdline(command)

            )


            print(

                "\nPreview only - Pytest will not run."

            )


        print(

            "\nConfiguration validated successfully!"

        )


    except Exception as error:

        print(

            "Configuration error:",

            error

        )

        sys.exit(1)


    print("=" * 70)