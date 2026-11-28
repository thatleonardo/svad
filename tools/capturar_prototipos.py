"""Gera as capturas de tela (PNG) do protótipo navegável para o artefato 04.

Uso: .venv/Scripts/python tools/capturar_prototipos.py
Saída: docs/fase-2/prototipos/telas/<rota>.png
"""
from __future__ import annotations

import subprocess
from pathlib import Path

from build_pdfs import browser

ROOT = Path(__file__).resolve().parent.parent
PROTO = ROOT / "docs" / "fase-2" / "prototipos" / "index.html"
OUT = PROTO.parent / "telas"

ROTAS = [
    "login", "coord-grade", "coord-pendencias", "coord-alocar", "coord-unificacao", "coord-conflito",
    "coord-homologado", "coord-docente", "coord-solicitacoes", "prof-disponibilidade", "prof-agenda",
    "sec-painel", "sec-apontamento", "sec-docentes", "gest-dashboard", "gest-semestre", "gest-auditoria",
    "gest-importacao",
]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for r in ROTAS:
        png = OUT / f"{r}.png"
        png.unlink(missing_ok=True)
        url = PROTO.as_uri() + f"?shot=1#{r}"
        subprocess.run([str(browser()), "--headless=new", "--disable-gpu", "--hide-scrollbars",
                        "--window-size=1440,900", "--force-device-scale-factor=1.5",
                        "--virtual-time-budget=3000", f"--user-data-dir={ROOT / 'build' / 'edge-profile'}",
                        f"--screenshot={png}", url],
                       check=True, capture_output=True, timeout=120)
        print(("[ok] " if png.exists() else "[FALHOU] ") + png.relative_to(ROOT).as_posix())


if __name__ == "__main__":
    main()
