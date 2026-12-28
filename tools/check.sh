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
node kpi-core.test.js
# trang báo giá, hợp đồng
node quote-core.test.js
node --check ../quote-core.js
python3 - <<'PY'
import re
s=open('../bao-gia.html').read()
open('/tmp/bvi_quote_check.js','w').write(max(re.findall(r'<script>([\s\S]*?)</script>',s),key=len))
PY
node --check /tmp/bvi_quote_check.js && echo "OK: bao-gia.html hợp lệ"
# tab Công việc FarmBase
node --check ../jobs-ui.js && node --check ../jobs-core.js && echo "OK: jobs-ui.js hợp lệ"
node --check ../kq-ui.js && node --check ../kpi-core.js && echo "OK: kq-ui.js hợp lệ"
node --check ../org-ui.js && echo "OK: org-ui.js hợp lệ"
node --check ../hd-ui.js && echo "OK: hd-ui.js hợp lệ"
# mỗi bước trong trang Hướng dẫn đơn vị phải có đúng một ảnh
node -e 'global.window={addEventListener(){}};global.document={addEventListener(){}};require("../hd-ui.js");const h=require("fs").readdirSync("../huong-dan/don-vi"),w=window.HdUI.GUIDES.flatMap(g=>g.s.map((_,i)=>g.id+"-"+(i+1)+".jpg")),a=w.filter(x=>!h.includes(x)),b=h.filter(x=>!w.includes(x));if(a.length||b.length){console.error("LỖI ảnh hướng dẫn, thiếu:",a.join(" "),"thừa:",b.join(" "));process.exit(1)}console.log("OK: đủ "+w.length+" ảnh hướng dẫn")'
# trang tài liệu có mã PIN
python3 - <<'PY'
import re
s=open('../tai-lieu.html').read()
open('/tmp/bvi_tl_check.js','w').write(max(re.findall(r'<script>([\s\S]*?)</script>',s),key=len))
PY
node --check /tmp/bvi_tl_check.js && echo "OK: tai-lieu.html hợp lệ"
# trang thực địa
node thuc-dia-core.test.js
node --check ../thuc-dia-core.js && node --check ../thuc-dia-kh.js && node --check ../thuc-dia-sw.js
python3 - <<'PY'
import re
s=open('../thuc-dia.html').read()
open('/tmp/bvi_fw_check.js','w').write(max(re.findall(r'<script>([\s\S]*?)</script>',s),key=len))
PY
node --check /tmp/bvi_fw_check.js && echo "OK: thuc-dia.html hợp lệ"
# trang Điều hành
node dh-core.test.js
node --check ../dh-ui.js && echo "OK: dh-ui.js hợp lệ"
# hệ thống: bắt lỗi giao diện, quét khóa bí mật và SRI
node --check ../he-thong.js && echo "OK: he-thong.js hợp lệ"
python3 scan.py
