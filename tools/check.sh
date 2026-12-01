#!/usr/bin/env bash
# Dựng lại index.html rồi kiểm tra cú pháp JavaScript. Chạy: bash tools/check.sh
set -e
cd "$(dirname "$0")"
python3 build.py
python3 - <<'PY'
import re
s=open('../index.html').read()
js=max(re.findall(r'<script>([\s\S]*?)</script>',s),key=len)
open('/tmp/bvi_main_check.js','w').write(js)
PY
node --check /tmp/bvi_main_check.js && echo "OK: cú pháp JavaScript hợp lệ"
# logic trang sales
node sales-core.test.js
node jobs-core.test.js
# trang báo giá, hợp đồng
node quote-core.test.js
node --check ../quote-core.js
python3 - <<'PY'
import re
s=open('../bao-gia.html').read()
open('/tmp/bvi_quote_check.js','w').write(max(re.findall(r'<script>([\s\S]*?)</script>',s),key=len))
PY
node --check /tmp/bvi_quote_check.js && echo "OK: bao-gia.html hợp lệ"
# trang công việc
python3 - <<'PY'
import re
s=open('../viec.html').read()
open('/tmp/bvi_viec_check.js','w').write(max(re.findall(r'<script>([\s\S]*?)</script>',s),key=len))
PY
node --check /tmp/bvi_viec_check.js && node --check ../jobs-core.js && echo "OK: viec.html hợp lệ"
