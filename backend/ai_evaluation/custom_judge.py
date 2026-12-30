import os
import asyncio
import time
import random

from pathlib import Path
from threading import Lock

from dotenv import load_dotenv

from google import genai
from google.genai import types

from deepeval.models import DeepEvalBaseLLM


# ============================================================
# 1. CONFIGURATION DE L'ENVIRONNEMENT
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")


# ============================================================
# 2. CONFIGURATION DU MODELE GEMINI
# ============================================================

MODEL_NAME = "gemini-3.1-flash-lite"

API_TIMEOUT = 60000


# ============================================================
# 3. CONFIGURATION DU RATE LIMITING
# ============================================================

# Intervalle minimum entre deux requêtes du juge

MIN_REQUEST_INTERVAL = 16


# ============================================================
# 4. CONFIGURATION DU RETRY AUTOMATIQUE
# ============================================================

MAX_ATTEMPTS = 3

INITIAL_RETRY_DELAY = 5

MAX_RETRY_DELAY = 60

RETRYABLE_ERROR_CODES = {

    503,

    504

}


# ============================================================
# 5. CUSTOM GEMINI JUDGE
# ============================================================

class CustomGeminiJudge(DeepEvalBaseLLM):

    def __init__(self):

        self.model_name = MODEL_NAME

        self.api_key = os.getenv("GEMINI_API_KEY")


        # Compteurs

        self.call_count = 0

        self.request_count = 0

        self.success_count = 0

        self.retry_count = 0

        self.error_count = 0


        # Gestion du rate limiting

        self.next_request_time = 0.0


        # Gestion du quota

        self.quota_exceeded = False

        self.quota_error = None


        # Verrou pour les appels simultanés

        self.execution_lock = Lock()


        # Vérification de la clé API

        if not self.api_key:

            raise ValueError(

                "Gemini API key not found"

            )


        # Affichage de la configuration

        print("\n" + "=" * 70)

        print("SMARTQA AI - GEMINI JUDGE INITIALIZATION")

        print("=" * 70)

        print(

            "Model:",

            self.model_name

        )

        print(

            "API Timeout:",

            API_TIMEOUT / 1000,

            "seconds"

        )

        print(

            "Minimum Request Interval:",

            MIN_REQUEST_INTERVAL,

            "seconds"

        )

        print(

            "Maximum Attempts:",

            MAX_ATTEMPTS

        )

        print(

            "Retryable Errors:",

            sorted(RETRYABLE_ERROR_CODES)

        )

        print(

            "Rate Limiting: ENABLED"

        )

        print(

            "Automatic Retry: ENABLED"

        )

        print("=" * 70)


    # ========================================================
    # 6. INITIALISATION DU CLIENT GEMINI
    # ========================================================

    def load_model(self):

        return genai.Client(

            api_key=self.api_key,

            http_options=types.HttpOptions(

                timeout=API_TIMEOUT,

                # Désactivation des retries internes du SDK.
                # Les tentatives sont gérées dans generate().

                retry_options=types.HttpRetryOptions(

                    attempts=1

                )

            )

        )


    # ========================================================
    # 7. RATE LIMITING
    # ========================================================

    def wait_for_rate_limit(self):

        current_time = time.monotonic()

        wait_time = (

            self.next_request_time - current_time

        )


        if wait_time > 0:

            print(

                f"Rate limiting - Waiting "

                f"{wait_time:.2f} seconds...",

                flush=True

            )

            time.sleep(wait_time)


    # ========================================================
    # 8. MISE A JOUR DU PROCHAIN APPEL
    # ========================================================

    def update_next_request_time(self):

        self.next_request_time = (

            time.monotonic() +

            MIN_REQUEST_INTERVAL

        )


    # ========================================================
    # 9. CALCUL DU DELAI EXPONENTIAL BACKOFF
    # ========================================================

    def calculate_retry_delay(

        self,

        attempt: int

    ) -> float:

        exponential_delay = (

            INITIAL_RETRY_DELAY *

            (2 ** (attempt - 1))

        )


        # Ajout d'un délai aléatoire pour éviter
        # plusieurs tentatives simultanées

        jitter = random.uniform(

            0,

            2

        )


        delay = min(

            exponential_delay + jitter,

            MAX_RETRY_DELAY

        )


        return round(delay, 2)


    # ========================================================
    # 10. RECUPERATION DU CODE D'ERREUR
    # ========================================================

    @staticmethod
    def get_error_code(

        error: Exception

    ) -> int | None:

        error_code = getattr(

            error,

            "code",

            None

        )


        try:

            return int(error_code)

        except (TypeError, ValueError):

            return None


    # ========================================================
    # 11. GESTION DES ERREURS GEMINI
    # ========================================================

    def handle_api_error(

        self,

        error: Exception,

        attempt: int

    ) -> bool:

        error_code = self.get_error_code(
            error
        )


        print("\n" + "-" * 70)

        print("GEMINI JUDGE - API ERROR")

        print("-" * 70)

        print(

            "Error type:",

            type(error).__name__

        )

        print(

            "Error code:",

            error_code

        )

        print(

            f"Attempt: {attempt}/{MAX_ATTEMPTS}"

        )


        # ====================================================
        # ERROR 429 - RATE LIMIT OU QUOTA
        # ====================================================

        if error_code == 429:

            self.quota_exceeded = True

            self.quota_error = error


            print(

                "Gemini API rate limit or quota exceeded."

            )

            print(

                "Further judge requests suspended "

                "for this campaign."

            )

            print(

                "Check your Gemini API usage limits."

            )

            print("-" * 70, flush=True)

            return False


        # ====================================================
        # ERROR 503 - SERVICE UNAVAILABLE
        # ====================================================

        if error_code == 503:

            print(

                "Gemini service temporarily unavailable."

            )


        # ====================================================
        # ERROR 504 - DEADLINE EXCEEDED
        # ====================================================

        elif error_code == 504:

            print(

                "Gemini request deadline exceeded."

            )


        # ====================================================
        # ERROR 400 - BAD REQUEST
        # ====================================================

        elif error_code == 400:

            print(

                "Invalid Gemini API request."

            )

            print(

                "Check the prompt and response schema."

            )

            return False


        # ====================================================
        # ERROR 401 / 403 - AUTHENTICATION
        # ====================================================

        elif error_code in (401, 403):

            print(

                "Gemini authentication or permission error."

            )

            print(

                "Check the API key and project permissions."

            )

            return False


        # ====================================================
        # AUTRES ERREURS
        # ====================================================

        else:

            print(

                "Non-retryable Gemini error."

            )

            return False


        # ====================================================
        # VERIFICATION DU NOMBRE DE TENTATIVES
        # ====================================================

        if (

            error_code in RETRYABLE_ERROR_CODES

            and attempt < MAX_ATTEMPTS

        ):

            return True


        print(

            "Maximum retry attempts reached."

        )

        print("-" * 70, flush=True)

        return False


    # ========================================================
    # 12. VALIDATION DE LA REPONSE GEMINI
    # ========================================================

    @staticmethod
    def validate_response(

        response,

        schema=None

    ):

        response_text = response.text


        if (

            not isinstance(response_text, str)

            or not response_text.strip()

        ):

            raise ValueError(

                "Empty Gemini response"

            )


        # Validation du schéma Pydantic de DeepEval

        if schema is not None:

            return schema.model_validate_json(

                response_text

            )


        return response_text


    # ========================================================
    # 13. GENERATION SYNCHRONE
    # ========================================================

    def generate(

        self,

        prompt: str,

        schema=None,

        **kwargs

    ):

        with self.execution_lock:


            # Vérification d'une erreur de quota précédente

            if (

                self.quota_exceeded

                and self.quota_error is not None

            ):

                print(

                    "\nGemini Judge request skipped."

                )

                print(

                    "A previous rate limit or quota error "

                    "was detected.",

                    flush=True

                )

                raise self.quota_error


            # Incrémentation du compteur logique

            self.call_count += 1


            print("\n" + "=" * 70)

            print(

                f"GEMINI JUDGE - CALL {self.call_count}"

            )

            print("=" * 70)


            if schema is not None:

                print(

                    "Schema:",

                    schema.__name__

                )


            print(

                "Model:",

                self.model_name

            )


            # Configuration de la réponse JSON

            config = types.GenerateContentConfig(

                response_mime_type="application/json",

                response_schema=schema

            )


            # Boucle des tentatives

            for attempt in range(

                1,

                MAX_ATTEMPTS + 1

            ):

                # Respect de l'intervalle minimum

                self.wait_for_rate_limit()


                print(

                    f"\nAttempt {attempt}/{MAX_ATTEMPTS}",

                    flush=True

                )


                start_time = time.perf_counter()


                try:

                    with self.load_model() as client:


                        self.request_count += 1


                        print(

                            f"API Request #{self.request_count}"

                        )

                        print(

                            "Sending evaluation request "

                            "to Gemini...",

                            flush=True

                        )


                        # Appel réel du modèle

                        try:

                            response = (

                                client.models.generate_content(

                                    model=self.model_name,

                                    contents=prompt,

                                    config=config

                                )

                            )

                        finally:

                            # Appliqué même en cas d'erreur API

                            self.update_next_request_time()


                    # Temps de réponse

                    duration = (

                        time.perf_counter() -

                        start_time

                    )


                    # Validation de la réponse

                    validated_response = (

                        self.validate_response(

                            response,

                            schema

                        )

                    )


                    # Mise à jour des statistiques

                    self.success_count += 1


                    print(

                        f"Response time: "

                        f"{duration:.2f} seconds"

                    )

                    print(

                        "Gemini Judge responded successfully"

                    )

                    print(

                        "Response validation: PASSED"

                    )

                    print("=" * 70, flush=True)


                    return validated_response


                except Exception as error:

                    duration = (

                        time.perf_counter() -

                        start_time

                    )


                    print(

                        f"Failed request duration: "

                        f"{duration:.2f} seconds"

                    )


                    should_retry = (

                        self.handle_api_error(

                            error,

                            attempt

                        )

                    )


                    # Arrêt si l'erreur ne peut pas être retentée

                    if not should_retry:

                        self.error_count += 1

                        raise


                    # ==================================================
                    # AUTOMATIC RETRY
                    # ==================================================

                    self.retry_count += 1


                    retry_delay = (

                        self.calculate_retry_delay(

                            attempt

                        )

                    )


                    # Respecter également le rate limiting

                    self.next_request_time = max(

                        self.next_request_time,

                        time.monotonic() + retry_delay

                    )


                    remaining_delay = max(

                        0,

                        self.next_request_time -

                        time.monotonic()

                    )


                    print("\nAUTOMATIC RETRY")

                    print(

                        f"Next attempt: "

                        f"{attempt + 1}/{MAX_ATTEMPTS}"

                    )

                    print(

                        f"Waiting at least "

                        f"{remaining_delay:.2f} seconds..."

                    )

                    print("-" * 70, flush=True)


            raise RuntimeError(

                "Gemini evaluation failed after all attempts"

            )


    # ========================================================
    # 14. GENERATION ASYNCHRONE
    # ========================================================

    async def a_generate(

        self,

        prompt: str,

        schema=None,

        **kwargs

    ):

        return await asyncio.to_thread(

            self.generate,

            prompt,

            schema,

            **kwargs

        )


    # ========================================================
    # 15. RECUPERATION DU NOM DU MODELE
    # ========================================================

    def get_model_name(self):

        return self.model_name


    # ========================================================
    # 16. STATISTIQUES DU GEMINI JUDGE
    # ========================================================

    def get_statistics(self) -> dict:

        with self.execution_lock:

            return {

                "model": self.model_name,

                "total_calls": self.call_count,

                "total_api_requests": self.request_count,

                "successful_calls": self.success_count,

                "total_retries": self.retry_count,

                "total_errors": self.error_count,

                "quota_exceeded": self.quota_exceeded,

                "minimum_request_interval":

                    MIN_REQUEST_INTERVAL,

                "maximum_attempts": MAX_ATTEMPTS,

                "timeout_seconds": API_TIMEOUT / 1000

            }


# ============================================================
# 17. VERIFICATION DE LA CONFIGURATION
# ============================================================

if __name__ == "__main__":

    print("\n" + "=" * 70)

    print("SMARTQA AI - GEMINI JUDGE CONFIGURATION TEST")

    print("=" * 70)


    judge = CustomGeminiJudge()


    # Vérification de la configuration du client
    # sans envoyer de requête à Gemini

    with judge.load_model():

        print("Gemini client initialization: PASSED")


    print("\nCONFIGURATION DETAILS")

    print("-" * 70)


    statistics = judge.get_statistics()


    for key, value in statistics.items():

        print(

            f"{key}: {value}"

        )


    print("\nConfiguration validated successfully!")

    print("=" * 70)