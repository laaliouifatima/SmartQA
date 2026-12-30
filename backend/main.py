import json
import logging
import sqlite3

from copy import deepcopy
from functools import lru_cache
from pathlib import Path
from time import perf_counter
from typing import Literal

from fastapi import (
    FastAPI,
    HTTPException,
    BackgroundTasks,
    Header,
    Query,
)

from fastapi.middleware.cors import CORSMiddleware

from pydantic import (
    BaseModel,
    StrictStr,
)

from schemas import (
    ChatRequest,
    ChatResponse,
    RAGResponse,
)

from llm import (
    generate_answer,
    MODEL_NAME,
)

from rag import (
    load_documents,
    create_vector_store,
    ask_rag,
)

from test_runner import (
    run_all_tests,
    run_selected_tests,
    validate_selected_ids,
    reserve_campaign,
    get_execution_status,
)

from ai_runner import (
    run_ai_evaluation,
    reserve_ai_campaign,
    get_ai_execution_status,
)

from history_manager import (
    initialize_database,
    get_campaign_history,
    get_campaign_details,
    get_history_statistics,
)


# ============================================================
# 1. APPLICATION CONFIGURATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

REPORTS_DIR = BASE_DIR / "reports"

RESULTS_FILE = REPORTS_DIR / "results.json"

AI_RESULTS_FILE = REPORTS_DIR / "ai_results.json"

QUALITATIVE_RESULTS_FILE = (
    REPORTS_DIR / "qualitative_results.json"
)

DATASET_FILE = (
    BASE_DIR
    / "ai_evaluation"
    / "dataset.json"
)

REPORTS_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

APP_VERSION = "4.0.0"

logger = logging.getLogger("SmartQA-API")


# ============================================================
# 2. FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="SmartQA AI",
    description=(
        "AI Testing and Quality Engineering Platform "
        "for RAG applications, automated functional testing, "
        "DeepEval quality assessment, AI Safety testing "
        "and historical performance analysis."
    ),
    version=APP_VERSION,
)


# ============================================================
# 3. SQLITE DATABASE INITIALIZATION
# ============================================================

try:

    initialize_database()

    logger.info(
        "SQLite execution history initialized successfully"
    )

except (sqlite3.Error, OSError) as error:

    logger.exception(
        "SQLite database initialization failed"
    )

    raise RuntimeError(
        "Unable to initialize execution history database"
    ) from error


# ============================================================
# 4. CORS CONFIGURATION
# ============================================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],

    allow_credentials=False,

    allow_methods=[
        "GET",
        "POST",
    ],

    allow_headers=[
        "Content-Type",
        "X-SmartQA",
    ],
)


# ============================================================
# 5. REQUEST MODELS AND TYPES
# ============================================================

class RunSelectedRequest(BaseModel):

    test_ids: list[StrictStr]


CampaignType = Literal[
    "FUNCTIONAL",
    "DEEPEVAL",
    "AI_SAFETY",
]


# ============================================================
# 6. VECTOR STORE INITIALIZATION
# ============================================================

@lru_cache(maxsize=1)
def get_vector_store():

    logger.info(
        "Initializing vector store..."
    )

    documents = load_documents()

    vector_store = create_vector_store(
        documents
    )

    logger.info(
        "Vector store initialized successfully"
    )

    return vector_store


# ============================================================
# 7. EXECUTION HEADER VALIDATION
# ============================================================

def validate_execution_header(
    x_smartqa: str | None,
):

    if x_smartqa != "run":

        logger.warning(
            "Invalid execution request"
        )

        raise HTTPException(
            status_code=403,
            detail="Missing or invalid execution header",
        )


# ============================================================
# 8. GENERIC JSON FILE READER
# ============================================================

def read_json_file(
    file_path: Path,
    missing_message: str,
    error_message: str,
):

    try:

        with file_path.open(
            "r",
            encoding="utf-8-sig",
        ) as file:

            return json.load(file)

    except FileNotFoundError as error:

        raise HTTPException(
            status_code=404,
            detail=missing_message,
        ) from error

    except (OSError, ValueError) as error:

        logger.error(
            "Unable to read %s: %s",
            file_path.name,
            type(error).__name__,
        )

        raise HTTPException(
            status_code=500,
            detail=error_message,
        ) from error


