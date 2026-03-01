import json
import re
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Optional, Any
from dataclasses import dataclass, field

from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from bs4 import BeautifulSoup
from dateutil import parser as date_parser

app = FastAPI(
    title="Brooke & Jeffrey Podcast API",
    description="Spotify-like podcast player backend",
    version="1.0.0"
)

# Enable CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data storage
episodes_db: List[Dict[str, Any]] = []
categories_stats: Dict[str, int] = {}


@dataclass
class CategoryPattern:
    prefix: str
    id: str
    display_name: str


# Category definitions
CATEGORY_PATTERNS = [
    CategoryPattern("Second Date Update Classics:", "second-date-classic", "Second Date Classics"),
    CategoryPattern("Second Date Update UPDATE:", "second-date-update", "Second Date Updates"),
    CategoryPattern("Second Date Update:", "second-date", "Second Date"),
    CategoryPattern("Awkward Tuesday:", "awkward-tuesday", "Awkward Tuesday"),
    CategoryPattern("Awkward Thursday:", "awkward-thursday", "Awkward Thursday"),
    CategoryPattern("Textual Healing:", "textual-healing", "Textual Healing"),
    CategoryPattern("Closure Call:", "closure-call", "Closure Call"),
    CategoryPattern("Blind Love Is?", "blind-love", "Blind Love"),
    CategoryPattern("Brooke Breaks You Up:", "brooke-breaks-you-up", "Brooke Breaks You Up"),
    CategoryPattern("FULL SHOW:", "full-show", "Full Show"),
    CategoryPattern("Say Yes To The Ex:", "say-yes-to-the-ex", "Say Yes To The Ex"),
    CategoryPattern("Top 10 Loser Lines", "top-10", "Top 10"),
]


def categorize_title(title: str) -> tuple:
    """
    Determine category from title prefix.
    Returns (category_id, display_name)
    """
    title = title.strip()
    
    for pattern in CATEGORY_PATTERNS:
        if title.startswith(pattern.prefix):
            return pattern.id, pattern.display_name
    
    return "other", "Other"


def clean_html(html_content: str) -> str:
    """Strip HTML tags and decode entities."""
    if not html_content:
        return ""
    
    soup = BeautifulSoup(html_content, "html.parser")
    text = soup.get_text(separator=" ", strip=True)
    return " ".join(text.split())


def parse_date(date_str: str) -> str:
    """Parse RSS date format to ISO 8601."""
    try:
        dt = date_parser.parse(date_str)
        return dt.isoformat()
    except Exception:
        return date_str


def load_podcasts():
    """Load and process podcast data on startup."""
    global episodes_db, categories_stats
    
    data_path = Path("podcasts.json")
    
    if not data_path.exists():
        print(f"Warning: {data_path} not found. Using empty database.")
        episodes_db = []
        return
    
    with open(data_path, "r", encoding="utf-8") as f:
        raw_data = json.load(f)
    
    episodes_db = []
    category_counts: Dict[str, int] = {}
    
    for idx, ep in enumerate(raw_data):
        cat_id, cat_name = categorize_title(ep["title"])
        
        # Count categories
        category_counts[cat_id] = category_counts.get(cat_id, 0) + 1
        
        processed = {
            "id": idx,
            "title": ep["title"],
            "audio_url": ep["audio_url"],
            "pub_date": parse_date(ep["pub_date"]),
            "description": ep.get("description", ""),
            "clean_description": clean_html(ep.get("description", "")),
            "category": cat_id,
            "category_display": cat_name,
            "formatted_date": datetime.fromisoformat(
                parse_date(ep["pub_date"])
            ).strftime("%b %d, %Y") if parse_date(ep["pub_date"]) else "Unknown"
        }
        
        episodes_db.append(processed)
    
    # Sort episodes by date (newest first) within each category
    episodes_db.sort(key=lambda x: x["pub_date"], reverse=True)
    
    # Build categories response
    categories_stats = {
        cat_id: {
            "id": cat_id,
            "name": cat_name,
            "count": count
        }
        for cat_id, count in category_counts.items()
    }
    
    print(f"Loaded {len(episodes_db)} episodes across {len(categories_stats)} categories")


@app.on_event("startup")
async def startup_event():
    """Initialize data on startup."""
    load_podcasts()


