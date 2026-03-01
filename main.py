"""
Brooke & Jeffrey Podcast Player - Pure Standard Library Backend
A modern web API for serving podcast episodes with categorization and search.
Uses only Python's standard library.
"""

import json
import re
import html
import random
from datetime import datetime
from email.utils import parsedate_to_datetime
from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from typing import List, Dict, Optional, Any, Tuple

# ------------------------------------------------------------
# Data structures and helpers (unchanged from original)
# ------------------------------------------------------------

class CategoryPattern:
    def __init__(self, prefix: str, id: str, display_name: str):
        self.prefix = prefix
        self.id = id
        self.display_name = display_name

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

def categorize_title(title: str) -> Tuple[str, str]:
    """Determine category from title prefix."""
    title = title.strip()
    for pattern in CATEGORY_PATTERNS:
        if title.startswith(pattern.prefix):
            return pattern.id, pattern.display_name
    return "other", "Other"

def clean_html(html_content: str) -> str:
    """Strip HTML tags and decode entities using standard library."""
    if not html_content:
        return ""
    # Decode HTML entities
    text = html.unescape(html_content)
    # Remove tags with a simple regex (approximate, but sufficient for podcast descriptions)
    text = re.sub(r'<[^>]+>', ' ', text)
    # Collapse whitespace
    return ' '.join(text.split())

def parse_date(date_str: str) -> str:
    """Parse RSS date format to ISO 8601 using email.utils."""
    try:
        dt = parsedate_to_datetime(date_str)
        if dt:
            return dt.isoformat()
    except Exception:
        pass
    return date_str  # fallback

def load_podcasts() -> Tuple[List[Dict[str, Any]], Dict[str, Dict]]:
    """Load and process podcast data from podcasts.json."""
    data_path = Path("podcasts.json")
    if not data_path.exists():
        print(f"Warning: {data_path} not found. Using empty database.")
        return [], {}

    with open(data_path, "r", encoding="utf-8") as f:
        raw_data = json.load(f)

    episodes = []
    category_counts: Dict[str, int] = {}

    for idx, ep in enumerate(raw_data):
        cat_id, cat_name = categorize_title(ep["title"])
        category_counts[cat_id] = category_counts.get(cat_id, 0) + 1

        pub_iso = parse_date(ep["pub_date"])
        try:
            formatted_date = datetime.fromisoformat(pub_iso).strftime("%b %d, %Y")
        except Exception:
            formatted_date = "Unknown"

        processed = {
            "id": idx,
            "title": ep["title"],
            "audio_url": ep["audio_url"],
            "pub_date": pub_iso,
            "description": ep.get("description", ""),
            "clean_description": clean_html(ep.get("description", "")),
            "category": cat_id,
            "category_display": cat_name,
            "formatted_date": formatted_date
        }
        episodes.append(processed)

    # Sort by date (newest first)
    episodes.sort(key=lambda x: x["pub_date"], reverse=True)

    # Build categories response
    categories = {
        cat_id: {
            "id": cat_id,
            "name": next((p.display_name for p in CATEGORY_PATTERNS if p.id == cat_id), cat_id),
            "count": count
        }
        for cat_id, count in category_counts.items()
    }

    print(f"Loaded {len(episodes)} episodes across {len(categories)} categories")
    return episodes, categories

# Global in‑memory database (loaded at startup)
episodes_db: List[Dict[str, Any]] = []
categories_stats: Dict[str, Dict] = {}

# ------------------------------------------------------------
# Custom HTTP Request Handler
# ------------------------------------------------------------

