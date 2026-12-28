#!/bin/bash
# Bakes everything, about two hours on four cores. PY is a python 3.13 with: pip install bpy==5.3.1 numpy pillow pyoidn scikit-image
# First `python terrain.py`, which fetches the measured relief of the Hajar mountains.
cd "$(dirname "$0")"; PY=${PY:-python3}; ALL="dubai abu-dhabi sharjah ajman ras-al-khaimah fujairah umm-al-quwain"
b() { "$PY" bake.py "$@" 2>&1 | grep "^\[\|Error\|Traceback"; }
h() { "$PY" hero.py "$@" 2>&1 | grep "^drawn\|Error\|Traceback"; }
district() { b props 0 200; b restaurant 2048 40; b sky 1024 64 reflect; b sky 4096 24; b shop 2048 40; b ground 4096 20; b office 2048 40; b logistics 2048 40; b around 2048 32
  b props 0 200 night; for g in restaurant shop office logistics around; do b $g 1024 48 night; done; b ground 2048 32 night; b sky 1024 64 reflect night; b sky 2048 32 night; }
horizons() { for e in $ALL; do b view:$e 8192 40; b view:$e 4096 40 night; done; }
arrivals() { for e in $ALL; do h $e wide 2200 40; h $e tall 1080 40; done; }
for part in ${@:-district horizons arrivals}; do $part; done; echo finished "$@"
