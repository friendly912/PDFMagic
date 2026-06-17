"""
In-memory job store for processed PDFs.
In production this would be replaced by object storage (S3, GCS, etc.)
and a persistent database.
"""

import time
from dataclasses import dataclass, field


@dataclass
class Job:
    job_id: str
    filename: str
    pdf_bytes: bytes
    created_at: float = field(default_factory=time.time)


# Simple in-memory store: job_id -> Job
_store: dict[str, Job] = {}

# TTL in seconds (1 hour)
_TTL = 3600


def save_job(job_id: str, filename: str, pdf_bytes: bytes) -> None:
    _evict_expired()
    _store[job_id] = Job(job_id=job_id, filename=filename, pdf_bytes=pdf_bytes)


def get_job(job_id: str) -> Job | None:
    _evict_expired()
    return _store.get(job_id)


def _evict_expired() -> None:
    now = time.time()
    expired = [jid for jid, job in _store.items() if now - job.created_at > _TTL]
    for jid in expired:
        del _store[jid]
