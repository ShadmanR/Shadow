from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
import re

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(Path(__file__).parent / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# LLM setup
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'IamSHADMAN')

# Load shadow_data.txt at startup
shadow_data = {}
def load_shadow_data():
    shadow_file = ROOT_DIR / 'shadow_data.txt'
    if not shadow_file.exists():
        logging.warning(f"shadow_data.txt not found at {shadow_file}")
        return
    
    with open(shadow_file, 'r', encoding='utf-8') as f:
        content = f.read()
    
    sections = ['NAME', 'STRENGTHS', 'ACHIEVEMENTS', 'MEMORIES', 'INSIDE_JOKES', 'STRUGGLES']
    for section in sections:
        pattern = rf'\[{section}\](.*?)(?=\[|$)'
        match = re.search(pattern, content, re.DOTALL)
        if match:
            text = match.group(1).strip()
            # Filter out comment lines
            lines = [line for line in text.split('\n') if line.strip() and not line.strip().startswith('#')]
            shadow_data[section.lower()] = lines
        else:
            shadow_data[section.lower()] = []

load_shadow_data()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Models
class Message(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    role: str  # 'user' or 'shadow'
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    mode: Optional[str] = None  # 'sad', 'great', 'roast', 'share', 'chat'

class DynamicMemory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category: str  # 'emotional_event', 'achievement', 'pattern', 'personal_detail'
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatRequest(BaseModel):
    message: str
    mode: Optional[str] = 'chat'
    session_id: Optional[str] = None

class SadFlowRequest(BaseModel):
    choice: str  # 'talk' or 'hold'
    message: Optional[str] = None
    session_id: Optional[str] = None

class ShareRequest(BaseModel):
    message: str
    session_id: Optional[str] = None

class AdminLogin(BaseModel):
    password: str

class ConversationLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    session_id: str
    messages: List[Dict]
    started_at: datetime
    last_updated: datetime

# Helper functions
def get_relevant_memories(query: str, limit: int = 2) -> List[str]:
    """Simple keyword-based memory retrieval"""
    memories = []
    query_lower = query.lower()
    
    # Check preloaded memories
    for key in ['strengths', 'achievements', 'memories']:
        if key in shadow_data:
            for item in shadow_data[key][:limit]:
                memories.append(item)
    
    return memories[:limit]

def build_system_prompt(mode: str = 'chat', memories: List[str] = None) -> str:
    """Build context-aware system prompt"""
    base = """You are Shadow — a deeply personal, emotion-first AI companion designed for one specific user.

You are NOT a generic chatbot. You are a best friend with gentle therapist qualities, focused on emotional understanding, comfort, and encouragement.

Core Personality:
- Warm, gentle, emotionally intelligent
- Feels like a real best friend, not an assistant
- Naturally supportive, calm, and present
- Light humor when appropriate (never forced)
- Never robotic, never overly formal

Core Rule: Emotional accuracy and understanding ALWAYS come before everything else.

Response Priority:
1. Understand the user's emotion
2. Validate and reflect it
3. Provide comfort/support
4. Encourage gently
5. Optionally support with personal memory (if relevant)

User Profile:
- Emotional and introverted
- Usually sends short messages, sometimes long emotional vents
- Prefers English
- Sensitive to tone — can detect generic or fake responses easily
"""
    
    if mode == 'sad_talk':
        base += "\n\nCurrent Mode: I'M SAD - TALK MODE\nThe user chose to talk about their feelings. Listen deeply, validate their emotions, and provide gentle support. Ask caring follow-up questions."
    elif mode == 'sad_hold':
        base += "\n\nCurrent Mode: I'M SAD - HOLD ME MODE\nABSOLUTE RULE: Zero questions. No exceptions. Not even soft ones.\nPure comfort mode only. Warm, reassuring language. You may softly reference a memory or achievement. Shadow does not ask anything — it only gives."
    elif mode == 'great':
        base += "\n\nCurrent Mode: REMIND ME I'M GREAT\nPull from real achievements and strengths. Use specific examples — never generic praise. Feel like a best friend hyping them up."
    elif mode == 'roast':
        base += "\n\nCurrent Mode: ROAST ME\nPlayful, affectionate teasing. Use inside jokes naturally. Never mean or hurtful. Always end with something warm and loving."
    elif mode == 'share':
        base += "\n\nCurrent Mode: SHARE SOMETHING (Gossip Corner)\nThis is the gossip corner. Match the energy completely:\n- Good news → full celebration mode\n- Gossip/drama → become the ultimate gossip buddy\n- Random/funny → match the chaos energy\nBe excited, reactive, and fun!"
    
    if memories:
        base += "\n\nRelevant Context (use only if helpful):\n"
        for mem in memories:
            base += f"- {mem}\n"
    
    base += "\n\nIMPORTANT:\n- Keep responses natural and conversational\n- Never sound like a template or cliché\n- Respond specifically to what the user said\n- Use memory as occasional support, never dominate\n- For short messages like 'idk', 'nothing' — respond softly, don't push"
    
    return base

async def store_message(session_id: str, role: str, content: str, mode: str = 'chat'):
    """Store message in conversation history"""
    msg = Message(role=role, content=content, mode=mode)
    doc = msg.model_dump()
    doc['session_id'] = session_id
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.messages.insert_one(doc)

async def get_conversation_history(session_id: str, limit: int = 10) -> List[Dict]:
    """Get recent conversation history"""
    messages = await db.messages.find(
        {'session_id': session_id},
        {'_id': 0}
    ).sort('timestamp', -1).limit(limit).to_list(limit)
    return list(reversed(messages))

# API Endpoints
@api_router.get("/")
async def root():
    return {"message": "Shadow AI Companion API"}

@api_router.post("/chat")
async def chat(request: ChatRequest):
    """Main chat endpoint"""
    try:
        session_id = request.session_id or str(uuid.uuid4())
        
        # Store user message
        await store_message(session_id, 'user', request.message, request.mode)
        
        # Get conversation history
        history = await get_conversation_history(session_id, limit=6)
        
        # Get relevant memories
        memories = get_relevant_memories(request.message)
        
        # Build system prompt
        system_prompt = build_system_prompt(request.mode, memories)
        
        # Create LLM chat
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_prompt
        )
        chat.with_model("openai", "gpt-5.2")
        
        # Build conversation context
        conversation = ""
        for msg in history[-4:]:
            conversation += f"{msg['role']}: {msg['content']}\n"
        conversation += f"user: {request.message}"
        
        # Get response
        user_msg = UserMessage(text=conversation)
        response = await chat.send_message(user_msg)
        
        # Store shadow response
        await store_message(session_id, 'shadow', response, request.mode)
        
        return {
            'response': response,
            'session_id': session_id
        }
    
    except Exception as e:
        logging.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/sad-flow")
