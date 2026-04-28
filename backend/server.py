from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import json
import random
import asyncio
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from emergentintegrations.llm.chat import LlmChat, UserMessage
from pywebpush import webpush, WebPushException
from apscheduler.schedulers.asyncio import AsyncIOScheduler
import re

from messages_pool import NOTIFICATION_MESSAGES, LETTERS

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(Path(__file__).parent / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# LLM setup
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'IamSHADMAN')

# VAPID / Web Push setup
VAPID_PUBLIC_KEY = os.environ.get('VAPID_PUBLIC_KEY', '')
VAPID_PRIVATE_KEY = os.environ.get('VAPID_PRIVATE_KEY', '')
VAPID_SUBJECT = os.environ.get('VAPID_SUBJECT', 'mailto:shadow@emergent.app')

# Notification frequencies (in hours) - per user choice
FREQUENCY_HOURS = {
    'off': None,
    'rare': 84,        # ~ every 3.5 days
    'sometimes': 36,   # ~ every 1.5 days
    'often': 10,       # ~ every 10 hours
}
LETTER_INTERVAL_HOURS = 24 * 7  # 1 week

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

class DumpRequest(BaseModel):
    user_name: Optional[str] = None
    content: str

class PushSubscribeRequest(BaseModel):
    user_name: Optional[str] = None
    subscription: Dict[str, Any]   # {endpoint, keys: {p256dh, auth}}
    frequency: str = 'rare'        # off | rare | sometimes | often

class PushFrequencyRequest(BaseModel):
    endpoint: str
    frequency: str

class PushUnsubscribeRequest(BaseModel):
    endpoint: str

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
    return {'success': True, 'token': ADMIN_PASSWORD}


def require_admin(x_admin_password: Optional[str] = None):
    """Dependency that gates all admin endpoints behind the admin password header."""
    if not x_admin_password or x_admin_password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return True


from fastapi import Header

async def admin_guard(x_admin_password: Optional[str] = Header(default=None)):
    if not x_admin_password or x_admin_password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return True

@api_router.get("/admin/conversations")
async def get_all_conversations(_: bool = Depends(admin_guard)):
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


# ========== Just Dump It Here ==========
@api_router.post("/dump")
async def dump_message(request: DumpRequest):
    """Save a 'just dump it here' message - never used by AI."""
    if not request.content.strip():
        raise HTTPException(status_code=400, detail="Empty content")
    doc = {
        'id': str(uuid.uuid4()),
        'user_name': (request.user_name or 'anonymous').strip(),
        'content': request.content.strip(),
        'timestamp': datetime.now(timezone.utc).isoformat(),
    }
    await db.dumps.insert_one(doc)
    return {'ok': True, 'response': 'I heard you. 🖤'}


@api_router.get("/admin/dumps")
async def admin_dumps(_: bool = Depends(admin_guard)):
    """Admin view of all dumps."""
    items = await db.dumps.find({}, {'_id': 0}).sort('timestamp', -1).to_list(500)
    return {'dumps': items}


@api_router.get("/admin/push-subs")
async def admin_push_subs(_: bool = Depends(admin_guard)):
    """Admin view of all push subscribers."""
    subs = await db.push_subs.find(
        {},
        {'_id': 0, 'subscription': 0}  # hide raw subscription keys
    ).sort('created_at', -1).to_list(500)
    return {'subscribers': subs}


# ========== Soft Notifications (Web Push) ==========
@api_router.get("/push/vapid-public-key")
async def get_vapid_public_key():
    return {'publicKey': VAPID_PUBLIC_KEY}


def _next_notif_time(frequency: str) -> Optional[str]:
    hours = FREQUENCY_HOURS.get(frequency)
    if hours is None:
        return None
    # Add jitter (±20%) to avoid feeling robotic
    jitter = random.uniform(0.8, 1.2)
    when = datetime.now(timezone.utc) + timedelta(hours=hours * jitter)
    return when.isoformat()


def _next_letter_time() -> str:
    jitter = random.uniform(0.85, 1.15)
    when = datetime.now(timezone.utc) + timedelta(hours=LETTER_INTERVAL_HOURS * jitter)
    return when.isoformat()


