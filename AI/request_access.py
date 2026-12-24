"""Resolve the caller through the existing browser or bearer session contract."""

from contextlib import closing
import os

from AI.auth import get_user_for_token
from AI.sql_catalog import connect
from AI.web_accounts import session_hash


def verified_identity(headers):
    token_hash = session_hash(headers)
    if not token_hash:
        return None
    if headers.get("Authorization") is not None:
        user = get_user_for_token(headers["Authorization"].split()[1])
        return (user.get("role"), user.get("user_id") or token_hash) if user else None
    server = os.environ.get("NVIP_SQL_SERVER")
    if not server:
        raise RuntimeError("Browser account database unavailable")
    with closing(connect(server)) as db, closing(db.cursor()) as cursor:
        db.timeout = 10
        row = cursor.execute("EXEC auth.WebSession ?", token_hash).fetchone()
        return (row.role, getattr(row, "user_id", None) or token_hash) if row else None