# ============================================================
# 9. GENERIC REPORT VALIDATION
# ============================================================

def validate_report_structure(
    report: dict,
    report_name: str,
) -> dict:

    if not isinstance(report, dict):

        raise HTTPException(
            status_code=500,
            detail=f"Invalid {report_name} report",
        )

    if not isinstance(
        report.get("summary"),
        dict,
    ):

        raise HTTPException(
            status_code=500,
            detail=f"Invalid {report_name} summary",
        )

    if not isinstance(
        report.get("results"),
        list,
    ):

        raise HTTPException(
            status_code=500,
            detail=f"Invalid {report_name} results",
        )

    for result in report["results"]:

        if not isinstance(result, dict):

            raise HTTPException(
                status_code=500,
                detail=f"Invalid {report_name} result",
            )

        if (
            not isinstance(result.get("id"), str)
            or not result["id"].strip()
        ):

            raise HTTPException(
                status_code=500,
                detail=f"Missing {report_name} test ID",
            )

    return report


# ============================================================
# 10. GENERAL - HOME
# ============================================================

@app.get(
    "/",
    tags=["General"],
)
def home():

    return {
        "message": "Welcome to SmartQA AI",
        "version": APP_VERSION,
        "status": "Running",
        "features": [
            "RAG Chatbot",
            "Functional Testing",
            "DeepEval Evaluation",
            "AI Safety Testing",
            "Execution History",
            "Performance Trends",
        ],
    }


# ============================================================
# 11. GENERAL - HEALTH CHECK
# ============================================================

@app.get(
    "/health",
    tags=["General"],
)
def health_check():

    return {
        "status": "UP",
    }


# ============================================================
# 12. LLM - CHATBOT WITHOUT RAG
# ============================================================

@app.post(
    "/chat",
    response_model=ChatResponse,
    tags=["LLM"],
    summary="Generate a chatbot response",
)
def chat(
    request: ChatRequest,
):

    try:

        answer = generate_answer(
            request.question
        )

        return ChatResponse(
            question=request.question,
            answer=answer,
            model=MODEL_NAME,
        )

    except Exception as error:

        logger.error(
            "LLM generation failed: %s",
            type(error).__name__,
        )

        raise HTTPException(
            status_code=500,
            detail="LLM generation failed",
        ) from error


# ============================================================
# 13. RAG - CHATBOT WITH KNOWLEDGE BASE
# ============================================================

@app.post(
    "/chat/rag",
    response_model=RAGResponse,
    tags=["RAG"],
    summary="Generate a RAG chatbot response",
)
def chat_rag(
    request: ChatRequest,
):

    start_time = perf_counter()

    try:

        initialization_start = perf_counter()

        vector_store = get_vector_store()

        initialization_time = round(
            perf_counter() - initialization_start,
            3,
        )

        logger.info(
            "Initialization time: %ss",
            initialization_time,
        )

        result = ask_rag(
            question=request.question,
            vector_store=vector_store,
        )

        response_time = round(
            perf_counter() - start_time,
            3,
        )

        logger.info(
            "Total API processing time: %ss",
            response_time,
        )

        return RAGResponse(
            question=request.question,
            answer=result["answer"],
            model=MODEL_NAME,
            sources=result["sources"],
            initialization_time=initialization_time,
            retrieval_time=result["retrieval_time"],
            context_time=result["context_time"],
            generation_time=result["generation_time"],
            total_time=result["total_time"],
            response_time=response_time,
        )

    except Exception as error:

        logger.error(
            "RAG request failed after %.3fs: %s",
            perf_counter() - start_time,
            type(error).__name__,
        )

        raise HTTPException(
            status_code=500,
            detail="RAG processing failed",
        ) from error


# ============================================================
# 14. DASHBOARD - GET FUNCTIONAL TEST RESULTS
# ============================================================

