#!/bin/sh
# Sobe o Maré e abre no navegador padrão (Linux/macOS)
cd "$(dirname "$0")"
(python3 -m http.server 4173 --bind 127.0.0.1 --directory . >/dev/null 2>&1 &) 
sleep 1
if command -v xdg-open >/dev/null 2>&1; then xdg-open http://localhost:4173/;
elif command -v open >/dev/null 2>&1; then open http://localhost:4173/;
else echo "Abra http://localhost:4173/ no navegador"; fi
