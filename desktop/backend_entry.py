"""PyInstaller entrypoint that lets Pydantic load the per-user .env as configured."""

import os

import uvicorn

from app.main import app


def main() -> None:
    uvicorn.run(
        app,
        host=os.environ.get("HOST", "127.0.0.1"),
        port=int(os.environ.get("PORT", "8765")),
        log_level="info",
    )


if __name__ == "__main__":
    main()
