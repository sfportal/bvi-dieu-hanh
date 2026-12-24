"""Mã toàn vẹn (SRI) cho script thư viện ngoài. Thêm thư viện mới: tính mã bằng
  curl -s <url> | openssl dgst -sha384 -binary | base64
rồi thêm vào SRI. tools/scan.py báo lỗi nếu có script https mà thiếu integrity."""
SRI = {
    "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js": "sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG",
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js": "sha384-0w2KAL2YHP6wKOkUDzkCDGgVvfmHnj02DHeQ6XcHOgTfFsGyonKOpShMH1x6nk9o",
}


def add_sri(s):
    for url, h in SRI.items():
        s = s.replace('<script src="%s"></script>' % url,
                      '<script src="%s" integrity="%s" crossorigin="anonymous"></script>' % (url, h))
    return s


if __name__ == "__main__":
    # thêm SRI vào các trang viết tay: python3 tools/sri.py sales.html bao-gia.html
    import sys
    for f in sys.argv[1:]:
        t = open(f, encoding="utf-8").read()
        n = add_sri(t)
        if n != t:
            open(f, "w", encoding="utf-8").write(n)
            print("SRI:", f)
