# DocMind — Chat With My Documents

> Ask questions about your PDFs and get grounded, source-aware answers from the documents themselves.

DocMind is a mobile-first **RAG (Retrieval-Augmented Generation)** application that lets users upload PDF documents and interact with them through natural-language conversations.

The application extracts text from PDFs, uses OCR when necessary, creates semantic embeddings, stores them in MongoDB, retrieves relevant document sections using vector search, and sends the retrieved context to an LLM to generate grounded answers.

---

## ✨ Features

- 📄 Upload PDF documents
- 🔍 Extract text from PDFs
- 👁️ OCR fallback for scanned/image-based PDFs
- 🧩 Intelligent document chunking
- 🧠 Semantic embeddings
- 🔎 MongoDB Vector Search
- 💬 Chat with individual documents
- ⚡ Streaming AI responses
- 📚 Conversation history
- 🗑️ Delete documents and conversations
- 📑 Source/page references in answers
- 🌙 Light and dark themes
- 📱 React Native mobile application
- ☁️ Deployed Node.js backend

---

## 🧠 How It Works

DocMind follows a complete RAG pipeline:

```text
                    ┌─────────────────────┐
                    │   React Native App  │
                    │        Expo         │
                    └──────────┬──────────┘
                               │
                               │ HTTP / JSON / NDJSON
                               ▼
                    ┌─────────────────────┐
                    │   Node.js + Express │
                    └──────────┬──────────┘
                               │
                ┌──────────────┴──────────────┐
                │                             │
                ▼                             ▼
       ┌────────────────┐            ┌──────────────────┐
       │ PDF Processing │            │   RAG Pipeline   │
       │                │            │                  │
       │ Text Extract   │            │ Query Embedding  │
       │ OCR Fallback   │            │ Vector Search    │
       │ Chunking       │            │ Context Building │
       │ Embeddings     │            │ LLM Generation   │
       └───────┬────────┘            └────────┬─────────┘
               │                              │
               └──────────────┬───────────────┘
                              ▼
                     ┌──────────────────┐
                     │     MongoDB      │
                     │                  │
                     │ Documents        │
                     │ Chunks           │
                     │ Embeddings       │
                     │ Conversations    │
                     └──────────────────┘
```

---

# 🚀 Core Workflow

### 1. Upload

The user selects a PDF from the mobile application.

```text
Mobile App
    ↓
POST /api/documents/upload
    ↓
Multer
    ↓
PDF Processing
```

### 2. Extract

The backend first attempts normal PDF text extraction.

If the PDF does not contain enough usable text, the system automatically falls back to OCR.

```text
PDF
 ↓
pdf-parse
 ↓
Enough text?
 ├── Yes → Continue
 └── No  → OCR
```

### 3. Chunk

Extracted text is split into smaller overlapping chunks.

Current configuration:

```text
Chunk size: 500 words
Overlap:    100 words
```

The chunks preserve metadata such as:

```text
documentId
pageNumber
chunkIndex
```

### 4. Embed

Each chunk is converted into a vector embedding using:

```text
Xenova/all-MiniLM-L6-v2
```

### 5. Store

The document metadata, chunks, and embeddings are stored in MongoDB.

### 6. Ask

The user asks a question about a document.

```text
User Question
      ↓
Query Embedding
      ↓
MongoDB Vector Search
      ↓
Relevant Chunks
      ↓
Conversation History
      ↓
LLM
      ↓
Streaming Answer
```

### 7. Stream

The generated answer is streamed to the mobile application using NDJSON.

This allows the UI to display the answer while it is being generated instead of waiting for the complete response.

---

# 🛠️ Tech Stack

## Mobile

- React Native
- Expo SDK 57
- Expo Router
- Lucide React Native
- React Native Safe Area Context

## Backend

- Node.js
- Express 5
- Mongoose
- Multer

## AI / RAG

- Hugging Face Transformers
- `Xenova/all-MiniLM-L6-v2`
- MongoDB Vector Search
- GLM 5.3 Flash
- The Hive API

## Document Processing

- `pdf-parse`
- `pdfjs-dist`
- Tesseract.js
- `@napi-rs/canvas`

## Deployment

- Railway
- Expo EAS

---

# 📁 Project Structure

