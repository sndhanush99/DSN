import sqlite3
import time
from contextlib import closing
from pathlib import Path


class QuotaExceeded(Exception):
    def __init__(self, retry_after: int):
        self.retry_after = retry_after
        super().__init__("Request budget exhausted")


# Requests and estimated input bytes, rolling 60 seconds and 24 hours.
# Byte budget is intentionally conservative but is not a provider token count.
LIMITS = {
    "chat": (10, 400, 40_000),
    "generation": (10, 400, 150_000),
    "embedding": (60, 800, 24_000),
    "peer": (4, 60, 16_000),
}


class Budget:
    def __init__(self, path: Path, clock=time.time):
        self.path = path
        self.clock = clock

    def reserve_chat(self, peer: str, size: int) -> None:
        self.reserve(peer, size)
        self.reserve("chat", size)

    def reserve(self, bucket: str, size: int = 0) -> None:
        kind = "peer" if bucket.startswith("peer:") else bucket
        rpm, rpd, bytes_per_minute = LIMITS[kind]
        if size < 0 or size > bytes_per_minute:
            raise QuotaExceeded(60)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        now = self.clock()
        with closing(sqlite3.connect(self.path, timeout=5)) as db, db:
            db.execute(
                "CREATE TABLE IF NOT EXISTS usage (bucket TEXT, ts REAL, size INTEGER)"
            )
            db.execute(
                "CREATE INDEX IF NOT EXISTS usage_bucket_ts ON usage(bucket, ts)"
            )
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM usage WHERE ts <= ?", (now - 86400,))
            day = db.execute(
                "SELECT COUNT(*), MIN(ts) FROM usage WHERE bucket = ?",
                (bucket,),
            ).fetchone()
            minute = db.execute(
                "SELECT COUNT(*), COALESCE(SUM(size), 0) FROM usage "
                "WHERE bucket = ? AND ts > ?",
                (bucket, now - 60),
            ).fetchone()
            if day[0] >= rpd:
                raise QuotaExceeded(max(1, int(day[1] + 86400 - now) + 1))
            if minute[0] >= rpm or minute[1] + size > bytes_per_minute:
                raise QuotaExceeded(61)
            db.execute("INSERT INTO usage VALUES (?, ?, ?)", (bucket, now, size))
