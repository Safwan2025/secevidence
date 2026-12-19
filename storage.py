"""Transactional durable workspace and public intelligence cache.
Postgres in hosted deployments, SQLite as a persistent local fallback.
No database credentials or private security records are exposed by public endpoints.
"""
from contextlib import contextmanager
import json
import os
from pathlib import Path
import sqlite3

SCHEMA = (
    "CREATE TABLE IF NOT EXISTS sec_documents (id TEXT PRIMARY KEY, payload TEXT NOT NULL)",
    "CREATE TABLE IF NOT EXISTS sec_counters (id TEXT PRIMARY KEY, count INTEGER NOT NULL)",
)

class Store:
    def __init__(self, url=None, path=None):
        self.url = url if url is not None else os.getenv("DATABASE_URL", "")
        self.path = path or os.getenv("SECEVIDENCE_DB_PATH", "./data/secevidence.sqlite3")
        self.kind = "postgresql" if self.url else "sqlite"
        if not self.url:
            Path(self.path).parent.mkdir(parents=True, exist_ok=True)
        self.init()

    @contextmanager
    def transaction(self):
        if self.url:
            import psycopg
            conn = psycopg.connect(self.url, connect_timeout=8)
        else:
            conn = sqlite3.connect(self.path, timeout=15)
            conn.execute("PRAGMA busy_timeout=15000")
        try:
            if not self.url:
                conn.execute("BEGIN IMMEDIATE")
            yield conn
            conn.commit()
        except BaseException:
            conn.rollback()
            raise
        finally:
            conn.close()

    def sql(self, conn, sql, args=()):
        return conn.execute(sql.replace("?", "%s") if self.url else sql, args)

    def init(self):
        with self.transaction() as con:
            for stmt in SCHEMA: self.sql(con, stmt)

    def read(self, key):
        with self.transaction() as con:
            row = self.sql(con, "SELECT payload FROM sec_documents WHERE id=?", (key,)).fetchone()
            return json.loads(row[0]) if row else None

    def write(self, key, value):
        with self.transaction() as con:
            self.sql(con, "INSERT INTO sec_documents(id,payload) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload", (key,json.dumps(value,ensure_ascii=False)))

    def edit(self, key, initial, fn):
        """One transaction + row lock prevents lost updates and stale review races."""
        with self.transaction() as con:
            self.sql(con, "INSERT INTO sec_documents(id,payload) VALUES(?,?) ON CONFLICT(id) DO NOTHING", (key,json.dumps(initial(),ensure_ascii=False)))
            row = self.sql(con, "SELECT payload FROM sec_documents WHERE id=?" + (" FOR UPDATE" if self.url else ""), (key,)).fetchone()
            new, result = fn(json.loads(row[0]))
            self.sql(con, "UPDATE sec_documents SET payload=? WHERE id=?", (json.dumps(new,ensure_ascii=False),key))
            return result

    def reserve(self, key, limit):
        """Lifetime bounded claim, even with multiple processes. Fail closed."""
        with self.transaction() as con:
            self.sql(con, "INSERT INTO sec_counters(id,count) VALUES(?,0) ON CONFLICT(id) DO NOTHING", (key,))
            row = self.sql(con, "UPDATE sec_counters SET count=count+1 WHERE id=? AND count<? RETURNING count", (key,limit)).fetchone()
            return row[0] if row else None

    def used(self,key):
        with self.transaction() as con:
            row=self.sql(con,"SELECT count FROM sec_counters WHERE id=?",(key,)).fetchone()
            return row[0] if row else 0
