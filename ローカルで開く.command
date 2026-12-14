#!/bin/zsh
cd "${0:A:h}" || exit 1
node scripts/prepare-materials.mjs || exit 1
open 'http://127.0.0.1:4173'
python3 -m http.server 4173 --directory site --bind 127.0.0.1