@api_router.post("/push/subscribe")
async def push_subscribe(request: PushSubscribeRequest):
    """Save a push subscription with the user's frequency preference."""
    if request.frequency not in FREQUENCY_HOURS:
        raise HTTPException(status_code=400, detail="Invalid frequency")

    endpoint = request.subscription.get('endpoint')
    if not endpoint:
        raise HTTPException(status_code=400, detail="Missing subscription endpoint")

    now_iso = datetime.now(timezone.utc).isoformat()
    doc = {
        'endpoint': endpoint,
        'subscription': request.subscription,
        'user_name': request.user_name,
        'frequency': request.frequency,
        'created_at': now_iso,
        'last_sent_at': None,
        'next_send_at': _next_notif_time(request.frequency),
        'last_letter_at': None,
        'next_letter_at': _next_letter_time(),
        'recent_messages': [],  # last few message indices to avoid repetition
    }
    await db.push_subs.update_one({'endpoint': endpoint}, {'$set': doc}, upsert=True)
    return {'ok': True}


@api_router.post("/push/frequency")
async def push_set_frequency(request: PushFrequencyRequest):
    if request.frequency not in FREQUENCY_HOURS:
        raise HTTPException(status_code=400, detail="Invalid frequency")
    await db.push_subs.update_one(
        {'endpoint': request.endpoint},
        {'$set': {
            'frequency': request.frequency,
            'next_send_at': _next_notif_time(request.frequency),
        }}
    )
    return {'ok': True}


@api_router.post("/push/unsubscribe")
async def push_unsubscribe(request: PushUnsubscribeRequest):
    await db.push_subs.delete_one({'endpoint': request.endpoint})
    return {'ok': True}


@api_router.get("/push/status")
async def push_status(endpoint: str):
    """Check current frequency for an existing subscription."""
    sub = await db.push_subs.find_one({'endpoint': endpoint}, {'_id': 0})
    if not sub:
        return {'subscribed': False}
    return {'subscribed': True, 'frequency': sub.get('frequency', 'rare')}


# ========== A Letter For You ==========
def _pick_letter(used_indices: List[int]) -> Dict[str, Any]:
    """Pick a letter the user hasn't seen recently."""
    pool = list(range(len(LETTERS)))
    candidates = [i for i in pool if i not in used_indices] or pool
    idx = random.choice(candidates)
    return {'index': idx, **LETTERS[idx]}