```text
chat-with-AI/
│
├── backend/
│   │
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   │
│   │   ├── controller/
│   │   │   ├── chatController.js
│   │   │   └── documentController.js
│   │   │
│   │   ├── middleware/
│   │   │   └── uploadPDF.js
│   │   │
│   │   ├── models/
│   │   │   ├── Chunk.js
│   │   │   ├── Conversation.js
│   │   │   └── Document.js
│   │   │
│   │   ├── routes/
│   │   │   ├── chatRoutes.js
│   │   │   └── documentRoutes.js
│   │   │
│   │   ├── services/
│   │   │   ├── llmService.js
│   │   │   ├── ragService.js
│   │   │   └── vectorSearchService.js
│   │   │
│   │   ├── utils/
│   │   │   ├── chunker.js
│   │   │   ├── embedding.js
│   │   │   └── pdfParser.js
│   │   │
│   │   └── server.js
│   │
│   └── package.json
│
├── frontend/
│   │
│   ├── src/
│   │   ├── app/
│   │   │   ├── _layout.jsx
│   │   │   ├── index.jsx
│   │   │   ├── documents.jsx
│   │   │   ├── chat.jsx
│   │   │   ├── chats.jsx
│   │   │   └── settings.jsx
│   │   │
│   │   ├── components/
│   │   │   ├── AppTabBar.jsx
│   │   │   └── CustomAlert.jsx
│   │   │
│   │   ├── constants/
│   │   │   └── theme.js
│   │   │
│   │   ├── context/
│   │   │   └── ThemeContext.js
│   │   │
│   │   └── services/
│   │       └── api.js
│   │
│   ├── assets/
│   ├── app.json
│   ├── eas.json
│   └── package.json
│
├── README.md
└── TECH.md
```

---

# 🔌 API

## Document APIs

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/documents` | Get all documents |
| `POST` | `/api/documents/upload` | Upload and process a PDF |
| `GET` | `/api/documents/:id` | Get document details |
| `DELETE` | `/api/documents/:id` | Delete a document |

---

## Chat APIs

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/chat` | Ask a question and stream the answer |
| `GET` | `/api/chat/conversations` | Get conversation history |
| `GET` | `/api/chat/conversations/:id` | Get a specific conversation |
| `DELETE` | `/api/chat/conversations/:id` | Delete a conversation |

---

# 📄 Document Processing Pipeline

```text
                  PDF Upload
                      │
                      ▼
                Multer Upload
                      │
                      ▼
              Create Document
                      │
                      ▼
              Set status:
               "processing"
                      │
                      ▼
             Normal PDF Parsing
                      │
                ┌─────┴─────┐
                │           │
          Text usable?      │
                │           │
          ┌─────┴─────┐     │
         YES          NO     │
          │            │     │
          │            ▼     │
          │       PDF Rendering
          │            │
          │            ▼
          │        Tesseract OCR
          │            │
          └─────┬──────┘
                ▼
           Page-level text
                │
                ▼
             Chunking
                │
                ▼
            Embeddings
                │
                ▼
          MongoDB Chunks
                │
                ▼
         status = processed
```

If processing fails:

```text
processing
     ↓
failed
```

Partial chunks are cleaned up.

---

# 🔎 RAG Pipeline

When a user asks a question:

```text
User Question
      │
      ▼
Generate Query Embedding
      │
      ▼
MongoDB Vector Search
      │
      ├── numCandidates: 100
      └── limit: 8
      │
      ▼
Relevant Document Chunks
      │
      ▼
Recent Conversation History
      │
      ▼
Build Context
      │
      ▼
GLM 5.3 Flash
      │
      ▼
NDJSON Stream
      │
      ▼
React Native Chat UI
```

The vector search is document-scoped when a `documentId` is provided.

This prevents the system from retrieving chunks belonging to unrelated documents.

---

# 🧩 Chunking Strategy

The current chunking configuration is:

```text
Chunk Size = 500 words
Overlap    = 100 words
```

Example:

```text
Chunk 1
[──────────────────── 500 words ────────────────────]

Chunk 2
                 [──────────────────── 500 words ────────────────────]
                 ↑
              100-word overlap

Chunk 3
                                  [──────────────────── 500 words ────────────────────]
                                  ↑
                               100-word overlap
```

The overlap helps preserve context across chunk boundaries.

Each chunk also stores:

```text
documentId
pageNumber
chunkIndex
text
embedding
```

---

# 🧠 Embedding Model

DocMind uses:

```text
Xenova/all-MiniLM-L6-v2
```

through Hugging Face Transformers.

The embedding pipeline uses:

```text
pooling: mean
normalize: true
```

The same embedding strategy is used for:

- document chunks
- user queries

This ensures that both vectors exist in the same semantic space.

---