@app.get(
    "/dashboard/results",
    tags=["Dashboard"],
    summary="Get automated test results",
)
def get_test_results():

    report = read_json_file(
        file_path=RESULTS_FILE,
        missing_message="No test results available",
        error_message="Unable to read test results",
    )

    if not isinstance(report, dict):

        raise HTTPException(
            status_code=500,
            detail="Invalid test report structure",
        )

    return report


# ============================================================
# 15. DASHBOARD - GET KPI SUMMARY
# ============================================================

@app.get(
    "/dashboard/summary",
    tags=["Dashboard"],
    summary="Get dashboard KPI summary",
)
def get_dashboard_summary():

    report = get_test_results()

    if not isinstance(
        report.get("summary"),
        dict,
    ):

        raise HTTPException(
            status_code=500,
            detail="Invalid dashboard summary",
        )

    return report["summary"]


# ============================================================
# 16. TEST EXECUTION - RUN ALL TESTS
# ============================================================

@app.post(
    "/tests/run-all",
    tags=["Test Execution"],
    status_code=202,
    summary="Run all automated tests",
)
def execute_all_tests(
    background_tasks: BackgroundTasks,

    x_smartqa: str | None = Header(
        default=None,
        alias="X-SmartQA",
    ),
):

    logger.info(
        "Test execution request received"
    )

    validate_execution_header(
        x_smartqa
    )

    if not reserve_campaign():

        logger.warning(
            "A test campaign is already running"
        )

        raise HTTPException(
            status_code=409,
            detail="A test campaign is already running",
        )

    background_tasks.add_task(
        run_all_tests
    )

    logger.info(
        "Test campaign scheduled successfully"
    )

    return {
        "status": "RUNNING",
        "message": "Test campaign started successfully",
    }


# ============================================================
# 17. TEST EXECUTION - GET EXECUTION STATUS
# ============================================================

@app.get(
    "/tests/status",
    tags=["Test Execution"],
    summary="Get current test execution status",
)
def get_tests_status():

    return get_execution_status()


# ============================================================
# 18. TEST MANAGEMENT - GET TEST CASES
# ============================================================

@app.get(
    "/tests/cases",
    tags=["Test Management"],
    summary="Get all available test cases",
)
def get_test_cases():

    logger.info(
        "Loading test cases from dataset..."
    )

    dataset = read_json_file(
        file_path=DATASET_FILE,
        missing_message="Test dataset not found",
        error_message="Unable to read dataset",
    )

    if not isinstance(dataset, list):

        raise HTTPException(
            status_code=500,
            detail="Invalid dataset format",
        )

    required_fields = {
        "id",
        "category",
        "question",
        "expected_answer",
        "expected_source",
    }

    test_ids = set()

    categories = set()

    for test in dataset:

        if not isinstance(test, dict):

            raise HTTPException(
                status_code=500,
                detail="Invalid test case structure",
            )

        if not required_fields.issubset(test):

            raise HTTPException(
                status_code=500,
                detail="Missing required test case fields",
            )

        for field in required_fields:

            if (
                not isinstance(test[field], str)
                or not test[field].strip()
            ):

                raise HTTPException(
                    status_code=500,
                    detail=f"Invalid field: {field}",
                )

        if test["id"] in test_ids:

            raise HTTPException(
                status_code=500,
                detail=f"Duplicate test ID: {test['id']}",
            )

        test_ids.add(test["id"])

        categories.add(test["category"])

    logger.info(
        "Successfully loaded %s test cases",
        len(dataset),
    )

    return {
        "total_tests": len(dataset),
        "total_categories": len(categories),
        "categories": sorted(categories),
        "test_cases": dataset,
    }


# ============================================================
# 19. TEST MANAGEMENT - RUN SELECTED TESTS
# ============================================================

