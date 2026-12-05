#!/usr/bin/env python3
"""Fetch a role prompt from GitHub and optionally send it to an existing local OpenCode session.

Default: dry-run. No session is created. No shell commands are executed.
Run locally on BOTH hosts, each with its own role and existing session ID.
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
import hashlib

PROMPT_FILES = {
    "kali": "MISSION_KALI.md",
    "ubuntu": "MISSION_UBUNTU.md",
}


def http_request(url: str, *, data: bytes | None = None,
                 headers: dict[str, str] | None = None, timeout: int = 30):
    req = urllib.request.Request(
        url, data=data, headers=headers or {},
        method="POST" if data is not None else "GET"
    )
    with urllib.request.urlopen(req, timeout=timeout) as response:
        return response.status, response.read()


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Fetch a QES mission prompt and send it to an existing local OpenCode session."
    )
    parser.add_argument("--mission", default="QA486", help="Mission folder, e.g. QA486")
    parser.add_argument("--role", required=True, choices=sorted(PROMPT_FILES))
    parser.add_argument("--dispatch", action="store_true",
                        help="Send prompt to the configured existing OpenCode session.")
    parser.add_argument("--expected-sha256", default=os.getenv("QES_PROMPT_SHA256"))
    args = parser.parse_args()

    base = os.getenv("QES_GITHUB_RAW_BASE", "").rstrip("/")
    if not base:
        print("ERROR: QES_GITHUB_RAW_BASE is not configured.", file=sys.stderr)
        return 2

    # Restrict mission names to safe path characters; no traversal or URL injection.
    if not args.mission.replace("-", "").replace("_", "").isalnum():
        print("ERROR: invalid mission identifier.", file=sys.stderr)
        return 2

    prompt_name = PROMPT_FILES[args.role]
    url = f"{base}/{urllib.parse.quote(args.mission, safe='')}/{prompt_name}"
    try:
        status, raw = http_request(
            url, headers={"User-Agent": "QES-Mission-Dispatcher/1.0", "Accept": "text/plain"}
        )
    except (urllib.error.URLError, TimeoutError) as exc:
        print(f"ERROR: GitHub prompt fetch failed: {exc}", file=sys.stderr)
        return 3

    digest = hashlib.sha256(raw).hexdigest()
    if args.expected_sha256 and digest.lower() != args.expected_sha256.lower():
        print(f"ERROR: SHA-256 mismatch: expected {args.expected_sha256}, got {digest}", file=sys.stderr)
        return 4

    try:
        prompt = raw.decode("utf-8")
    except UnicodeDecodeError:
        print("ERROR: prompt is not valid UTF-8.", file=sys.stderr)
        return 4

    print(f"Mission: {args.mission}")
    print(f"Role: {args.role}")
    print(f"Prompt URL: {url}")
    print(f"Prompt SHA-256: {digest}")
    print(f"Prompt size: {len(raw)} bytes")

    if not args.dispatch:
        print("\nDRY-RUN: prompt fetched, not sent. Preview follows.\n")
        print(prompt)
        print("\nTo send, rerun with --dispatch after checking the prompt.")
        return 0

    server = os.getenv("OPENCODE_SERVER_URL", "http://127.0.0.1:4096").rstrip("/")
    parsed = urllib.parse.urlparse(server)
    if parsed.scheme not in ("http", "https") or parsed.hostname not in ("127.0.0.1", "localhost", "::1"):
        print("ERROR: OpenCode server must use localhost/loopback. Do not expose it publicly.", file=sys.stderr)
        return 5

    session_id = os.getenv("OPENCODE_SESSION_ID", "").strip()
    if not session_id:
        print("ERROR: OPENCODE_SESSION_ID is required.", file=sys.stderr)
        return 5

    encoded_session = urllib.parse.quote(session_id, safe="")
    auth_headers = {"User-Agent": "QES-Mission-Dispatcher/1.0", "Accept": "application/json"}
    username, password = os.getenv("OPENCODE_SERVER_USERNAME"), os.getenv("OPENCODE_SERVER_PASSWORD")
    if username and password:
        token = base64.b64encode(f"{username}:{password}".encode()).decode()
        auth_headers["Authorization"] = f"Basic {token}"

    # Confirm the session exists before dispatching; never create a session here.
    try:
        _, session_raw = http_request(
            f"{server}/api/session/{encoded_session}", headers=auth_headers
        )
        session_info = json.loads(session_raw.decode("utf-8"))
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError) as exc:
        print(f"ERROR: existing OpenCode session is not verifiably reachable: {exc}", file=sys.stderr)
        return 6

    if not isinstance(session_info, dict) or session_info.get("id") != session_id:
        print("ERROR: session identity could not be verified; refusing to dispatch.", file=sys.stderr)
        return 6

    payload = json.dumps({
        "parts": [{"type": "text", "text": prompt}]
    }).encode("utf-8")
    headers = dict(auth_headers)
    headers["Content-Type"] = "application/json"

    try:
        code, response = http_request(
            f"{server}/api/session/{encoded_session}/prompt",
            data=payload, headers=headers, timeout=30
        )
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:1200]
        print(f"ERROR: OpenCode rejected prompt ({exc.code}): {detail}", file=sys.stderr)
        return 7
    except (urllib.error.URLError, TimeoutError) as exc:
        print(f"ERROR: dispatch failed: {exc}", file=sys.stderr)
        return 7

    print(f"OpenCode accepted the prompt request (HTTP {code}).")
    print("This is NOT proof that the mission completed. Monitor the existing session.")
    if response:
        print(response.decode("utf-8", errors="replace")[:1200])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
