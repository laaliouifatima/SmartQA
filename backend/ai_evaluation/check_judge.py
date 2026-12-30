import os
import time
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.genai import types
from google.genai import errors

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError("API key not found")

client = genai.Client(
    api_key=API_KEY,
    http_options=types.HttpOptions(
        timeout=30000
    )
)

print("Starting Gemini Judge Test...")

start = time.perf_counter()

try:

    response = client.models.generate_content(
        model="gemini-3.1-flash-lite",
        contents="""
        Evaluate the relevance of this answer.

        Question:
        Quels sont les frais annuels de la carte Visa Gold ?

        Answer:
        Les frais annuels sont de 350 MAD.

        Return a score between 0 and 1
        and a short explanation.
        """,
        config=types.GenerateContentConfig(
            response_mime_type="application/json"
        )
    )

    print("Gemini Judge Response:")
    print(response.text)

except errors.APIError as e:

    print("API Error Code:", e.code)
    print("API Error Status:", e.status)

except Exception as e:

    print("Error type:", type(e).__name__)

finally:

    duration = time.perf_counter() - start

    print("Duration:", round(duration, 3), "seconds")