# DocuMind

DocuMind is a full-stack document question-answering application. Upload a
PDF, let DocuMind extract and index its content, then ask questions and
receive answers grounded in the document with page citations.

## Highlights

- Email/password authentication with bcrypt-hashed passwords and JWT sessions
- PDF upload with metadata extraction and local file storage
- Adaptive document chunking for reports, books, slides, and mixed documents
- Semantic search using `all-MiniLM-L6-v2` embeddings
- MongoDB-backed document, embedding, user, and chat storage
- Groq-hosted LLM responses with relevant page citations
- React interface for upload, processing, document history, and chat

## Architecture

```text
React + Vite frontend
        │ HTTP + Bearer JWT
        ▼
FastAPI backend
  ├─ Auth and document APIs
  ├─ PDF extraction and local uploads
  ├─ Sentence-transformer embeddings
  ├─ Cosine-similarity retrieval
  └─ Groq LLM answer generation
        │
        ├─ MongoDB: users, documents, embeddings, chat messages
        └─ Local filesystem: uploaded PDF files
```

The retrieval flow is:

1. A user uploads a PDF.
2. The backend extracts text and stores the PDF locally.
3. Ingestion analyzes the document, creates overlapping chunks, generates
   embeddings, and stores them in MongoDB.
4. A question is embedded and matched against the document's chunks using
   cosine similarity.
5. The most relevant chunks are sent to the Groq model, which returns an
   answer and page citations.

## Prerequisites

- Python 3.10 or newer
- Node.js 18 or newer and npm
- MongoDB running locally or a reachable MongoDB deployment
- A Groq API key

## Project layout

```text
backend/
  main.py                 FastAPI application
  routers/                API route handlers
  services/               Auth, MongoDB, PDF, vector, and LLM services
  requirements.txt        Python dependencies
  uploads/                Uploaded PDF files (created at runtime)
frontend/
  src/                    React application
  package.json            Frontend scripts and dependencies
```

## Configuration

Create `backend/.env` from the supplied template:

```powershell
Copy-Item backend\.env.example backend\.env
```

Set the values in `backend/.env`:

```dotenv
GROQ_API_KEY=your_groq_api_key
MONGO_URI=mongodb://localhost:27017
MONGO_DB=documind
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXP_HOURS=72
```

Do not commit `backend/.env`. Use a long, unique `JWT_SECRET` outside local
development.

## Local development

### 1. Start MongoDB

Start a local MongoDB service or configure `MONGO_URI` for a hosted instance.
The application creates and uses the `documind` database by default.

### 2. Start the backend

From the repository root, create and activate a virtual environment:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
```

Start FastAPI with Uvicorn:

```powershell
cd backend
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The backend is available at `http://localhost:8000`.

- OpenAPI documentation: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

The first startup may download the `all-MiniLM-L6-v2` embedding model.

### 3. Start the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal, normally
`http://localhost:5173`.

To use a different backend URL, create `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:8000
```

Restart the Vite server after changing frontend environment variables.

## Application workflow

1. Create an account or sign in at `/auth`.
2. Upload a text-based PDF from the home page.
3. Wait for extraction, chunking, embedding, and indexing to finish.
4. Ask questions about the indexed document.
5. Review cited pages and retrieved source chunks in the chat view.
6. Delete documents when they are no longer needed.

Scanned/image-only PDFs may not contain extractable text and can fail during
ingestion.

## API overview

All endpoints below require a bearer token unless marked **public**.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Public service health check |
| `POST` | `/auth/signup` | Public account creation |
| `POST` | `/auth/login` | Public login and JWT issuance |
| `POST` | `/upload/` | Upload a PDF |
| `POST` | `/ingest/` | Extract, chunk, embed, and index a document |
| `GET` | `/ingest/status/{doc_id}` | Check ingestion status |
| `POST` | `/chat/` | Ask a question about a document |
| `GET` | `/chat/history/{doc_id}` | Retrieve chat history |
| `GET` | `/documents/` | List the signed-in user's documents |
| `GET` | `/documents/{doc_id}` | Retrieve one owned document |
| `DELETE` | `/documents/{doc_id}` | Delete the document and related data |

For request and response schemas, use the interactive OpenAPI documentation
at `/docs`.

## Useful commands

Frontend:

```powershell
npm run lint
npm run build
npm run preview
```

Backend:

```powershell
python -m uvicorn main:app --reload
```

Run backend commands from `backend` with the virtual environment activated.

## Production considerations

- Set a strong, randomly generated `JWT_SECRET`.
- Restrict CORS origins instead of allowing development origins.
- Use a managed MongoDB deployment with authentication and TLS.
- Store uploaded PDFs on durable private storage rather than an ephemeral
  local filesystem.
- Add request size limits, rate limiting, structured logging, and monitoring
  before exposing the API publicly.
- Keep API keys and environment files out of source control.
- Review the Groq model and token limits in
  `backend/services/llm_service.py` before deployment.

## Troubleshooting

### MongoDB connection errors

Confirm MongoDB is running and that `MONGO_URI` points to the correct
instance. The health endpoint reports the MongoDB ping status.

### Missing Groq responses

Verify `GROQ_API_KEY` is present in `backend/.env`, then restart the backend.

### Upload or ingestion failures

Confirm the file is a readable PDF and that the backend process can write to
`backend/uploads`. Image-only PDFs require OCR support, which is not included
in the current pipeline.

### Frontend cannot reach the API

Check that the backend is listening on port 8000 and that
`VITE_API_URL` matches the backend URL. Restart Vite after changing it.

## License

No license is currently specified for this repository. Add a license before
redistributing the project.
