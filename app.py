from __future__ import annotations

import json
from pathlib import Path
import webview

BASE_DIR = Path(__file__).resolve().parent
QUIZZES_DIR = BASE_DIR / "quizzes"
INDEX_HTML = BASE_DIR / "web" / "index.html"


def _load_quiz_file(path: Path) -> dict | None:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None

    if not isinstance(data, dict) or not isinstance(data.get("items"), list):
        return None

    data.setdefault("id", path.stem)
    data.setdefault("language", "Other")
    data.setdefault("title", path.stem)
    data.setdefault("description", "")
    data.setdefault("prompt_header", "Prompt")
    data.setdefault("answer_header", "Answer")
    return data


class QuizAPI:
    """Bridge exposed to the HTML/JS UI via window.pywebview.api."""

    def list_quizzes(self) -> list[dict]:
        if not QUIZZES_DIR.exists():
            return []

        quizzes: list[dict] = []
        for path in sorted(QUIZZES_DIR.glob("*.json")):
            data = _load_quiz_file(path)
            if data is None:
                continue
            quizzes.append(
                {
                    "id": data["id"],
                    "language": data["language"],
                    "title": data["title"],
                    "item_count": len(data["items"]),
                }
            )

        quizzes.sort(key=lambda q: (q["language"].lower(), q["title"].lower()))
        return quizzes

    def get_quiz(self, quiz_id: str) -> dict | None:
        if not QUIZZES_DIR.exists():
            return None

        for path in sorted(QUIZZES_DIR.glob("*.json")):
            data = _load_quiz_file(path)
            if data is not None and data["id"] == quiz_id:
                return data
        return None


def _bring_to_front(window: webview.Window) -> None:
    window.events.loaded.wait(10)
    window.on_top = False


def main() -> None:
    print("Starting librelangue (close the window to exit)...", flush=True)
    api = QuizAPI()
    window = webview.create_window(
        title="librelangue",
        url=INDEX_HTML.as_uri(),
        js_api=api,
        width=920,
        height=720,
        min_size=(640, 480),
        on_top=True,
    )
    webview.start(_bring_to_front, window)


if __name__ == "__main__":
    main()
