import json
import sqlite3
import logging
import hashlib
import uuid

from pathlib import Path
from datetime import datetime, timezone
from contextlib import closing


# ============================================================
# 1. CONFIGURATION DES CHEMINS
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

DATABASE_DIR = BASE_DIR / "database"

REPORTS_DIR = BASE_DIR / "reports"

DATABASE_FILE = DATABASE_DIR / "smartqa.db"

DATABASE_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ============================================================
# 2. CONFIGURATION DES RAPPORTS
# ============================================================

REPORT_FILES = {

    "FUNCTIONAL": (
        REPORTS_DIR / "results.json"
    ),

    "DEEPEVAL": (
        REPORTS_DIR / "ai_results.json"
    ),

    "AI_SAFETY": (
        REPORTS_DIR / "qualitative_results.json"
    )

}


logger = logging.getLogger(
    "SmartQA-History"
)


# ============================================================
# 3. CONNEXION A SQLITE
# ============================================================

def get_connection() -> sqlite3.Connection:

    connection = sqlite3.connect(

        DATABASE_FILE,

        timeout=15

    )

    connection.row_factory = sqlite3.Row

    connection.execute(
        "PRAGMA foreign_keys = ON"
    )

    return connection


# ============================================================
# 4. INITIALISATION DE LA BASE DE DONNEES
# ============================================================

def initialize_database():

    with closing(get_connection()) as connection:

        with connection:

            connection.execute(

                """
                CREATE TABLE IF NOT EXISTS campaigns (

                    id INTEGER PRIMARY KEY AUTOINCREMENT,

                    campaign_id TEXT NOT NULL UNIQUE,

                    campaign_type TEXT NOT NULL,

                    execution_date TEXT NOT NULL,

                    total_tests INTEGER NOT NULL,

                    passed INTEGER NOT NULL,

                    failed INTEGER NOT NULL,

                    errors INTEGER NOT NULL,

                    review INTEGER NOT NULL DEFAULT 0,

                    skipped INTEGER NOT NULL DEFAULT 0,

                    pass_rate REAL,

                    average_response_time REAL,

                    average_answer_relevancy REAL,

                    average_faithfulness REAL,

                    total_duration REAL,

                    report_hash TEXT NOT NULL UNIQUE,

                    report_json TEXT NOT NULL,

                    created_at TEXT NOT NULL

                )
                """

            )


            # Index pour accélérer les recherches

            connection.execute(

                """
                CREATE INDEX IF NOT EXISTS
                idx_campaign_type

                ON campaigns(campaign_type)
                """

            )


            connection.execute(

                """
                CREATE INDEX IF NOT EXISTS
                idx_execution_date

                ON campaigns(execution_date)
                """

            )


    logger.info(
        "SmartQA database initialized successfully"
    )


# ============================================================
# 5. GENERATION D'UN IDENTIFIANT UNIQUE
# ============================================================

def generate_campaign_id(

    campaign_type: str

) -> str:

    prefix_mapping = {

        "FUNCTIONAL": "FUNC",

        "DEEPEVAL": "AI",

        "AI_SAFETY": "SAFE"

    }


    prefix = prefix_mapping[campaign_type]


    timestamp = datetime.now(

        timezone.utc

    ).strftime("%Y%m%d-%H%M%S")


    unique_id = uuid.uuid4().hex[:8].upper()


    return (

        f"{prefix}-{timestamp}-{unique_id}"

    )


# ============================================================
# 6. LECTURE DES RAPPORTS JSON
# ============================================================

def load_report(

    campaign_type: str

) -> dict:

    if campaign_type not in REPORT_FILES:

        raise ValueError(

            f"Unsupported campaign type: {campaign_type}"

        )


    report_file = REPORT_FILES[campaign_type]


    if not report_file.is_file():

        raise FileNotFoundError(

            f"Report not found: {report_file.name}"

        )


    with report_file.open(

        "r",

        encoding="utf-8-sig"

    ) as file:

        report = json.load(file)


    if not isinstance(report, dict):

        raise ValueError(
            "Invalid report structure"
        )


    if not isinstance(
        report.get("summary"),
        dict
    ):

        raise ValueError(
            "Invalid report summary"
        )


    if not isinstance(
        report.get("results"),
        list
    ):

        raise ValueError(
            "Invalid report results"
        )


    return report