class PodcastHTTPRequestHandler(BaseHTTPRequestHandler):
    """Handles HTTP requests for the podcast API and static files."""

    # Protocol version for persistent connections
    protocol_version = 'HTTP/1.1'

    def _send_json_response(self, data: Any, status: int = 200):
        """Send a JSON response with appropriate headers."""
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))

    def _send_error(self, status: int, message: str):
        """Send a JSON error response."""
        self._send_json_response({"detail": message}, status)

    def do_OPTIONS(self):
        """Handle CORS preflight requests."""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        """Route GET requests to appropriate handlers."""
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)

        # Serve static files under /static
        if path.startswith('/static/'):
            self._serve_static(path)
            return

        # API routes
        if path == '/':
            self._serve_index()
        elif path == '/api/categories':
            self._handle_categories()
        elif path == '/api/episodes':
            self._handle_episodes(query)
        elif path == '/api/episodes/search':
            self._handle_search(query)
        elif path.startswith('/api/episodes/') and len(path) > len('/api/episodes/'):
            # Extract episode ID from /api/episodes/{id}
            try:
                episode_id = int(path.split('/')[-1])
                self._handle_episode_by_id(episode_id)
            except ValueError:
                self._send_error(400, "Invalid episode ID")
        elif path == '/api/playlist/next':
            self._handle_next(query)
        elif path == '/api/playlist/previous':
            self._handle_previous(query)
        else:
            self._send_error(404, "Not found")

    def _serve_static(self, path: str):
        """Serve files from the 'static' directory."""
        # Remove leading '/static/'
        relative_path = path[8:]  # len('/static/') == 8
        file_path = Path("static") / relative_path
        if not file_path.exists() or not file_path.is_file():
            self._send_error(404, "Static file not found")
            return

        # Guess content type based on extension
        ext = file_path.suffix.lower()
        content_type = {
            '.html': 'text/html',
            '.css': 'text/css',
            '.js': 'application/javascript',
            '.json': 'application/json',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.gif': 'image/gif',
            '.svg': 'image/svg+xml',
            '.ico': 'image/x-icon',
        }.get(ext, 'application/octet-stream')

        self.send_response(200)
        self.send_header('Content-Type', content_type)
        self.end_headers()
        with open(file_path, 'rb') as f:
            self.wfile.write(f.read())

    def _serve_index(self):
        """Serve the main index.html from static folder."""
        index_path = Path("static/index.html")
        if not index_path.exists():
            # Fallback simple HTML
            html = """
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
            self.send_response(200)
            self.send_header('Content-Type', 'text/html')
            self.end_headers()
            self.wfile.write(html.encode('utf-8'))
            return

        self._serve_static('/static/index.html')

    # ------------------------------------------------------------------
    # API Handlers (mirror the original FastAPI endpoints)
    # ------------------------------------------------------------------

    def _handle_categories(self):
        """GET /api/categories"""
        sorted_cats = sorted(
            categories_stats.values(),
            key=lambda x: (-x["count"], x["name"])
        )
        self._send_json_response({"categories": sorted_cats})

    def _handle_episodes(self, query: Dict):
        """GET /api/episodes with optional category, limit, offset"""
        category = query.get('category', [None])[0]
        try:
            limit = int(query.get('limit', [50])[0])
        except ValueError:
            limit = 50
        limit = max(1, min(200, limit))

        try:
            offset = int(query.get('offset', [0])[0])
        except ValueError:
            offset = 0
        offset = max(0, offset)

        if category and category != "all":
            filtered = [ep for ep in episodes_db if ep["category"] == category]
        else:
            filtered = episodes_db

        total = len(filtered)
        paginated = filtered[offset:offset + limit]

        self._send_json_response({
            "episodes": paginated,
            "total": total,
            "limit": limit,
            "offset": offset,
            "has_more": offset + limit < total
        })

    def _handle_search(self, query: Dict):
        """GET /api/episodes/search?q=..."""
        q_list = query.get('q', [])
        if not q_list:
            self._send_error(400, "Missing search query 'q'")
            return
        q = q_list[0].strip().lower()
        if not q:
            self._send_error(400, "Search query cannot be empty")
            return

        results: Dict[str, List[Dict]] = {}
        for ep in episodes_db:
            searchable = f"{ep['title']} {ep['clean_description']}".lower()
            if q in searchable:
                cat = ep["category"]
                results.setdefault(cat, []).append(ep)

        # Format grouped by category
        formatted_results = []
        for cat_id, eps in sorted(results.items(), key=lambda x: -len(x[1])):
            cat_info = categories_stats.get(cat_id, {"id": cat_id, "name": cat_id, "count": len(eps)})
            formatted_results.append({
                "category": cat_info,
                "episodes": eps
            })

        self._send_json_response({
            "query": q,
            "results": formatted_results,
            "total_matches": sum(len(eps) for eps in results.values())
        })

    def _handle_episode_by_id(self, episode_id: int):
        """GET /api/episodes/{episode_id}"""
        for ep in episodes_db:
            if ep["id"] == episode_id:
                self._send_json_response(ep)
                return
        self._send_error(404, "Episode not found")

    def _handle_next(self, query: Dict):
        """GET /api/playlist/next?current_id=...&category=...&shuffle=..."""
        try:
            current_id = int(query.get('current_id', [None])[0])
        except (TypeError, ValueError):
            self._send_error(400, "Missing or invalid current_id")
            return

        category = query.get('category', [None])[0]
        shuffle = query.get('shuffle', ['false'])[0].lower() == 'true'

        if category and category != "all":
            context_eps = [ep for ep in episodes_db if ep["category"] == category]
        else:
            context_eps = episodes_db

        if not context_eps:
            self._send_error(404, "No episodes in context")
            return

        # Find current index
        current_idx = -1
        for i, ep in enumerate(context_eps):
            if ep["id"] == current_id:
                current_idx = i
                break

        if current_idx == -1:
            # Current not found, return first episode
            self._send_json_response({"next": context_eps[0]})
            return

        if shuffle:
            remaining = context_eps[:current_idx] + context_eps[current_idx + 1:]
            if remaining:
                nxt = random.choice(remaining)
            else:
                nxt = context_eps[current_idx]  # only one episode
            self._send_json_response({"next": nxt})
        else:
            next_idx = (current_idx + 1) % len(context_eps)
            self._send_json_response({"next": context_eps[next_idx]})

    def _handle_previous(self, query: Dict):
        """GET /api/playlist/previous?current_id=...&category=..."""
        try:
            current_id = int(query.get('current_id', [None])[0])
        except (TypeError, ValueError):
            self._send_error(400, "Missing or invalid current_id")
            return

        category = query.get('category', [None])[0]

        if category and category != "all":
            context_eps = [ep for ep in episodes_db if ep["category"] == category]
        else:
            context_eps = episodes_db

        if not context_eps:
            self._send_error(404, "No episodes in context")
            return

        current_idx = -1
        for i, ep in enumerate(context_eps):
            if ep["id"] == current_id:
                current_idx = i
                break

        if current_idx == -1:
            self._send_json_response({"previous": context_eps[-1]})
            return

        prev_idx = (current_idx - 1) % len(context_eps)
        self._send_json_response({"previous": context_eps[prev_idx]})

# ------------------------------------------------------------
# Server startup
# ------------------------------------------------------------

def run_server(host='0.0.0.0', port=8000):
    global episodes_db, categories_stats
    episodes_db, categories_stats = load_podcasts()

    server_address = (host, port)
    httpd = HTTPServer(server_address, PodcastHTTPRequestHandler)
    print(f"Starting server on http://{host}:{port}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        httpd.shutdown()

if __name__ == "__main__":
    run_server()