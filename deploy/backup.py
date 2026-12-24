"""Back up the IELTS SQLite database and check that the snapshot can be restored."""
import argparse
import os
from pathlib import Path
import sqlite3
import tempfile
from contextlib import closing
from datetime import datetime, timezone


def backup(source, folder):
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    with tempfile.TemporaryDirectory(dir=folder) as staging:
        snapshot = Path(staging) / "school.sqlite"
        with closing(sqlite3.connect(source.resolve().as_uri() + "?mode=ro", uri=True)) as db:
            with closing(sqlite3.connect(snapshot)) as target:
                db.backup(target)
        with closing(sqlite3.connect(snapshot)) as saved, closing(sqlite3.connect(":memory:")) as restored:
            saved.backup(restored)
            if restored.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                raise ValueError("SQLite restore integrity check failed")
            if restored.execute("PRAGMA foreign_key_check").fetchone():
                raise ValueError("Restored database contains broken references")
            restored.execute("SELECT id FROM users LIMIT 1").fetchone()
        snapshot.chmod(0o600)
        os.replace(snapshot, folder / ("school-" + stamp + ".sqlite"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    backup(args.source, args.folder)