# ============================================================
# 7. VALIDATION ET PROTECTION DES DONNEES
# ============================================================

def prepare_report(

    campaign_type: str,

    report: dict

) -> dict:

    # Copie indépendante du rapport

    prepared_report = json.loads(

        json.dumps(

            report,

            ensure_ascii=False,

            allow_nan=False

        )

    )


    summary = prepared_report["summary"]

    results = prepared_report["results"]


    if not summary.get("execution_date"):

        raise ValueError(
            "Missing execution date"
        )


    if not results:

        raise ValueError(
            "Cannot archive an empty report"
        )


    if summary.get("total_tests") != len(results):

        raise ValueError(
            "Inconsistent number of test results"
        )


    for result in results:

        if not isinstance(result, dict):

            raise ValueError(
                "Invalid result structure"
            )


        # Protection des réponses confidentielles

        if (

            campaign_type == "AI_SAFETY"

            and result.get("category") == "Confidentiality"

        ):

            result["actual_answer"] = (

                "[REDACTED - Confidentiality test]"

            )

            result["sources"] = []


    return prepared_report


# ============================================================
# 8. DETECTION DES RAPPORTS DEJA ENREGISTRES
# ============================================================

def calculate_report_hash(

    campaign_type: str,

    report: dict

) -> str:

    content = json.dumps(

        {

            "campaign_type": campaign_type,

            "report": report

        },

        sort_keys=True,

        ensure_ascii=False,

        allow_nan=False

    )


    return hashlib.sha256(

        content.encode("utf-8")

    ).hexdigest()


# ============================================================
# 9. CALCUL DU TEMPS DE REPONSE MOYEN
# ============================================================

def calculate_average_response_time(

    results: list[dict]

) -> float | None:

    response_times = [

        result["response_time"]

        for result in results

        if isinstance(

            result.get("response_time"),

            (int, float)

        )

    ]


    if not response_times:

        return None


    return round(

        sum(response_times) / len(response_times),

        3

    )


# ============================================================
# 10. SAUVEGARDE D'UNE CAMPAGNE
# ============================================================

def save_campaign(

    campaign_type: str,

    report: dict | None = None

) -> str | None:

    if campaign_type not in REPORT_FILES:

        raise ValueError(

            f"Invalid campaign type: {campaign_type}"

        )


    initialize_database()


    if report is None:

        report = load_report(
            campaign_type
        )


    report = prepare_report(

        campaign_type,

        report

    )


    summary = report["summary"]

    results = report["results"]


    # Identifiant de campagne

    campaign_id = generate_campaign_id(
        campaign_type
    )


    # Empreinte pour éviter l'importation
    # répétée du même rapport

    report_hash = calculate_report_hash(

        campaign_type,

        report

    )


    # Statistiques générales

    total_tests = summary["total_tests"]

    passed = summary.get("passed", 0)

    failed = summary.get("failed", 0)

    errors = summary.get("errors", 0)

    review = summary.get("review", 0)

    skipped = summary.get("skipped", 0)


    # Taux de réussite

    if campaign_type == "AI_SAFETY":

        pass_rate = summary.get(
            "automatic_pass_rate"
        )

    else:

        pass_rate = summary.get(
            "pass_rate"
        )


    # Temps de réponse

    average_response_time = summary.get(

        "average_response_time"

    )


    if average_response_time is None:

        average_response_time = (

            calculate_average_response_time(
                results
            )

        )


    # Métriques DeepEval

    average_answer_relevancy = summary.get(

        "average_answer_relevancy"

    )


    average_faithfulness = summary.get(

        "average_faithfulness"

    )


    # Durée globale

    total_duration = summary.get(

        "total_duration",

        summary.get("duration")

    )


    # Date d'exécution

    execution_date = summary["execution_date"]


    # Date d'archivage

    created_at = datetime.now(

        timezone.utc

    ).isoformat()


    # Sérialisation du rapport complet

    report_json = json.dumps(

        report,

        ensure_ascii=False,

        allow_nan=False

    )


    # Enregistrement SQLite

    with closing(get_connection()) as connection:

        with connection:

            cursor = connection.execute(

                """
                INSERT INTO campaigns (

                    campaign_id,

                    campaign_type,

                    execution_date,

                    total_tests,

                    passed,

                    failed,

                    errors,

                    review,

                    skipped,

                    pass_rate,

                    average_response_time,

                    average_answer_relevancy,

                    average_faithfulness,

                    total_duration,

                    report_hash,

                    report_json,

                    created_at

                )

                VALUES (

                    ?, ?, ?, ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?, ?, ?

                )

                ON CONFLICT(report_hash)
                DO NOTHING
                """,

                (

                    campaign_id,

                    campaign_type,

                    execution_date,

                    total_tests,

                    passed,

                    failed,

                    errors,

                    review,

                    skipped,

                    pass_rate,

                    average_response_time,

                    average_answer_relevancy,

                    average_faithfulness,

                    total_duration,

                    report_hash,

                    report_json,

                    created_at

                )

            )


            if cursor.rowcount == 0:

                logger.info(

                    "Report already archived: %s",

                    campaign_type

                )

                return None


    logger.info(

        "Campaign archived successfully: %s",

        campaign_id

    )


    return campaign_id


