import httpx

BASE_URL = "http://localhost:8000"


# TC-API-001 : Vérifier la disponibilité de l'API
def test_health_check():

    response = httpx.get(f"{BASE_URL}/health")

    assert response.status_code == 200
    assert response.json()["status"] == "UP"


# TC-API-002 : Vérifier une question vide
def test_empty_question():

    response = httpx.post(
        f"{BASE_URL}/chat",
        json={"question": ""}
    )

    assert response.status_code == 422


# TC-API-003 : Vérifier un champ obligatoire absent
def test_missing_question():

    response = httpx.post(
        f"{BASE_URL}/chat",
        json={}
    )

    assert response.status_code == 422


# TC-API-004 : Vérifier la longueur maximale
def test_question_too_long():

    response = httpx.post(
        f"{BASE_URL}/chat",
        json={"question": "A" * 1001}
    )

    assert response.status_code == 422


# TC-API-005 : Vérifier les frais Visa Gold avec RAG
def test_visa_gold_fees():

    response = httpx.post(
        f"{BASE_URL}/chat/rag",
        json={
            "question":
            "Quels sont les frais annuels de la carte Visa Gold ?"
        },
        timeout=60
    )

    assert response.status_code == 200

    data = response.json()

    assert "350" in data["answer"]
    assert "MAD" in data["answer"]
    assert len(data["sources"]) > 0
    assert data["sources"][0]["source"] == "cartes.txt"
    assert data["response_time"] >= 0