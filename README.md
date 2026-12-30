# librelangue

A barebones, table-at-once language quiz desktop app built with Python + `pywebview`.

## Setup

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

## Desktop Shortcut (Windows)

Create a `librelangue` shortcut on your Desktop that launches the app
with `pythonw.exe` (GUI launcher, no console window):

```powershell
powershell -ExecutionPolicy Bypass -File .\create-shortcut.ps1
```

Then double-click **librelangue** on your Desktop. All paths in the
shortcut are derived from the script's location, so re-run it after
moving this folder to recreate a working shortcut.

For troubleshooting, use `launch.bat` instead — it runs with the
visible console (`python.exe`) so errors are shown rather than silent.

## Adding Quizzes

Drop any `.json` file into `quizzes/` using this format:

```json
{
  "id": "es-numbers-1-10",
  "language": "Spanish",
  "title": "Numbers 1-10",
  "description": "Type the Spanish word for each number.",
  "prompt_header": "Number",
  "answer_header": "Spanish",
  "items": [
    { "prompt": "1", "answers": ["uno"] }
  ]
}
```