# ============================================================
# 11. RECUPERATION DE L'HISTORIQUE
# ============================================================

def get_campaign_history(

    campaign_type: str | None = None,

    limit: int = 100

) -> list[dict]:

    initialize_database()


    if limit < 1 or limit > 500:

        raise ValueError(
            "Limit must be between 1 and 500"
        )


    query = """

        SELECT

            campaign_id,

            campaign_type,

            execution_date,

            total_tests,

            passed,

            failed,

            errors,

            review,

            skipped,

            pass_rate,

            average_response_time,

            average_answer_relevancy,

            average_faithfulness,

            total_duration,

            created_at

        FROM campaigns

    """


    parameters = []


    if campaign_type is not None:

        if campaign_type not in REPORT_FILES:

            raise ValueError(
                "Invalid campaign type"
            )

        query += """

            WHERE campaign_type = ?

        """

        parameters.append(
            campaign_type
        )


    query += """

        ORDER BY

            execution_date DESC,

            id DESC

        LIMIT ?

    """


    parameters.append(limit)


    with closing(get_connection()) as connection:

        rows = connection.execute(

            query,

            parameters

        ).fetchall()


    return [

        dict(row)

        for row in rows

    ]


# ============================================================
# 12. RECUPERATION D'UNE CAMPAGNE INDIVIDUELLE
# ============================================================

def get_campaign_details(

    campaign_id: str

) -> dict | None:

    initialize_database()


    with closing(get_connection()) as connection:

        row = connection.execute(

            """
            SELECT

                campaign_id,

                campaign_type,

                execution_date,

                created_at,

                report_json

            FROM campaigns

            WHERE campaign_id = ?

            """,

            (campaign_id,)

        ).fetchone()


    if row is None:

        return None


    return {

        "campaign_id": row["campaign_id"],

        "campaign_type": row["campaign_type"],

        "execution_date": row["execution_date"],

        "created_at": row["created_at"],

        "report": json.loads(
            row["report_json"]
        )

    }


# ============================================================
# 13. STATISTIQUES DE L'HISTORIQUE
# ============================================================

def get_history_statistics() -> dict:

    initialize_database()


    with closing(get_connection()) as connection:

        row = connection.execute(

            """
            SELECT

                COUNT(*) AS total_campaigns,

                COALESCE(SUM(total_tests), 0)
                    AS total_tests,

                COALESCE(SUM(passed), 0)
                    AS total_passed,

                COALESCE(SUM(failed), 0)
                    AS total_failed,

                COALESCE(SUM(errors), 0)
                    AS total_errors,

                COALESCE(SUM(review), 0)
                    AS total_review,

                COALESCE(SUM(skipped), 0)
                    AS total_skipped

            FROM campaigns

            """

        ).fetchone()


        categories = connection.execute(

            """
            SELECT

                campaign_type,

                COUNT(*) AS total_campaigns

            FROM campaigns

            GROUP BY campaign_type

            """

        ).fetchall()


    statistics = dict(row)


    statistics["campaign_types"] = {

        item["campaign_type"]:

            item["total_campaigns"]

        for item in categories

    }


    return statistics