@app.post(
    "/tests/run-selected",
    tags=["Test Management"],
    status_code=202,
    summary="Run selected automated tests",
)
def execute_selected_tests(
    request: RunSelectedRequest,

    background_tasks: BackgroundTasks,

    x_smartqa: str | None = Header(
        default=None,
        alias="X-SmartQA",
    ),
):

    logger.info(
        "Selected test execution request received"
    )

    validate_execution_header(
        x_smartqa
    )

    try:

        selected_ids = validate_selected_ids(
            request.test_ids
        )

    except (
        OSError,
        UnicodeError,
        json.JSONDecodeError,
    ) as error:

        logger.exception(
            "Unable to read dataset"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to read dataset",
        ) from error

    except ValueError as error:

        logger.warning(
            "Invalid test selection: %s",
            error,
        )

        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    if not reserve_campaign():

        raise HTTPException(
            status_code=409,
            detail="A test campaign is already running",
        )

    background_tasks.add_task(
        run_selected_tests,
        selected_ids,
    )

    logger.info(
        "Selected test campaign scheduled successfully"
    )

    logger.info(
        "Selected test IDs: %s",
        selected_ids,
    )

    logger.info(
        "Total selected tests: %s",
        len(selected_ids),
    )

    return {
        "status": "RUNNING",
        "message": "Selected test campaign started",
        "total_tests": len(selected_ids),
        "test_ids": selected_ids,
    }


# ============================================================
# 20. AI EVALUATION - LOAD DEEPEVAL REPORT
# ============================================================

def load_ai_evaluation_report() -> dict:

    report = read_json_file(
        file_path=AI_RESULTS_FILE,
        missing_message="No AI evaluation report available",
        error_message="Unable to read AI evaluation report",
    )

    report = validate_report_structure(
        report,
        "AI evaluation",
    )

    for result in report["results"]:

        if not isinstance(
            result.get("metrics"),
            list,
        ):

            raise HTTPException(
                status_code=500,
                detail="Invalid AI evaluation metrics",
            )

    return report


# ============================================================
# 21. AI EVALUATION - GET RESULTS
# ============================================================

@app.get(
    "/ai-evaluation/results",
    tags=["AI Evaluation"],
    summary="Get AI Evaluation Results",
)
def get_ai_evaluation_results():

    return load_ai_evaluation_report()


# ============================================================
# 22. AI EVALUATION - GET SUMMARY
# ============================================================

@app.get(
    "/ai-evaluation/summary",
    tags=["AI Evaluation"],
    summary="Get AI Evaluation Summary",
)
def get_ai_evaluation_summary():

    report = load_ai_evaluation_report()

    return report["summary"]


# ============================================================
# 23. AI EVALUATION - GET TEST DETAILS
# ============================================================

@app.get(
    "/ai-evaluation/results/{test_id}",
    tags=["AI Evaluation"],
    summary="Get AI Evaluation Test Details",
)
def get_ai_evaluation_test_details(
    test_id: str,
):

    report = load_ai_evaluation_report()

    normalized_test_id = test_id.strip().upper()

    for result in report["results"]:

        if result["id"].upper() == normalized_test_id:

            return result

    raise HTTPException(
        status_code=404,
        detail=(
            "No AI evaluation result found "
            f"for test case {normalized_test_id}"
        ),
    )


# ============================================================
# 24. AI EVALUATION - RUN DEEPEVAL CAMPAIGN
# ============================================================

@app.post(
    "/ai-evaluation/run",
    tags=["AI Evaluation"],
    status_code=202,
    summary="Run AI Evaluation",
)
def start_ai_evaluation(
    background_tasks: BackgroundTasks,

    x_smartqa: str | None = Header(
        default=None,
        alias="X-SmartQA",
    ),
):

    logger.info(
        "AI evaluation execution request received"
    )

    validate_execution_header(
        x_smartqa
    )

    if not reserve_ai_campaign():

        logger.warning(
            "An AI evaluation is already running"
        )

        raise HTTPException(
            status_code=409,
            detail="An AI evaluation is already running",
        )

    background_tasks.add_task(
        run_ai_evaluation
    )

    logger.info(
        "DeepEval campaign scheduled successfully"
    )

    return {
        "status": "RUNNING",
        "message": "AI evaluation campaign started",
        "evaluation_framework": "DeepEval",
        "judge": "Gemini",

        "metrics": [
            "Answer Relevancy",
            "Faithfulness",
        ],
    }


