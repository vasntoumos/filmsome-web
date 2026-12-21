"""Small, dependency-free guardrails. Not a comprehensive secret scanner."""
import argparse
import base64
import json
import re
import subprocess
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path.cwd()
LOCKS = ("package-lock.json",)
PATTERNS = {
    "private-key": re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----"),
    "supabase-secret": re.compile(rb"\bsb_secret_[A-Za-z0-9_-]{20,}"),
    "github-token": re.compile(rb"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})"),
    "aws-access-key": re.compile(rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b"),
    "resend-token": re.compile(rb"\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{20,}\b"),
}
def privileged_jwt(data):
    for match in re.finditer(rb"\beyJ[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+\b", data):
        payload = match.group(1)
        try:
            claims = json.loads(base64.urlsafe_b64decode(payload + b"=" * (-len(payload) % 4)))
            if isinstance(claims, dict) and claims.get("role") == "service_role":
                return True
        except (ValueError, UnicodeError):
            continue
    return False

def git(*args):
    return subprocess.check_output(["git", *args])

def read_locks(base=None):
    errors = 0
    for name in LOCKS:
        current = json.loads((ROOT / name).read_text())
        previous = {}
        if base:
            try:
                previous = json.loads(git("show", f"{base}:{name}"))["packages"]
            except subprocess.CalledProcessError:
                print(f"{name}: no base lockfile; reviewing all entries")
        for path, entry in current["packages"].items():
            if not path:
                continue
            url = urlparse(entry.get("resolved", ""))
            if (url.scheme != "https" or url.netloc != "registry.npmjs.org"
                or not re.fullmatch(r"sha(?:256|384|512)-[A-Za-z0-9+/=]+|sha1-[A-Za-z0-9+/=]+",
                                    entry.get("integrity", ""))):
                print(f"{name}: unapproved source or missing integrity at {path!r}")
                errors += 1
            if base and previous.get(path) != entry:
                print(f"Review {name}: {path!r} {entry.get('version')!r}; lifecycle={bool(entry.get('hasInstallScript'))}")
    return errors

def scan_history():
    # Match common credential formats in unique reachable Git blobs, without
    # printing secret values. Cap individual blob size and skip binary data.
    objects = git("rev-list", "--objects", "HEAD").splitlines()
    ids = b"\n".join(line.split(b" ", 1)[0] for line in objects) + b"\n"
    metadata = subprocess.check_output(
        ["git", "cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize)"], input=ids)
    paths = dict((line.split(b" ", 1) + [b""])[:2] for line in objects)
    found = skipped = checked = 0
    for record in metadata.splitlines():
        oid, kind, size = record.split()
        if kind != b"blob":
            continue
        if int(size) > 2_000_000:
            skipped += 1
            continue
        data = git("cat-file", "blob", oid.decode("ascii"))
        if b"\0" in data:
            skipped += 1
            continue
        checked += 1
        if privileged_jwt(data):
            print(f"Possible service-role JWT: blob {oid.decode()} path {paths.get(oid, b'')!r}")
            found += 1
        for label, pattern in PATTERNS.items():
            if pattern.search(data):
                print(f"Possible {label}: blob {oid.decode()} path {paths.get(oid, b'')!r}")
                found += 1
    print(f"Secret tripwire: {checked} text blobs checked; {skipped} binary/large blobs skipped; {found} matches")
    return found

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base")
    parser.add_argument("--secrets", action="store_true")
    args = parser.parse_args()
    errors = read_locks(args.base)
    if args.secrets:
        errors += scan_history()
    raise SystemExit(bool(errors))