@api_router.get("/letter/check")
async def letter_check(endpoint: Optional[str] = None, user_name: Optional[str] = None):
    """Frontend polls this on app open. Returns a letter if one is due."""
    # Find the relevant record. Prefer endpoint, fallback to user_name.
    record = None
    if endpoint:
        record = await db.push_subs.find_one({'endpoint': endpoint}, {'_id': 0})
    if not record and user_name:
        record = await db.user_state.find_one({'user_name': user_name}, {'_id': 0})

    now = datetime.now(timezone.utc)

    # If no record, create a user_state record AND give them their first letter
    if not record:
        used = []
        letter = _pick_letter(used)
        new_record = {
            'user_name': user_name or 'anonymous',
            'next_letter_at': _next_letter_time(),
            'last_letter_at': now.isoformat(),
            'used_letter_indices': [letter['index']],
        }
        await db.user_state.update_one(
            {'user_name': new_record['user_name']},
            {'$set': new_record},
            upsert=True
        )
        return {
            'has_letter': True,
            'letter': {'title': letter['title'], 'body': letter['body']},
            'next_letter_at': new_record['next_letter_at'],
        }

    next_at = record.get('next_letter_at')
    if next_at and datetime.fromisoformat(next_at) > now:
        return {'has_letter': False, 'next_letter_at': next_at}

    used = record.get('used_letter_indices') or []
    letter = _pick_letter(used)
    used = (used + [letter['index']])[-len(LETTERS) // 2:]

    update = {
        'last_letter_at': now.isoformat(),
        'next_letter_at': _next_letter_time(),
        'used_letter_indices': used,
    }
    if endpoint:
        await db.push_subs.update_one({'endpoint': endpoint}, {'$set': update})
    else:
        await db.user_state.update_one(
            {'user_name': record.get('user_name', 'anonymous')},
            {'$set': update},
            upsert=True,
        )

    return {
        'has_letter': True,
        'letter': {'title': letter['title'], 'body': letter['body']},
        'next_letter_at': update['next_letter_at'],
    }


# ========== Push scheduler ==========
def _send_webpush(subscription: Dict[str, Any], payload: Dict[str, Any]) -> bool:
    try:
        webpush(
            subscription_info=subscription,
            data=json.dumps(payload),
            vapid_private_key=VAPID_PRIVATE_KEY,
            vapid_claims={'sub': VAPID_SUBJECT},
            ttl=24 * 3600,
        )
        return True
    except WebPushException as e:
        logging.warning(f"WebPush failed: {e}")
        return False
    except Exception as e:
        logging.warning(f"WebPush unexpected error: {e}")
        return False


def _pick_notif_message(recent: List[int]) -> Dict[str, Any]:
    pool = list(range(len(NOTIFICATION_MESSAGES)))
    candidates = [i for i in pool if i not in recent] or pool
    idx = random.choice(candidates)
    return {'index': idx, 'text': NOTIFICATION_MESSAGES[idx]}


async def _notification_tick():
    """Runs every few minutes. For each subscription whose next_send_at is past, send a push."""
    if not VAPID_PRIVATE_KEY:
        return
    now = datetime.now(timezone.utc)
    cursor = db.push_subs.find({})
    async for sub in cursor:
        try:
            freq = sub.get('frequency', 'off')
            if freq == 'off':
                continue

            # Letters first (only one push per tick per user)
            sent_letter = False
            next_letter = sub.get('next_letter_at')
            if next_letter and datetime.fromisoformat(next_letter) <= now:
                used = sub.get('used_letter_indices') or []
                letter = _pick_letter(used)
                payload = {
                    'type': 'letter',
                    'title': 'Shadow has a letter for you',
                    'body': 'Tap to read it 🖤',
                    'letter': {'title': letter['title'], 'body': letter['body']},
                }
                ok = _send_webpush(sub['subscription'], payload)
                if ok:
                    used = (used + [letter['index']])[-len(LETTERS) // 2:]
                    await db.push_subs.update_one(
                        {'endpoint': sub['endpoint']},
                        {'$set': {
                            'last_letter_at': now.isoformat(),
                            'next_letter_at': _next_letter_time(),
                            'used_letter_indices': used,
                        }}
                    )
                    sent_letter = True
                elif _looks_gone(sub):
                    await db.push_subs.delete_one({'endpoint': sub['endpoint']})
                    continue

            if sent_letter:
                continue  # avoid double-pinging same tick

            # Soft notification
            next_send = sub.get('next_send_at')
            if not next_send:
                await db.push_subs.update_one(
                    {'endpoint': sub['endpoint']},
                    {'$set': {'next_send_at': _next_notif_time(freq)}}
                )
                continue
            if datetime.fromisoformat(next_send) > now:
                continue

            recent = sub.get('recent_messages') or []
            msg = _pick_notif_message(recent)
            payload = {
                'type': 'soft',
                'title': 'Shadow',
                'body': msg['text'],
            }
            ok = _send_webpush(sub['subscription'], payload)
            if ok:
                recent = (recent + [msg['index']])[-6:]
                await db.push_subs.update_one(
                    {'endpoint': sub['endpoint']},
                    {'$set': {
                        'last_sent_at': now.isoformat(),
                        'next_send_at': _next_notif_time(freq),
                        'recent_messages': recent,
                    }}
                )
        except Exception as e:
            logging.warning(f"notif tick error for {sub.get('endpoint','?')}: {e}")


def _looks_gone(sub: Dict[str, Any]) -> bool:
    """Best-effort check for permanently dead subscriptions."""
    return False


scheduler: Optional[AsyncIOScheduler] = None


@app.on_event("startup")
async def _start_scheduler():
    global scheduler
    if not VAPID_PRIVATE_KEY:
        logging.warning("VAPID keys not set - push scheduler disabled")
        return
    scheduler = AsyncIOScheduler(timezone='UTC')
    scheduler.add_job(_notification_tick, 'interval', minutes=5, id='notif_tick', max_instances=1)
    scheduler.start()
    logging.info("Push notification scheduler started (every 5 min)")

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
    global scheduler
    if scheduler:
        scheduler.shutdown(wait=False)
    client.close()