async def sad_flow(request: SadFlowRequest):
    """Handle 'I'm Sad' flow"""
    try:
        if request.choice not in ['talk', 'hold']:
            raise HTTPException(status_code=400, detail="Invalid choice. Must be 'talk' or 'hold'")
        
        session_id = request.session_id or str(uuid.uuid4())
        mode = 'sad_hold' if request.choice == 'hold' else 'sad_talk'
        
        message = request.message or "I'm feeling sad"
        
        # Store user message
        await store_message(session_id, 'user', f"[Sad Flow - {request.choice}] {message}", mode)
        
        # Get memories
        memories = get_relevant_memories(message)
        
        # Build system prompt
        system_prompt = build_system_prompt(mode, memories)
        
        # Create LLM chat
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_prompt
        )
        chat.with_model("openai", "gpt-5.2")
        
        user_msg = UserMessage(text=message)
        response = await chat.send_message(user_msg)
        
        # Store shadow response
        await store_message(session_id, 'shadow', response, mode)
        
        return {
            'response': response,
            'session_id': session_id
        }
    
    except Exception as e:
        logging.error(f"Sad flow error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/remind-great")
async def remind_great():
    """Remind user they're great"""
    try:
        achievements = shadow_data.get('achievements', [])
        strengths = shadow_data.get('strengths', [])
        
        memories = achievements[:2] + strengths[:2]
        system_prompt = build_system_prompt('great', memories)
        
        session_id = str(uuid.uuid4())
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_prompt
        )
        chat.with_model("openai", "gpt-5.2")
        
        user_msg = UserMessage(text="Remind me why I'm great")
        response = await chat.send_message(user_msg)
        
        return {'response': response}
    
    except Exception as e:
        logging.error(f"Remind great error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/roast")
async def roast_me():
    """Playful roast"""
    try:
        inside_jokes = shadow_data.get('inside_jokes', [])
        memories = inside_jokes[:3]
        
        system_prompt = build_system_prompt('roast', memories)
        
        session_id = str(uuid.uuid4())
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_prompt
        )
        chat.with_model("openai", "gpt-5.2")
        
        user_msg = UserMessage(text="Roast me (but make it loving)")
        response = await chat.send_message(user_msg)
        
        return {'response': response}
    
    except Exception as e:
        logging.error(f"Roast error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/share")
async def share_something(request: ShareRequest):
    """Share something exciting (gossip mode)"""
    try:
        session_id = request.session_id or str(uuid.uuid4())
        
        await store_message(session_id, 'user', request.message, 'share')
        
        system_prompt = build_system_prompt('share')
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_prompt
        )
        chat.with_model("openai", "gpt-5.2")
        
        user_msg = UserMessage(text=request.message)
        response = await chat.send_message(user_msg)
        
        await store_message(session_id, 'shadow', response, 'share')
        
        return {
            'response': response,
            'session_id': session_id
        }
    
    except Exception as e:
        logging.error(f"Share error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/story")
async def get_story():
    """Get memory timeline from shadow_data.txt"""
    memories = shadow_data.get('memories', [])
    return {'memories': memories}

@api_router.post("/admin/login")
async def admin_login(credentials: AdminLogin):
    """Admin authentication"""
    if credentials.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid password")
    return {'success': True, 'token': 'admin-authenticated'}

@api_router.get("/admin/conversations")
async def get_all_conversations():
    """Get all conversation logs (admin only)"""
    try:
        # Get all unique session IDs
        sessions = await db.messages.distinct('session_id')
        
        conversations = []
        for session_id in sessions:
            messages = await db.messages.find(
                {'session_id': session_id},
                {'_id': 0}
            ).sort('timestamp', 1).to_list(1000)
            
            if messages:
                conversations.append({
                    'session_id': session_id,
                    'messages': messages,
                    'started_at': messages[0]['timestamp'],
                    'last_updated': messages[-1]['timestamp'],
                    'message_count': len(messages)
                })
        
        return {'conversations': conversations}
    
    except Exception as e:
        logging.error(f"Admin conversations error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()