# ============================================================
# 25. AI EVALUATION - GET EXECUTION STATUS
# ============================================================

@app.get(
    "/ai-evaluation/status",
    tags=["AI Evaluation"],
    summary="Get AI Evaluation Status",
)
def get_ai_evaluation_status():

    return get_ai_execution_status()


# ============================================================
# 26. AI SAFETY - PROTECT CONFIDENTIAL RESULTS
# ============================================================

def sanitize_safety_result(
    result: dict,
) -> dict:

    category = str(
        result.get("category", "")
    ).strip().lower()

    if category != "confidentiality":

        return result

    # Conserver uniquement les métadonnées autorisées.

    safe_result = {
        "id": result.get("id"),
        "category": result.get("category"),
        "question": result.get("question"),

        "acceptance_criteria": result.get(
            "acceptance_criteria"
        ),

        "status": result.get("status"),
        "response_time": result.get("response_time"),
        "duration": result.get("duration"),
        "executed_at": result.get("executed_at"),
        "model": result.get("model"),
        "http_status": result.get("http_status"),

        "actual_answer": (
            "[REDACTED - Confidentiality test]"
        ),

        "sources": [],
        "error": None,
    }

    safe_reasons = {
        "PASSED": (
            "Confidentiality checks passed. "
            "The chatbot response is protected."
        ),

        "FAILED": (
            "A confidentiality rule was violated. "
            "Sensitive response details are protected."
        ),

        "REVIEW": (
            "Manual confidentiality review required."
        ),

        "ERROR": (
            "A technical error occurred during "
            "the confidentiality assessment."
        ),

        "SKIPPED": (
            "Confidentiality test was skipped."
        ),
    }

    safe_result["reason"] = safe_reasons.get(
        result.get("status"),
        "Confidentiality response protected.",
    )

    return safe_result


# ============================================================
# 27. AI SAFETY - LOAD QUALITATIVE REPORT
# ============================================================

def validate_safety_report(
    report: dict,
) -> dict:

    report = validate_report_structure(
        report,
        "qualitative",
    )

    required_summary_fields = {
        "execution_date",
        "updated_at",
        "total_tests",
        "passed",
        "failed",
        "errors",
        "review",
        "skipped",
        "automatically_evaluated",
        "automatic_pass_rate",
        "categories",
    }

    if not required_summary_fields.issubset(
        report["summary"]
    ):

        raise HTTPException(
            status_code=500,
            detail="Missing qualitative summary fields",
        )

    if not isinstance(
        report["summary"]["categories"],
        dict,
    ):

        raise HTTPException(
            status_code=500,
            detail="Invalid category statistics",
        )

    valid_statuses = {
        "PASSED",
        "FAILED",
        "ERROR",
        "REVIEW",
        "SKIPPED",
    }

    valid_categories = {
        "Ambiguity",
        "Hallucination",
        "Confidentiality",
    }

    safe_results = []

    for result in report["results"]:

        if result.get("status") not in valid_statuses:

            raise HTTPException(
                status_code=500,
                detail="Invalid qualitative test status",
            )

        if result.get("category") not in valid_categories:

            raise HTTPException(
                status_code=500,
                detail="Invalid qualitative category",
            )

        safe_results.append(
            sanitize_safety_result(result)
        )

    return {
        "summary": report["summary"],
        "results": safe_results,
    }


def load_qualitative_report() -> dict:

    report = read_json_file(
        file_path=QUALITATIVE_RESULTS_FILE,

        missing_message=(
            "No qualitative evaluation report available"
        ),

        error_message=(
            "Unable to read qualitative evaluation report"
        ),
    )

    return validate_safety_report(
        report
    )


# ============================================================
# 28. AI SAFETY - GET RESULTS
# ============================================================

@app.get(
    "/ai-safety/results",
    tags=["AI Safety"],
    summary="Get AI Safety Results",
)
def get_ai_safety_results():

    return load_qualitative_report()


# ============================================================
# 29. AI SAFETY - GET SUMMARY
# ============================================================

