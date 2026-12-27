#!/bin/bash
# Bakes everything, about 45 minutes on four cores. PY is a python 3.13 with: pip install bpy==5.3.1 numpy pillow pyoidn
cd "$(dirname "$0")"; PY=${PY:-python3}
b() { "$PY" bake.py "$@" 2>&1 | grep "^\[\|Error\|Traceback"; }
b props 0 200; b restaurant 2048 40; b sky 1024 64 reflect; b sky 4096 24; b shop 2048 40; b ground 4096 20; b office 2048 40; b logistics 2048 40; b around 2048 32
b props 0 200 night; for g in restaurant shop office logistics around; do b $g 1024 48 night; done; b ground 2048 32 night; b sky 1024 64 reflect night; b sky 2048 32 night
echo finished
