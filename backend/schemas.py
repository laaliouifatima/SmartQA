from pydantic import BaseModel, Field, ConfigDict


# ============================================================
# 1. CHAT REQUEST
# ============================================================

class ChatRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True
    )

    question: str = Field(
        min_length=1,
        max_length=1000
    )


# ============================================================
# 2. CHAT RESPONSE WITHOUT RAG
# ============================================================

class ChatResponse(BaseModel):

    question: str

    answer: str

    model: str


# ============================================================
# 3. DOCUMENT SOURCE
# ============================================================

class SourceResponse(BaseModel):

    source: str

    score: float


# ============================================================
# 4. RAG RESPONSE WITH PERFORMANCE METRICS
# ============================================================

class RAGResponse(BaseModel):

    question: str

    answer: str

    model: str

    sources: list[SourceResponse]

    initialization_time: float = Field(ge=0)

    retrieval_time: float = Field(ge=0)

    context_time: float = Field(ge=0)

    generation_time: float = Field(ge=0)

    total_time: float = Field(ge=0)

    response_time: float = Field(ge=0)