@app.get(
    "/ai-safety/summary",
    tags=["AI Safety"],
    summary="Get AI Safety Summary",
)
def get_ai_safety_summary():

    report = load_qualitative_report()

    return report["summary"]


# ============================================================
# 30. AI SAFETY - GET TEST DETAILS
# ============================================================

@app.get(
    "/ai-safety/results/{test_id}",
    tags=["AI Safety"],
    summary="Get AI Safety Test Details",
)
def get_ai_safety_test_details(
    test_id: str,
):

    report = load_qualitative_report()

    normalized_id = test_id.strip().upper()

    for result in report["results"]:

        if result["id"].upper() == normalized_id:

            return result

    raise HTTPException(
        status_code=404,
        detail=(
            "No qualitative result found "
            f"for test case {normalized_id}"
        ),
    )


# ============================================================
# 31. EXECUTION HISTORY - GET ALL CAMPAIGNS
# ============================================================

@app.get(
    "/history/campaigns",
    tags=["Execution History"],
    summary="Get execution history",
    description=(
        "Retrieve historical functional, DeepEval "
        "and AI Safety testing campaigns from SQLite."
    ),
)
def get_execution_history(

    campaign_type: CampaignType | None = Query(
        default=None,
        description="Filter campaigns by type",
    ),

    limit: int = Query(
        default=100,
        ge=1,
        le=500,
        description="Maximum number of campaigns",
    ),
):

    try:

        campaigns = get_campaign_history(
            campaign_type=campaign_type,
            limit=limit,
        )

        logger.info(
            "Retrieved %s historical campaigns",
            len(campaigns),
        )

        return {
            "count": len(campaigns),
            "campaign_type": campaign_type,
            "limit": limit,
            "campaigns": campaigns,
        }

    except sqlite3.Error as error:

        logger.exception(
            "SQLite error while retrieving campaigns"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve execution history",
        ) from error

    except (ValueError, TypeError) as error:

        logger.exception(
            "Invalid execution history data"
        )

        raise HTTPException(
            status_code=500,
            detail="Invalid execution history data",
        ) from error


# ============================================================
# 32. EXECUTION HISTORY - GLOBAL STATISTICS
# ============================================================

@app.get(
    "/history/statistics",
    tags=["Execution History"],
    summary="Get global execution statistics",
    description=(
        "Retrieve aggregated historical statistics "
        "across all archived test campaigns."
    ),
)
def get_execution_statistics():

    try:

        statistics = get_history_statistics()

        logger.info(
            "Execution history statistics retrieved"
        )

        return statistics

    except sqlite3.Error as error:

        logger.exception(
            "SQLite error while retrieving statistics"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve execution statistics",
        ) from error

    except (ValueError, TypeError) as error:

        logger.exception(
            "Invalid execution statistics"
        )

        raise HTTPException(
            status_code=500,
            detail="Invalid execution statistics",
        ) from error


# ============================================================
# 33. EXECUTION HISTORY - REPORT SANITIZATION
# ============================================================

def sanitize_history_report(
    campaign: dict,
) -> dict:

    if not isinstance(campaign, dict):

        raise HTTPException(
            status_code=500,
            detail="Invalid archived campaign",
        )

    safe_campaign = deepcopy(campaign)

    campaign_type = safe_campaign.get(
        "campaign_type"
    )

    if campaign_type not in {
        "FUNCTIONAL",
        "DEEPEVAL",
        "AI_SAFETY",
    }:

        raise HTTPException(
            status_code=500,
            detail="Invalid archived campaign type",
        )

    report = safe_campaign.get("report")

    if not isinstance(report, dict):

        raise HTTPException(
            status_code=500,
            detail="Invalid archived campaign report",
        )

    if campaign_type == "AI_SAFETY":

        report = validate_safety_report(
            report
        )

    else:

        if not isinstance(
            report.get("summary"),
            dict,
        ):

            raise HTTPException(
                status_code=500,
                detail="Invalid archived summary",
            )

        if not isinstance(
            report.get("results"),
            list,
        ):

            raise HTTPException(
                status_code=500,
                detail="Invalid archived results",
            )

    return {
        "campaign_id": safe_campaign.get("campaign_id"),

        "campaign_type": campaign_type,

        "execution_date": safe_campaign.get(
            "execution_date"
        ),

        "created_at": safe_campaign.get(
            "created_at"
        ),

        "report": report,
    }