@app.get("/api/categories")
async def get_categories():
    """
    Get all categories with episode counts.
    Returns list sorted by count (descending).
    """
    sorted_cats = sorted(
        categories_stats.values(),
        key=lambda x: (-x["count"], x["name"])
    )
    return {"categories": sorted_cats}


@app.get("/api/episodes")
async def get_episodes(
    category: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0)
):
    """
    Get episodes, optionally filtered by category.
    Supports pagination with limit and offset.
    """
    if category and category != "all":
        filtered = [ep for ep in episodes_db if ep["category"] == category]
    else:
        filtered = episodes_db
    
    total = len(filtered)
    paginated = filtered[offset:offset + limit]
    
    return {
        "episodes": paginated,
        "total": total,
        "limit": limit,
        "offset": offset,
        "has_more": offset + limit < total
    }


@app.get("/api/episodes/search")
async def search_episodes(q: str = Query(..., min_length=1)):
    """
    Search episodes by title and description.
    Returns results grouped by category.
    """
    query = q.lower().strip()
    results: Dict[str, List[Dict]] = {}
    
    for ep in episodes_db:
        searchable = f"{ep['title']} {ep['clean_description']}".lower()
        
        if query in searchable:
            cat = ep["category"]
            if cat not in results:
                results[cat] = []
            results[cat].append(ep)
    
    # Convert to list format with metadata
    formatted_results = []
    for cat_id, eps in sorted(results.items(), key=lambda x: -len(x[1])):
        cat_info = categories_stats.get(cat_id, {"id": cat_id, "name": cat_id, "count": len(eps)})
        formatted_results.append({
            "category": cat_info,
            "episodes": eps
        })
    
    return {
        "query": q,
        "results": formatted_results,
        "total_matches": sum(len(eps) for eps in results.values())
    }


@app.get("/api/episodes/{episode_id}")
async def get_episode(episode_id: int):
    """Get single episode details."""
    for ep in episodes_db:
        if ep["id"] == episode_id:
            return ep
    
    raise HTTPException(status_code=404, detail="Episode not found")


@app.get("/api/playlist/next")
async def get_next_episode(
    current_id: int,
    category: Optional[str] = None,
    shuffle: bool = False
):
    """
    Get the next episode in sequence.
    If category is provided, stay within that category.
    If shuffle is True, return random episode from same context.
    """
    # Determine the list we're navigating
    if category and category != "all":
        context_eps = [ep for ep in episodes_db if ep["category"] == category]
    else:
        context_eps = episodes_db
    
    if not context_eps:
        raise HTTPException(status_code=404, detail="No episodes in context")
    
    # Find current index
    current_idx = -1
    for i, ep in enumerate(context_eps):
        if ep["id"] == current_id:
            current_idx = i
            break
    
    if current_idx == -1:
        # Current not found in context, return first
        return {"next": context_eps[0]}
    
    if shuffle:
        import random
        # Get random episode excluding current
        remaining = context_eps[:current_idx] + context_eps[current_idx + 1:]
        if remaining:
            return {"next": random.choice(remaining)}
        return {"next": context_eps[current_idx]}  # Only one episode
    
    # Normal sequential
    next_idx = (current_idx + 1) % len(context_eps)
    return {"next": context_eps[next_idx]}


@app.get("/api/playlist/previous")
async def get_previous_episode(
    current_id: int,
    category: Optional[str] = None
):
    """Get the previous episode in sequence."""
    if category and category != "all":
        context_eps = [ep for ep in episodes_db if ep["category"] == category]
    else:
        context_eps = episodes_db
    
    if not context_eps:
        raise HTTPException(status_code=404, detail="No episodes in context")
    
    current_idx = -1
    for i, ep in enumerate(context_eps):
        if ep["id"] == current_id:
            current_idx = i
            break
    
    if current_idx == -1:
        return {"previous": context_eps[-1]}
    
    prev_idx = (current_idx - 1) % len(context_eps)
    return {"previous": context_eps[prev_idx]}


# Serve static files
app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/", response_class=HTMLResponse)
async def root():
    """Serve the main application page."""
    try:
        with open("static/index.html", "r", encoding="utf-8") as f:
            return f.read()
    except FileNotFoundError:
        return """
        <!DOCTYPE html>
        <html>
        <head><title>Podcast Player</title></head>
        <body>
            <h1>Welcome to Brooke & Jeffrey Podcast Player</h1>
            <p>Please ensure static files are properly configured.</p>
            <a href="/static/index.html">Go to App</a>
        </body>
        </html>
        """


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