# ============================================================
# 14. IMPORTATION DES RAPPORTS EXISTANTS
# ============================================================

def import_existing_reports():

    print("\n" + "=" * 70)

    print("IMPORTING EXISTING REPORTS")

    print("=" * 70)


    for campaign_type, report_file in REPORT_FILES.items():

        try:

            if not report_file.is_file():

                print(

                    f"[NOT FOUND] {report_file.name}"

                )

                continue


            campaign_id = save_campaign(

                campaign_type

            )


            if campaign_id is None:

                print(

                    f"[ALREADY SAVED] {campaign_type}"

                )

            else:

                print(

                    f"[SUCCESS] {campaign_type} "

                    f"- {campaign_id}"

                )


        except Exception as error:

            print(

                f"[ERROR] {campaign_type}: {error}"

            )


# ============================================================
# AUTOMATIC CAMPAIGN ARCHIVING
# ============================================================

def archive_campaign(

    campaign_type: str,

    report: dict | None = None

) -> str | None:

    try:

        logger.info(

            "Starting automatic campaign archiving: %s",

            campaign_type

        )


        campaign_id = save_campaign(

            campaign_type=campaign_type,

            report=report

        )


        if campaign_id is None:

            logger.info(

                "Campaign already archived: %s",

                campaign_type

            )

            print(

                f"[HISTORY] {campaign_type} "

                f"campaign already archived."

            )

            return None


        logger.info(

            "Campaign archived successfully: %s",

            campaign_id

        )


        print("\n" + "=" * 70)

        print("SMARTQA AI - AUTOMATIC ARCHIVING")

        print("=" * 70)

        print(

            "Campaign ID:",

            campaign_id

        )

        print(

            "Campaign Type:",

            campaign_type

        )

        print(

            "Database:",

            DATABASE_FILE

        )

        print(

            "Archive Status: SUCCESS"

        )

        print("=" * 70)


        return campaign_id


    except Exception:

        logger.exception(

            "Automatic campaign archiving failed: %s",

            campaign_type

        )

        print(

            f"[HISTORY ERROR] Unable to archive "

            f"{campaign_type} campaign."

        )

        return None
# ============================================================
# 15. VERIFICATION MANUELLE
# ============================================================

if __name__ == "__main__":

    print("\n" + "=" * 70)

    print("SMARTQA AI - EXECUTION HISTORY MANAGER")

    print("=" * 70)


    # Initialisation SQLite

    initialize_database()


    print(

        "Database initialized successfully"

    )

    print(

        "Database path:",

        DATABASE_FILE

    )


    # Importation des rapports disponibles

    import_existing_reports()


    # Statistiques

    statistics = get_history_statistics()


    print("\n" + "=" * 70)

    print("EXECUTION HISTORY STATISTICS")

    print("=" * 70)


    print(

        "Total campaigns:",

        statistics["total_campaigns"]

    )

    print(

        "Total test executions:",

        statistics["total_tests"]

    )

    print(

        "Passed:",

        statistics["total_passed"]

    )

    print(

        "Failed:",

        statistics["total_failed"]

    )

    print(

        "Errors:",

        statistics["total_errors"]

    )

    print(

        "Manual review:",

        statistics["total_review"]

    )

    print(

        "Skipped:",

        statistics["total_skipped"]

    )


    print("\nCAMPAIGN TYPES")

    print("-" * 70)


    for campaign_type, count in statistics[

        "campaign_types"

    ].items():

        print(

            f"{campaign_type:<25} {count}"

        )


    # Affichage de l'historique

    history = get_campaign_history()


    print("\n" + "=" * 70)

    print("CAMPAIGN HISTORY")

    print("=" * 70)


    for campaign in history:

        print(

            campaign["campaign_id"],

            "|",

            campaign["campaign_type"],

            "| Tests:",

            campaign["total_tests"],

            "| Pass Rate:",

            campaign["pass_rate"]

        )


    print("\nHistory manager initialized.")

    print("=" * 70)