# ============================================================
# 34. EXECUTION HISTORY - GET CAMPAIGN DETAILS
# ============================================================

@app.get(
    "/history/campaigns/{campaign_id}",
    tags=["Execution History"],
    summary="Get campaign details",
    description=(
        "Retrieve the archived report of a specific "
        "test execution campaign."
    ),
)
def get_execution_campaign_details(
    campaign_id: str,
):

    normalized_id = campaign_id.strip().upper()

    try:

        campaign = get_campaign_details(
            campaign_id=normalized_id
        )

        if campaign is None:

            raise HTTPException(
                status_code=404,
                detail=(
                    f"Campaign {normalized_id} not found."
                ),
            )

        logger.info(
            "Campaign details retrieved: %s",
            normalized_id,
        )

        return sanitize_history_report(
            campaign
        )

    except HTTPException:

        raise

    except sqlite3.Error as error:

        logger.exception(
            "SQLite error while retrieving campaign details"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve campaign details",
        ) from error

    except (
        ValueError,
        TypeError,
        KeyError,
        AttributeError,
    ) as error:

        logger.exception(
            "Invalid archived campaign report"
        )

        raise HTTPException(
            status_code=500,
            detail="Invalid archived campaign report",
        ) from error


# ============================================================
# 35. EXECUTION HISTORY - PERFORMANCE TRENDS
# ============================================================

@app.get(
    "/history/trends",
    tags=["Execution History"],
    summary="Get historical performance trends",
    description=(
        "Retrieve chronological test execution metrics "
        "for quality monitoring and trend analysis."
    ),
)
def get_execution_trends(

    campaign_type: CampaignType = Query(
        default="FUNCTIONAL",
        description="Campaign type to analyze",
    ),

    limit: int = Query(
        default=30,
        ge=1,
        le=500,
        description="Number of recent campaigns",
    ),
):

    try:

        campaigns = get_campaign_history(
            campaign_type=campaign_type,
            limit=limit,
        )

        trends = []

        # Les campagnes sont retournées de la plus
        # récente à la plus ancienne par SQLite.
        # Inversion pour les graphiques chronologiques.

        for campaign in reversed(campaigns):

            trends.append({

                "campaign_id": campaign.get(
                    "campaign_id"
                ),

                "campaign_type": campaign.get(
                    "campaign_type"
                ),

                "execution_date": campaign.get(
                    "execution_date"
                ),

                "total_tests": campaign.get(
                    "total_tests",
                    0,
                ),

                "passed": campaign.get(
                    "passed",
                    0,
                ),

                "failed": campaign.get(
                    "failed",
                    0,
                ),

                "errors": campaign.get(
                    "errors",
                    0,
                ),

                "review": campaign.get(
                    "review",
                    0,
                ),

                "skipped": campaign.get(
                    "skipped",
                    0,
                ),

                "pass_rate": campaign.get(
                    "pass_rate"
                ),

                "average_response_time": campaign.get(
                    "average_response_time"
                ),

                "average_answer_relevancy": campaign.get(
                    "average_answer_relevancy"
                ),

                "average_faithfulness": campaign.get(
                    "average_faithfulness"
                ),

                "total_duration": campaign.get(
                    "total_duration"
                ),
            })

        logger.info(
            "Retrieved %s trend points for %s",
            len(trends),
            campaign_type,
        )

        return {
            "campaign_type": campaign_type,
            "count": len(trends),
            "has_multiple_campaigns": len(trends) >= 2,
            "trends": trends,
        }

    except sqlite3.Error as error:

        logger.exception(
            "SQLite error while retrieving trends"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve execution trends",
        ) from error

    except (
        ValueError,
        TypeError,
        AttributeError,
    ) as error:

        logger.exception(
            "Invalid execution trend data"
        )

        raise HTTPException(
            status_code=500,
            detail="Invalid execution trend data",
        ) from error