# 🔍 MongoDB Vector Search

The vector search index is:

```text
vector_index
```

Current retrieval configuration:

```text
numCandidates = 100
limit         = 8
```

The system performs vector similarity search against:

```text
Chunk.embedding
```

When a document ID is supplied, retrieval is filtered by:

```text
documentId
```

This creates document-specific RAG behavior.

---

# 💬 Conversation System

DocMind stores conversations in MongoDB.

A conversation contains:

```text
Conversation
├── title
├── documentId
├── messages
│   ├── role
│   └── content
├── createdAt
└── updatedAt
```

The application supports:

- New conversations
- Existing conversations
- Conversation history
- Opening previous conversations
- Deleting conversations

The most recent conversation messages are used as context during generation.

Current history window:

```text
Last 6 messages
```

This keeps the prompt bounded while supporting follow-up questions.

---

# ⚡ Streaming Responses

The chat endpoint returns:

```http
Content-Type: application/x-ndjson
```

The stream consists of newline-delimited JSON events.

### Start Event

```json
{
  "type": "start",
  "conversationId": "...",
  "documentId": "..."
}
```

### Token Event

```json
{
  "type": "token",
  "content": "The"
}
```

### Completion Event

```json
{
  "type": "done",
  "conversationId": "...",
  "documentId": "...",
  "answer": "...",
  "sources": []
}
```

### Error Event

```json
{
  "type": "error",
  "message": "Failed to generate answer"
}
```

The mobile client reads the response stream and progressively updates the assistant message.

---

# 📱 Frontend Navigation

The application uses Expo Router.

Routes:

```text
/
├── documents
├── chat
├── chats
└── settings
```

The root route:

```text
/
```

redirects to:

```text
/documents
```

using:

```jsx
<Redirect href="/documents" />
```

The custom tab bar displays:

```text
Documents
Chat
Chats
Settings
```

The redirect-only `index` route is not displayed as a visible tab.

---

# 🎨 Theme System

The application supports light and dark themes.

Theme values are centralized in:

```text
src/constants/theme.js
```

Components access the theme through:

```js
const { colors } = useTheme();
```

This keeps colors and theme behavior consistent across the application.

---

# 📡 Frontend API Layer

All backend communication is centralized inside:

```text
src/services/api.js
```

The service exposes:

```js
getDocuments()
uploadDocument()
deleteDocument()

chatWithDocument()

getConversations()
getConversationById()
deleteConversation()
```

This prevents individual screens from duplicating API request logic.

---

# 🌐 Backend Deployment

The backend is deployed using Railway.

Current backend URL:

```text
https://rag-document-production-8e4f.up.railway.app
```

The frontend API configuration supports environment-specific URLs.

Example:

```env
EXPO_PUBLIC_API_URL=https://your-backend-url.com
```

For local development, a local LAN backend URL can also be used.

---

# ⚙️ Local Setup

## 1. Clone the repository

```bash
git clone <your-repository-url>
cd chat-with-AI
```

---

## 2. Backend setup

```bash
cd backend
npm install
```

Create your environment file:

```env
PORT=3000
MONGODB_URI=your_mongodb_connection_string
HIVE_API_KEY=your_hive_api_key
```

Start the backend:

```bash
npm run dev
```

---

## 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
```

Start Expo:

```bash
npx expo start
```

For Android development:

```bash
npm run android
```

---

# 🔐 Environment Variables

Never commit secrets to Git.

Backend example:

```env
PORT=3000
MONGODB_URI=your_mongodb_connection_string
HIVE_API_KEY=your_api_key
```

Frontend example:

```env
EXPO_PUBLIC_API_URL=https://your-backend-url.com
```

### Important

Do not expose:

```text
MONGODB_URI
HIVE_API_KEY
```

inside the mobile application.

---

# 🗄️ Database Models

## Document

```text
Document
├── filename
├── originalName
├── totalPages
├── status
├── createdAt
└── updatedAt
```

Possible states:

```text
uploaded
processing
processed
failed
```

---

## Chunk

```text
Chunk
├── documentId
├── text
├── pageNumber
├── chunkIndex
├── embedding[]
├── createdAt
└── updatedAt
```

---

## Conversation

```text
Conversation
├── title
├── documentId
├── messages[]
│   ├── role
│   └── content
├── createdAt
└── updatedAt
```

---

# 🗑️ Document Deletion

When a document is deleted, related MongoDB data is cleaned up:

```text
DELETE /api/documents/:id
            │
            ├── Delete chunks
            │
            ├── Delete related conversations
            │
            └── Delete document
