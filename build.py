#!/usr/bin/env python3
"""从 index.html（使用者端）产生：
   admin.html          后台端（只改 APP_FILE_ROLE、标题、安装资讯）
   xlb-standalone.html 和 index.html 相同的备份档
以后只要改 index.html，再执行：python3 build.py"""
import os
D = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(D, "index.html"), encoding="utf8").read()
def one(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)
adm = one(src, 'var APP_FILE_ROLE = "staff";', 'var APP_FILE_ROLE = "admin";')
adm = one(adm, '<link rel="manifest" href="manifest.json">', '<link rel="manifest" href="manifest-admin.json">')
adm = one(adm, '<title>摊车订单</title>', '<title>摊车订单 · 后台端</title>')
open(os.path.join(D, "admin.html"), "w", encoding="utf8").write(adm)
open(os.path.join(D, "xlb-standalone.html"), "w", encoding="utf8").write(src)
print("ok: admin.html, xlb-standalone.html")
