from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import json
import re
import random
import logging
import uuid
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI()
api_router = APIRouter(prefix="/api")


# =========================
# Pydantic Models
# =========================
class Chapter(BaseModel):
    title: str
    content: str


class Story(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    topic: str
    genre: str
    size: str
    dice: int
    chapters: List[Chapter]
    word_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class GenerateRequest(BaseModel):
    dice: int = Field(ge=1, le=6)
    size: str = Field(default="medium")  # short, medium, long, epic


class SaveStoryRequest(BaseModel):
    title: str
    topic: str
    genre: str
    size: str
    dice: int
    chapters: List[Chapter]
    word_count: int = 0


# =========================
# Story generation helpers
# =========================
SIZE_CONFIG = {
    "short": {"chapters": 2, "words_per_chapter": 180, "label": "Short"},
    "medium": {"chapters": 4, "words_per_chapter": 280, "label": "Medium"},
    "long": {"chapters": 6, "words_per_chapter": 420, "label": "Long"},
    "epic": {"chapters": 10, "words_per_chapter": 600, "label": "Epic"},
}

GENRES = [
    "Cyberpunk Noir", "Cosmic Horror", "Dark Fantasy", "Post-Apocalyptic",
    "Underground Mystery", "Time-Bending Sci-Fi", "Gritty Western", "Urban Legend",
    "Heist Thriller", "Folk Horror", "Steampunk Rebellion", "Dystopian Drama",
    "Supernatural Detective", "Lost World Adventure", "Psychological Suspense",
    "Vampire Gothic", "Industrial Espionage", "Mythic Reimagining",
    "Wasteland Survival", "Occult Conspiracy",
]

TOPIC_SEEDS = [
    "a forgotten subway station that whispers names",
    "a hacker who finds a memory that isn't theirs",
    "an underground auction selling stolen dreams",
    "a courier carrying a package that hums at midnight",
    "a city where the rain falls upward once a year",
    "a tattoo artist whose ink rewrites memories",
    "a bartender brewing drinks that summon the dead",
    "a detective investigating crimes that haven't happened yet",
    "a librarian guarding books written by ghosts",
    "an exiled engineer rebuilding a broken machine god",
    "a smuggler running contraband across dimensions",
    "an arcade where the high scores predict the future",
    "a radio broadcast that only plays at 3:33 AM",
    "a clockmaker who repairs stolen time",
    "a graffiti artist whose murals come alive at night",
    "a chef cooking with ingredients from a dead world",
    "a getaway driver who can't remember the heist",
    "a monk-assassin in a neon-drenched megacity",
    "a forensic dreamwalker hunting a serial nightmare",
    "a rebel pilot smuggling refugees through black holes",
    "a botanist tending a garden of impossible plants",
    "an exorcist with stage fright performing live on TV",
    "a thief stealing the last sunset on Earth",
    "a mortician who hears confessions from the dead",
    "an archeologist unearthing a city that shouldn't exist",
]


def random_topic():
    return random.choice(TOPIC_SEEDS)


def random_genre():
    return random.choice(GENRES)


def _strip_code_fence(text: str) -> str:
    text = text.strip()
    # remove ```json ... ``` or ``` ... ```
    fence = re.match(r"^```(?:json)?\s*([\s\S]*?)\s*```$", text, re.IGNORECASE)
    if fence:
        return fence.group(1).strip()
    return text


def _extract_json(text: str) -> dict:
    text = _strip_code_fence(text)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # find first { ... } block
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1 and end > start:
            return json.loads(text[start:end + 1])
        raise


async def generate_story_with_ai(dice: int, size: str) -> dict:
    if size not in SIZE_CONFIG:
        size = "medium"
    cfg = SIZE_CONFIG[size]
    topic = random_topic()
    genre = random_genre()

    system_msg = (
        "You are an underground storyteller. Write raw, atmospheric, gritty fiction "
        "with vivid imagery and edgy tone. Respond ONLY with valid JSON, no commentary, no markdown."
    )

    user_prompt = f"""Write a {cfg['label']} story.

DICE ROLL (1-6): {dice}  -> use this as a chaos/intensity dial. Higher = wilder, darker, more unexpected twists.
GENRE: {genre}
TOPIC SEED: {topic}
TARGET STRUCTURE: exactly {cfg['chapters']} chapters, each ~{cfg['words_per_chapter']} words.

Return STRICT JSON in this exact schema:
{{
  "title": "A short evocative title (no quotes inside)",
  "chapters": [
    {{"title": "Chapter title", "content": "Full chapter prose..."}},
    ...
  ]
}}

Rules:
- Title must fit the story.
- Each chapter must have a distinctive title (not 'Chapter 1').
- Chapters must form a coherent narrative arc (hook -> rising -> climax -> resolution).
- No author notes, no preamble, no markdown. JSON only.
"""

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"story-{uuid.uuid4()}",
        system_message=system_msg,
    ).with_model("gemini", "gemini-3-flash-preview")

    response = await chat.send_message(UserMessage(text=user_prompt))
    data = _extract_json(response)

    chapters_raw = data.get("chapters", [])
    chapters = []
    for ch in chapters_raw:
        chapters.append(Chapter(
            title=str(ch.get("title", "Untitled")).strip(),
            content=str(ch.get("content", "")).strip(),
        ))
    if not chapters:
        raise ValueError("AI returned no chapters")

    word_count = sum(len(c.content.split()) for c in chapters)
    title = str(data.get("title", "Untitled Story")).strip().strip('"')

    return {
        "title": title,
        "topic": topic,
        "genre": genre,
        "size": size,
        "dice": dice,
        "chapters": [c.model_dump() for c in chapters],
        "word_count": word_count,
    }


# =========================
# Routes
# =========================
@api_router.get("/")
async def root():
    return {"message": "Story Generator API"}


@api_router.post("/stories/generate")
async def generate_story(payload: GenerateRequest):
    try:
        story = await generate_story_with_ai(payload.dice, payload.size)
        return story
    except Exception as e:
        logging.exception("Story generation failed")
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(e)}")


@api_router.post("/stories", response_model=Story)
async def save_story(payload: SaveStoryRequest):
    story = Story(**payload.model_dump())
    doc = story.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.stories.insert_one(doc)
    return story


@api_router.get("/stories", response_model=List[Story])
async def list_stories():
    docs = await db.stories.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    for d in docs:
        if isinstance(d.get('created_at'), str):
            d['created_at'] = datetime.fromisoformat(d['created_at'])
    return docs


@api_router.get("/stories/{story_id}", response_model=Story)
async def get_story(story_id: str):
    doc = await db.stories.find_one({"id": story_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Story not found")
    if isinstance(doc.get('created_at'), str):
        doc['created_at'] = datetime.fromisoformat(doc['created_at'])
    return doc


@api_router.delete("/stories/{story_id}")
async def delete_story(story_id: str):
    result = await db.stories.delete_one({"id": story_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Story not found")
    return {"deleted": True, "id": story_id}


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
