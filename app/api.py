from fastapi import FastAPI, HTTPException, APIRouter, Request
from pydantic import BaseModel
from typing import Optional, List
import uuid

# Import the RAG module
from app.rag import search_knowledge_base

# Import the ADK agent App and Runner
from google.adk.runners import InMemoryRunner
from google.genai import types
from app.agent import app as adk_app

from fastapi.middleware.cors import CORSMiddleware

# Define the APIRouter for shared endpoints
router = APIRouter()

class AnalyzeRequest(BaseModel):
    description: str
    image_data: Optional[str] = None

class ChatRequest(BaseModel):
    question: str
    conversation_id: str

@router.post("/analyze")
async def analyze(request_data: AnalyzeRequest, request: Request):
    try:
        # Resolve runner from app state if running inside fast_api_app, otherwise fallback to local
        app_runner = getattr(request.app.state, "runner", None) or runner
        
        # 1. Retrieve Context from RAG
        context = search_knowledge_base(request_data.description)
        import json
        augmented_description = json.dumps({
            "description": request_data.description,
            "reference_material": context
        })
        
        # 2. Generate a unique session ID for this analysis
        session_id = str(uuid.uuid4())
        session = await app_runner.session_service.create_session(app_name="app", user_id="default_user", session_id=session_id)
        
        # 3. Execute the ADK Agent Workflow
        parts = [types.Part.from_text(text=augmented_description)]
        if request_data.image_data and ";base64," in request_data.image_data:
            try:
                import base64
                header, base64_str = request_data.image_data.split(';base64,')
                mime_type = header.replace('data:', '')
                image_bytes = base64.b64decode(base64_str)
                parts.append(types.Part.from_bytes(data=image_bytes, mime_type=mime_type))
            except Exception as e:
                print(f"Failed to parse image data: {e}")

        result_output = None
        async for event in app_runner.run_async(
            user_id="default_user",
            session_id=session.id,
            new_message=types.Content(role="user", parts=parts)
        ):
            if event.output is not None:
                result_output = event.output
        
        if not result_output:
            raise HTTPException(status_code=500, detail="Agent workflow failed to produce an output.")
            
        return {
            "session_id": session_id,
            "result": result_output
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat")
async def chat(request_data: ChatRequest, request: Request):
    try:
        # Resolve runner from app state if running inside fast_api_app, otherwise fallback to local
        app_runner = getattr(request.app.state, "runner", None) or runner
        
        # Retrieve previous session or just do a simple RAG turn
        context = search_knowledge_base(request_data.question)
        augmented_question = f"Question: {request_data.question}\n\nReference Material:\n{context}"
        
        # We can resume the conversation using the existing session_id
        session = await app_runner.session_service.get_session(app_name="app", user_id="default_user", session_id=request_data.conversation_id)
        if not session:
            session = await app_runner.session_service.create_session(app_name="app", user_id="default_user", session_id=request_data.conversation_id)
            
        result_output = None
        async for event in app_runner.run_async(
            user_id="default_user",
            session_id=session.id,
            new_message=types.Content(role="user", parts=[types.Part.from_text(text=augmented_question)])
        ):
            if event.output is not None:
                result_output = event.output
                
        return {"reply": result_output}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/history")
async def history():
    # In a full implementation, you would query the SQLite database via SQLAlchemy here
    return {"repairs": [{"problem": "Leaking Faucet", "status": "Completed"}]}

@router.get("/maintenance")
async def get_maintenance():
    from app.agent import generate_home_schedule
    return {"schedule": generate_home_schedule()}

# Initialize the standalone FastAPI app (used for local development)
app = FastAPI(title="HandyMan AI Backend API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins for dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Setup the local fallback runner
runner = InMemoryRunner(app=adk_app)

# Include the router in the local API app
app.include_router(router)
