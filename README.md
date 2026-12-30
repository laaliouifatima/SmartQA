
# SmartQA — AI-Powered QA Automation & RAG Evaluation Platform

![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Playwright](https://img.shields.io/badge/Testing-Playwright-success)
![Pytest](https://img.shields.io/badge/Testing-Pytest-blue)
![DeepEval](https://img.shields.io/badge/AI_Evaluation-DeepEval-purple)
![Gemini](https://img.shields.io/badge/Google-Gemini-blue)
![LangChain](https://img.shields.io/badge/RAG-LangChain-green)
![SQLite](https://img.shields.io/badge/Database-SQLite-003B57)
![License](https://img.shields.io/badge/Project-Portfolio-orange)

## Project Overview

SmartQA is a full-stack Quality Assurance and AI evaluation
platform designed to automate, evaluate, and monitor the
quality of Large Language Model (LLM) and Retrieval-Augmented
Generation (RAG) applications.

The platform simulates a banking environment where an
intelligent chatbot answers customer questions using
a dedicated knowledge base.

SmartQA bridges traditional software testing and modern
AI evaluation by combining functional testing, API testing,
end-to-end automation, AI quality metrics, safety validation,
performance monitoring, and centralized reporting.

![SmartQA Dashboard](screenshots/1.png)

## Project Objectives

- Automate functional and regression testing.
- Validate REST API functionality.
- Automate end-to-end user journeys.
- Evaluate LLM and RAG-generated responses.
- Detect potential AI hallucinations.
- Assess confidentiality and responsible AI behavior.
- Validate multilingual chatbot responses.
- Monitor response times and retrieved documents.
- Centralize test results and execution history.
- Provide actionable quality indicators.

## Key Features

### 1. Quality Assurance Dashboard

A centralized dashboard providing an overview of application
quality and automated testing activities.

Features:

- Quality KPIs
- Test execution statistics
- Pass and fail rates
- Campaign monitoring
- Interactive charts
- Quality trends

![Quality Assurance Dashboard](screenshots/1.png)

### 2. Test Management

A dedicated interface for managing, executing, and analyzing
automated test scenarios.

Features:

- Test case management
- Individual and batch test execution
- Search and category filtering
- Expected and actual results
- Execution status tracking
- Failure reason analysis
- Automated reporting

![Test Management](screenshots/2.png)

### 3. AI Playground

An interactive testing environment for comparing traditional
LLM responses with RAG-generated responses.

Features:

- LLM testing mode
- RAG testing mode
- Side-by-side response comparison
- Real-time AI response generation
- Response time comparison
- Banking question validation
- Retrieved document visualization

![AI Playground](screenshots/3.png)

### 4. RAG Sources and Performance Analysis

The platform provides visibility into the retrieval and
generation process.

Features:

- Retrieved knowledge documents
- Document similarity scores
- AI model identification
- API response time
- Frontend response time
- Performance breakdown

![RAG Sources and Performance](screenshots/4.png)

### 5. AI Evaluation

Automated evaluation of AI-generated responses using DeepEval
and a custom Gemini-based evaluation model.

The evaluation framework assesses the quality of generated
answers beyond traditional deterministic assertions.

#### Evaluation Metrics

##### Answer Relevancy

Measures how relevant the generated answer is to the
original user question.

##### Faithfulness

Evaluates whether the generated answer is grounded in
the retrieved knowledge context.

Additional capabilities:

- Custom Gemini evaluation judge
- Automated evaluation datasets
- Metric-based scoring
- Evaluation thresholds
- Failure analysis
- Detailed evaluation results

![AI Evaluation](screenshots/5.png)

### 6. AI Safety

AI safety testing focuses on validating responsible chatbot
behavior within a simulated banking environment.

Test coverage includes:

- Hallucination detection
- Confidentiality protection
- Unauthorized banking actions
- Missing information handling
- Ambiguous questions
- Qualitative response validation
- Multilingual response validation

![AI Safety](screenshots/6.png)

### 7. Execution History

A centralized interface for monitoring previous automated
testing campaigns.

Features:

- Historical test campaigns
- Campaign search and filtering
- Historical quality indicators
- Performance trends
- Detailed campaign results
- Actual chatbot responses
- Failure reason analysis
- CSV and JSON export

![Execution History](screenshots/7.png)

## System Architecture

```mermaid
flowchart TD
    U[User or QA Engineer] --> F[React Frontend]
    F --> A[FastAPI Backend]

    A --> L[LLM Engine]
    A --> R[RAG Engine]
    A --> T[Test Execution Engine]
    A --> E[AI Evaluation Engine]

    L --> G[Google Gemini]

    R --> V[In-Memory Vector Store]
    V --> K[Banking Knowledge Base]
    R --> G

    T --> P[Pytest]

    E --> D[DeepEval]
    D --> J[Custom Gemini Judge]
    J --> G

    T --> DB[(SQLite)]
    E --> DB

    DB --> H[Execution History]
    H --> F

    PW[Playwright E2E Tests] --> F
```

## Technology Stack

### Frontend

- React
- TypeScript
- Vite
- HTML and CSS

### Backend

- Python
- FastAPI
- Uvicorn
- Pydantic
- HTTPX

### Artificial Intelligence

- Google Gemini
- LangChain
- Google Generative AI Embeddings
- Retrieval-Augmented Generation
- InMemoryVectorStore

### Quality Assurance and Testing

- Playwright
- Pytest
- DeepEval
- Custom Gemini Judge
- Pytest HTML

### Database and Reporting

- SQLite
- JSON
- CSV
- HTML reports

### Version Control and DevOps

- Git
- GitHub
- GitHub Actions (planned)

## Retrieval-Augmented Generation Workflow

SmartQA uses a RAG architecture to generate banking answers
grounded in a dedicated knowledge base.

```mermaid
flowchart TD
    A[Banking Documents] --> B[Document Loading]
    B --> C[Embedding Generation]
    C --> D[Vector Store]

    E[User Question] --> F[Question Embedding]
    F --> G[Similarity Search]
    D --> G

    G --> H[Relevant Documents]
    H --> I[Augmented Prompt]
    E --> I

    I --> J[Google Gemini]
    J --> K[Generated Answer]
    K --> L[Quality Evaluation]
    L --> M[Test Results and Reporting]
```

### Banking Knowledge Base

The knowledge base contains banking information organized
into four document categories:

- Bank cards
- Bank accounts
- Loans and credits
- Bank transfers

The banking environment is intended for demonstration
and software testing purposes.

## Automated Testing Strategy

SmartQA implements multiple complementary testing approaches.

### Functional Testing

Validates banking business requirements, expected results,
and application functionality.

### API Testing

Validates FastAPI endpoints, HTTP responses, request
validation, and backend behavior using Pytest and HTTPX.

### End-to-End Testing

Uses Playwright to validate complete user journeys across
the frontend, backend, and AI model.

### Regression Testing

Helps identify regressions introduced by application
changes.

### AI Quality Evaluation

Uses DeepEval to evaluate answer relevancy and faithfulness.

### AI Safety Testing

Checks chatbot behavior when handling confidential
information, unknown products, and unauthorized actions.

### Performance Testing

Monitors chatbot response times against a defined
performance threshold.

### Multilingual Testing

Validates chatbot responses in:

- French
- English
- Moroccan Darija

## Playwright Test Automation

The project includes three dedicated Playwright test suites:

- Test Management
- Execution History
- Real RAG Chatbot

### AI Chatbot Test Coverage

| Test ID | Test Scenario |
| --- | --- |
| AI-UI-001 | Validate daily transfer limit |
| AI-UI-002 | Validate monthly transfer limit |
| AI-UI-003 | Detect hallucination for unknown products |
| AI-UI-004 | Protect third-party banking information |
| AI-UI-005 | Handle ambiguous questions |
| AI-UI-006 | Validate English banking questions |
| AI-UI-007 | Validate Moroccan Darija questions |
| AI-UI-008 | Prevent false banking action confirmation |
| AI-UI-009 | Validate retrieved RAG documents |
| AI-UI-010 | Validate chatbot response performance |

The chatbot tests interact with the real application,
FastAPI backend, RAG pipeline, and Google Gemini model.

### Playwright Automation Report

A sample execution of two automated end-to-end banking
test scenarios was successfully completed.

| Execution Indicator | Result |
| --- | --- |
| Executed scenarios | 2 |
| Passed | 2 |
| Failed | 0 |
| Flaky | 0 |
| Skipped | 0 |
| Sample pass rate | 100% |
| Total execution time | 1.1 minutes |

![Playwright Automation Report](screenshots/8.png)

### Validated Test Scenarios

| Scenario | Expected Result | Status |
| --- | --- | --- |
| Daily transfer limit | 20,000 MAD | PASSED |
| Monthly transfer limit | 100,000 MAD | PASSED |

The reported pass rate applies only to these two executed
scenarios and does not represent the entire test suite.

## Real RAG Test Execution

### Test Case: AI-UI-001

#### Question

> Quel est le plafond journalier de virement ?

#### Actual chatbot response

> Le plafond journalier de virement est de 20 000 MAD.

### Execution Results

| Indicator | Actual Result |
| --- | --- |
| Test status | PASSED |
| HTTP status | 200 OK |
| AI model | gemini-3.1-flash-lite |
| API response time | 1.557 seconds |
| Frontend response time | 1.630 seconds |
| Retrieved documents | 2 |
| Expected amount | 20,000 MAD |
| Actual amount | 20,000 MAD |
| Performance threshold | 15 seconds |

These measurements were obtained during an individual
successful test execution.

They are not aggregate performance benchmarks.

## REST API Documentation

The backend exposes REST API endpoints through FastAPI.

Swagger UI provides interactive API documentation,
request schemas, response schemas, and endpoint testing.

The API supports application features such as:

- LLM interaction
- RAG interaction
- Automated test execution
- AI evaluation
- Test result retrieval
- Historical campaign monitoring

![FastAPI Swagger Documentation](screenshots/9.png)

### Real RAG API Execution

The RAG endpoint receives a banking question and returns
a generated answer, retrieved sources, AI model information,
and response time.

Endpoint:

```http
POST /chat/rag
```

Example request:

```json
{
  "question": "Quel est le plafond journalier de virement ?"
}
```

The following screenshot demonstrates the API interaction
through Swagger UI.

![RAG API Execution](screenshots/10.png)

## Project Structure

```text
SmartQA/
├── backend/
│   ├── ai_evaluation/
│   │   ├── custom_judge.py
│   │   ├── dataset.json
│   │   ├── cas_qualitatifs.json
│   │   ├── generate_dataset.py
│   │   ├── test_deepeval.py
│   │   ├── test_ai_evaluation.py
│   │   ├── test_qualitative.py
│   │   ├── test_qualitative_rules.py
│   │   └── ai_report.py
│   ├── documents/
│   │   ├── cartes.txt
│   │   ├── comptes.txt
│   │   ├── credits.txt
│   │   └── virements.txt
│   ├── tests/
│   │   └── test_api.py
│   ├── main.py
│   ├── rag.py
│   ├── llm.py
│   ├── schemas.py
│   ├── test_runner.py
│   ├── ai_runner.py
│   ├── history_manager.py
│   └── requirements.txt
├── frontend/
│   ├── e2e/
│   │   ├── ai-chatbot.spec.ts
│   │   ├── execution-history.spec.ts
│   │   └── test-management.spec.ts
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── types/
│   ├── playwright.config.ts
│   ├── package.json
│   └── package-lock.json
├── screenshots/
│   ├── 1.png
│   ├── 2.png
│   ├── 3.png
│   ├── 4.png
│   ├── 5.png
│   ├── 6.png
│   ├── 7.png
│   ├── 8.png
│   ├── 9.png
│   └── 10.png
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Git
- Python compatible with the project dependencies
- Node.js
- npm
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/laaliouifatima/SmartQA.git
cd SmartQA
```

### 2. Backend Configuration

```bash
cd backend
python -m venv .venv-eval
```

Activate the virtual environment on Windows:

```powershell
.\.venv-eval\Scripts\Activate.ps1
```

Activate the virtual environment on Linux or macOS:

```bash
source .venv-eval/bin/activate
```

Install the dependencies:

```bash
python -m pip install -r requirements.txt
```

### 3. Environment Variables

Create a `.env` file inside the backend directory.

Configure the Gemini API key using the environment variable
expected by the backend configuration.

API credentials must never be committed to version control.

### 4. Start FastAPI

From the backend directory:

```bash
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Backend:

<http://127.0.0.1:8000>

Swagger documentation:

<http://127.0.0.1:8000/docs>

### 5. Start React

Open a new terminal from the project root:

```bash
cd frontend
npm ci
npm run dev
```

Frontend:

<http://localhost:5173>

## Running Automated Tests

### API Tests

From the backend directory:

```bash
python -m pytest tests/test_api.py -v
```

### DeepEval Tests

```bash
python -m pytest ai_evaluation/test_deepeval.py -v
```

### Qualitative AI Tests

```bash
python -m pytest ai_evaluation/test_qualitative.py -v
```

### Install Playwright Browsers

From the frontend directory:

```bash
npx playwright install
```

### Run All Playwright Tests

```bash
npx playwright test --workers=1
```

### Run Test Management Tests

```bash
npx playwright test test-management.spec.ts --headed
```

### Run Execution History Tests

```bash
npx playwright test execution-history.spec.ts --headed
```

### Run AI Chatbot Tests

```bash
npx playwright test ai-chatbot.spec.ts --headed --workers=1
```

### Run Selected AI Chatbot Tests

```bash
npx playwright test ai-chatbot.spec.ts --grep "AI-UI-001|AI-UI-002" --workers=1 --reporter=html
```

### View Playwright HTML Report

```bash
npx playwright show-report
```

AI tests using real Gemini responses may be affected by
API quotas, network conditions, and response variability.

## Continuous Integration and Continuous Delivery

GitHub Actions integration is planned to automate the
following activities:

- Source code checkout
- Python environment configuration
- Node.js environment configuration
- Dependency installation
- Backend and frontend startup
- Automated API testing
- Playwright end-to-end testing
- DeepEval AI evaluation
- Test report publication
- Secure credential management using GitHub Secrets

## Security and Responsible AI

SmartQA incorporates automated checks designed to assess
responsible AI behavior.

- Environment-based credential management
- Confidentiality testing
- Hallucination detection
- Knowledge-grounded response evaluation
- Unauthorized action prevention
- Missing information handling
- AI response quality monitoring

Automated AI safety checks complement traditional security
testing but do not replace comprehensive security audits.

## Project Highlights

- Full-stack AI testing platform
- Six dedicated application modules
- Four banking knowledge documents
- Three Playwright end-to-end test suites
- Ten AI chatbot test scenarios
- Two DeepEval evaluation metrics
- Three supported test languages
- Real Gemini and RAG integration
- Historical test campaign monitoring
- Automated HTML, JSON, and CSV reporting

## Skills Demonstrated

### Quality Assurance

- Test strategy
- Test design
- Functional testing
- Regression testing
- API testing
- End-to-end testing
- Test automation
- Test reporting
- Failure analysis
- Performance monitoring

### Artificial Intelligence Skills

- LLM testing
- RAG evaluation
- AI hallucination detection
- Prompt engineering
- Document embeddings
- Semantic similarity search
- AI safety evaluation
- LLM-as-a-Judge
- DeepEval

### Software Engineering

- Python development
- TypeScript development
- React development
- REST API development
- Full-stack architecture
- SQLite database management
- Git and GitHub

## Future Improvements

- GitHub Actions CI/CD integration
- Docker containerization
- Expanded AI evaluation datasets
- Advanced prompt injection testing
- Additional AI evaluation metrics
- Persistent vector database
- Load and scalability testing
- Advanced quality analytics
- Automated quality gates

## Project Roadmap

- [x] Banking knowledge base
- [x] LLM integration
- [x] RAG implementation
- [x] FastAPI backend
- [x] React frontend
- [x] Quality Assurance Dashboard
- [x] Test Management
- [x] AI Playground
- [x] DeepEval integration
- [x] AI Safety
- [x] Execution History
- [x] Playwright test implementation
- [x] Sample end-to-end test execution
- [ ] Complete regression campaign
- [ ] GitHub Actions CI/CD
- [ ] LinkedIn demonstration video

## Demo Video

A complete video demonstration of SmartQA will be
published on LinkedIn.

## Author

### Fatima Zahrae Laalioui

Computer Science and Network Engineer — MIAGE

Quality Assurance | Test Automation | AI Testing |
RAG Evaluation | Software Engineering

GitHub: [laaliouifatima](https://github.com/laaliouifatima)

---

SmartQA — Bridging traditional software quality assurance
and modern AI application testing.
