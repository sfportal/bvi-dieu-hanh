"""Quét bảo mật nhanh cho repo (chạy trong tools/check.sh và GitHub Actions).
1. Không có khóa bí mật trong file đã commit: service role, sb_secret_, khóa Anthropic, khóa API BVI thật,
   token GitHub, khóa riêng PEM. Khóa sb_publishable_ là khóa công khai, được phép.
2. Mọi <script src="https://..."> trong trang HTML phải có integrity (SRI), xem tools/sri.py.
Thoát mã 1 nếu có lỗi."""
import base64, json, os, re, subprocess, sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SKIP_DIR = ("node_modules/", "dala-src/node_modules/")
TEXT_EXT = (".html", ".js", ".mjs", ".ts", ".py", ".sh", ".sql", ".md", ".json", ".gs", ".toml", ".yml", ".yaml", ".txt", ".css", ".astro", "")

PATTERNS = [
    ("khóa sb_secret", re.compile(r"sb_secret_[A-Za-z0-9_-]{10,}")),
    ("khóa Anthropic", re.compile(r"sk-ant-[A-Za-z0-9_-]{20,}")),
    ("khóa API BVI", re.compile(r"\bbvi_[A-Za-z0-9]{40}\b")),
    ("token GitHub", re.compile(r"\b(ghp|gho|ghs|ghu|github_pat)_[A-Za-z0-9_]{30,}")),
    ("khóa riêng PEM", re.compile(r"-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----")),
    ("khóa AWS", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("khóa Google API", re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b")),
]
JWT = re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}")
SCRIPT = re.compile(r"<script\b[^>]*\bsrc=\"https?://[^\"]+\"[^>]*>", re.I)


def files():
    out = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, capture_output=True, text=True).stdout.split("\0")
    out += subprocess.run(["git", "ls-files", "-z", "--others", "--exclude-standard"], cwd=ROOT, capture_output=True, text=True).stdout.split("\0")
    for f in sorted(set(x for x in out if x)):
        if f.startswith(SKIP_DIR) or os.path.splitext(f)[1].lower() not in TEXT_EXT:
            continue
        p = os.path.join(ROOT, f)
        if os.path.isfile(p) and os.path.getsize(p) < 5_000_000:
            yield f, p


def jwt_role(seg):
    try:
        return json.loads(base64.urlsafe_b64decode(seg + "=" * (-len(seg) % 4))).get("role", "")
    except Exception:
        return ""


def main():
    bad = []
    for f, p in files():
        try:
            t = open(p, encoding="utf-8").read()
        except UnicodeDecodeError:
            continue
        for name, rx in PATTERNS:
            for m in rx.finditer(t):
                if len(set(m.group(0).split("_")[-1])) <= 3:  # mẫu minh họa như bvi_xxxx…
                    continue
                bad.append("%s:%d: có %s" % (f, t.count("\n", 0, m.start()) + 1, name))
        for m in JWT.finditer(t):
            if jwt_role(m.group(1)) == "service_role":
                bad.append("%s:%d: có khóa service_role" % (f, t.count("\n", 0, m.start()) + 1))
        if f.endswith(".html") and not f.startswith(("dala/", "tools/")):  # tools/source.html là bản gốc, SRI thêm khi dựng
            for m in SCRIPT.finditer(t):
                if "integrity=" not in m.group(0):
                    bad.append("%s:%d: script ngoài thiếu integrity (SRI): %s" % (f, t.count("\n", 0, m.start()) + 1, m.group(0)[:120]))
    if bad:
        print("LỖI bảo mật:\n  " + "\n  ".join(bad))
        sys.exit(1)
    print("OK: không thấy khóa bí mật, script ngoài đều có SRI")


if __name__ == "__main__":
    main()
