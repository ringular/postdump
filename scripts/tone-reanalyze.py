#!/usr/bin/env python3
"""
Periodic tone re-analysis cron script for PostDump.
Queries SQLite for users with connected platform accounts,
then triggers POST /api/v1/tone-profile/analyze for each.
Silent when there's nothing to do.
"""

import json
import sqlite3
import subprocess
import sys
from pathlib import Path

BACKEND_URL = "http://localhost:3001"
DB_PATH = Path(os.path.expanduser("~/postdump/backend/dev.db"))


def is_backend_running() -> bool:
    """Check if the backend server is up."""
    try:
        result = subprocess.run(
            ["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}",
             f"{BACKEND_URL}/health"],
            capture_output=True, text=True, timeout=5,
        )
        return result.stdout.strip() == "200"
    except Exception:
        return False


def get_connected_accounts() -> list[tuple[str, str]]:
    """Query SQLite for (userId, platform) pairs with connected accounts."""
    if not DB_PATH.exists():
        return []
    try:
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.execute(
            "SELECT userId, provider FROM PlatformAccount WHERE isConnected = 1"
        )
        rows = cur.fetchall()
        conn.close()
        return rows
    except Exception:
        return []


def trigger_analysis(user_id: str, platform: str) -> bool:
    """Call the tone analyze endpoint."""
    try:
        result = subprocess.run(
            [
                "curl", "-s", "-f",
                "-X", "POST",
                f"{BACKEND_URL}/api/v1/tone-profile/analyze",
                "-H", "Content-Type: application/json",
                "-d", json.dumps({"userId": user_id, "platform": platform}),
            ],
            capture_output=True, text=True, timeout=60,
        )
        return result.returncode == 0
    except Exception:
        return False


def main():
    if not is_backend_running():
        # Backend down — silent, try again next tick
        return

    accounts = get_connected_accounts()
    if not accounts:
        return

    results = []
    for user_id, platform in accounts:
        ok = trigger_analysis(user_id, platform)
        results.append((user_id, platform, ok))

    if results:
        succeeded = sum(1 for _, _, ok in results if ok)
        total = len(results)
        print(f"Tone re-analysis: {succeeded}/{total} profiles updated")


if __name__ == "__main__":
    main()
