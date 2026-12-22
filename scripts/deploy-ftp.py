#!/usr/bin/env python3
"""Mirror a built static site to the Timeweb public_html over FTP.

Secrets come from environment variables, never command-line arguments:
  FTP_HOST, FTP_USER, FTP_PASSWORD, optional FTP_PORT (default 21).
"""

from __future__ import annotations

import ftplib
import os
import sys
from pathlib import Path


def require_env(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise SystemExit(f"Environment variable {name} is required")
    return value


def ensure_dir(ftp: ftplib.FTP, name: str) -> None:
    try:
        ftp.mkd(name)
    except ftplib.error_perm as error:
        if not str(error).startswith("550"):
            raise


def upload_tree(ftp: ftplib.FTP, local_dir: Path, remote_dir: str) -> tuple[int, int]:
    ftp.cwd(remote_dir)
    count = 0
    total_bytes = 0
    entries = sorted(local_dir.iterdir(), key=lambda item: (item.is_file(), item.name.lower()))
    for entry in entries:
        # Each recursive upload ends in its own directory, so return to the
        # parent before creating/uploading the next entry.
        ftp.cwd(remote_dir)
        if entry.is_dir():
            ensure_dir(ftp, entry.name)
            child_count, child_bytes = upload_tree(ftp, entry, f"{remote_dir}/{entry.name}")
            count += child_count
            total_bytes += child_bytes
        elif entry.is_file():
            with entry.open("rb") as file_handle:
                ftp.storbinary(f"STOR {entry.name}", file_handle)
            remote_size = ftp.size(entry.name)
            local_size = entry.stat().st_size
            if remote_size != local_size:
                raise RuntimeError(
                    f"Size mismatch for {remote_dir}/{entry.name}: local {local_size}, remote {remote_size}"
                )
            count += 1
            total_bytes += local_size
    return count, total_bytes


def main() -> None:
    source = Path(sys.argv[1] if len(sys.argv) > 1 else "dist").resolve()
    remote_root = sys.argv[2] if len(sys.argv) > 2 else "/public_html"
    if not source.is_dir() or not (source / "index.html").is_file():
        raise SystemExit(f"Built site not found at {source}")

    ftp = ftplib.FTP(timeout=30)
    ftp.connect(require_env("FTP_HOST"), int(os.environ.get("FTP_PORT", "21")))
    ftp.login(require_env("FTP_USER"), require_env("FTP_PASSWORD"))
    ftp.set_pasv(True)
    try:
        count, total_bytes = upload_tree(ftp, source, remote_root)
        print(f"FTP deploy OK: {count} files, {total_bytes} bytes -> {remote_root}")
    finally:
        try:
            ftp.quit()
        except Exception:
            ftp.close()


if __name__ == "__main__":
    main()