```

This prevents orphaned MongoDB records.

---

# 🧪 Development Utilities

The backend includes utilities for testing individual components of the RAG pipeline.

Useful areas include:

- PDF parsing
- Chunk generation
- Embedding generation
- Vector search
- LLM connectivity
- RAG generation

Testing components individually makes debugging significantly easier than debugging the complete pipeline at once.

---

# ⚠️ Production Considerations

The current project provides a strong foundation for a small RAG application, but several areas should be improved before operating at significant scale.

### File Storage

Current uploaded files are stored locally:

```text
backend/uploads/
```

Cloud deployments should eventually use persistent object storage.

---

### Background Processing

Large PDFs can require significant CPU and embedding time.

A scalable architecture would move ingestion into a background worker:

```text
Upload
  ↓
Create Document
  ↓
Queue Job
  ↓
Worker
  ├── Extract
  ├── OCR
  ├── Chunk
  └── Embed
  ↓
MongoDB
  ↓
processed
```

---

### Observability

Production monitoring should include:

- Structured logging
- Error tracking
- Request IDs
- API latency
- PDF processing time
- OCR processing time
- Embedding latency
- Vector search latency
- LLM latency
- Token usage

---

### Retrieval Quality

Future RAG improvements could include:

- Hybrid vector + keyword search
- Reranking
- Metadata filtering
- Query rewriting
- Semantic chunking
- Score thresholds
- Section-aware retrieval

---

# 📈 Future Architecture

A more scalable version could look like:

```text
                    Mobile App
                        │
                        ▼
                 API / Gateway
                        │
             ┌──────────┴──────────┐
             │                     │
             ▼                     ▼
       Document API            Chat API
             │                     │
             ▼                     ▼
        Job Queue             RAG Service
             │                     │
             ▼              ┌──────┴──────┐
       Worker Service       │             │
             │              ▼             ▼
             │        Vector Search     LLM
             │              │             │
             └──────────────┴─────────────┘
                            │
                            ▼
                         MongoDB
                            │
                            ▼
                      Object Storage
```

This architecture would allow the system to handle significantly larger documents and user workloads.

---

# 📚 Documentation

For deeper technical details, see:

```text
TECH.md
```

`TECH.md` covers:

- Architecture
- Backend layering
- PDF processing
- OCR
- Chunking
- Embeddings
- Vector search
- RAG orchestration
- LLM integration
- Streaming
- Database design
- Frontend architecture
- API contracts
- Scalability
- Reliability
- Security considerations

---

# 🏗️ Engineering Philosophy

DocMind follows a simple principle:

> **Keep the mobile client focused on interaction and keep the backend responsible for intelligence, retrieval, and persistence.**

The application deliberately avoids unnecessary infrastructure while maintaining clear boundaries between:

```text
UI
 ↓
API
 ↓
Controllers
 ↓
Services
 ↓
Data / AI infrastructure
```

This makes the codebase easier to understand, test, debug, and evolve.

---

# 📊 Current RAG Stack

```text
                 DocMind RAG

PDF
 │
 ▼
pdf-parse
 │
 ├── usable text
 │
 └── OCR fallback
       │
       ▼
  Tesseract.js
       │
       ▼
 Page Text
       │
       ▼
500-word Chunks
100-word Overlap
       │
       ▼
MiniLM Embeddings
       │
       ▼
MongoDB
       │
       ▼
Vector Search
       │
       ▼
Top 8 Chunks
       │
       ▼
Last 6 Messages
       │
       ▼
GLM 5.3 Flash
       │
       ▼
NDJSON Streaming
       │
       ▼
React Native UI
```

---

# 🚦 Project Status

DocMind currently implements the complete core RAG loop:

```text
PDF
 ↓
Text Extraction / OCR
 ↓
Chunking
 ↓
Embeddings
 ↓
MongoDB
 ↓
Vector Retrieval
 ↓
Context Construction
 ↓
LLM Generation
 ↓
Streaming Response
 ↓
Source Display
 ↓
Conversation Persistence
```

The project is actively developed, with future focus areas including:

- scalable document ingestion
- persistent file storage
- improved retrieval quality
- stronger observability
- performance optimization
- automated testing
- production hardening

---

# 👨‍💻 Author

Built as a full-stack AI/RAG application using modern React Native, Node.js, MongoDB, vector search, and LLM technologies.

---

## ⭐ If you find this project useful

Consider giving the repository a ⭐ and following the project as it evolves.