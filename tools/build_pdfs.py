"""Gera os PDFs de entrega a partir dos Markdown em docs/.

Uso (na raiz do repositório):
    .venv/Scripts/python tools/build_pdfs.py            # todos
    .venv/Scripts/python tools/build_pdfs.py fase-2     # só uma fase
    .venv/Scripts/python tools/build_pdfs.py apresentacao   # só os slides da Macro Entrega 4

Pré-requisitos: Python 3.11+, Microsoft Edge (ou Chrome) e `pip install -r tools/requirements.txt`.

Como funciona:
  1. Cada .md é embutido no tools/template.html, que usa marked (Markdown) e mermaid
     (diagramas) via CDN com versão fixa, monta capa, sumário, legendas de figuras/quadros.
  2. O Edge headless imprime o HTML em PDF (1ª passada).
  3. O PyMuPDF descobre em que página caiu cada título e o Edge imprime de novo
     com os números de página no sumário (2ª passada).
  4. O PyMuPDF numera as páginas (canto superior direito, padrão ABNT), cria os
     marcadores (bookmarks) e grava os metadados.
Dados da capa (instituição, curso, equipe...) ficam em tools/config.json.
"""
from __future__ import annotations

import html
import json
import re
import subprocess
import time
import sys
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build" / "html"
CONFIG = json.loads((ROOT / "tools" / "config.json").read_text(encoding="utf-8"))
TEMPLATE = (ROOT / "tools" / "template.html").read_text(encoding="utf-8")
BROWSERS = [
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
    Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
]

PHASES = {
    "fase-1": "Concepção, Planejamento e Engenharia de Requisitos",
    "fase-2": "Arquitetura, Modelagem e Prototipação da Solução",
    "fase-3": "Desenvolvimento, Integração e Garantia da Qualidade",
    "fase-4": "Deployment, Documentação e Apresentação Final",
}
KICKERS = {"fase-1": "Macro Entrega 1", "fase-2": "Macro Entrega 2", "fase-3": "Macro Entrega 3", "fase-4": "Macro Entrega 4"}
# documentos cuja fonte não está em docs/<fase>/ (por nome do arquivo fonte)
FONTES = {
    "Registro_de_Utilizacao_da_IA.md": ROOT / "docs" / "ia",
    "Relatorio_de_Utilizacao_de_IA.md": ROOT / "docs" / "ia",
}
# PDFs que também ficam dentro do projeto (raiz do GitHub), como pede o enunciado
COPIAS = {
    "Registro_de_Utilização_da_IA.pdf": [ROOT / "docs" / "ia" / "Registro_de_Utilização_da_IA.pdf", ROOT / "Registro_de_Utilização_da_IA.pdf"],
    "Manual_do_Usuário.pdf": [ROOT / "Manual_do_Usuário.pdf"],
    "Relatório_de_Utilização_de_IA.pdf": [ROOT / "Relatório_de_Utilização_de_IA.pdf"],
}

# (fase, arquivo fonte, nome EXATO do PDF exigido no enunciado, título, título curto p/ cabeçalho)
DOCS = [
    ("fase-1", "01-Documento_de_Visao_do_Projeto.md", "01-Documento_de_Visão_do_Projeto.pdf", "Documento de Visão do Projeto", "Visão do Projeto"),
    ("fase-1", "02-Especificacao_de_Requisitos.md", "02-Especificação_de_Requisitos.pdf", "Especificação de Requisitos", "Especificação de Requisitos"),
    ("fase-1", "03-Historias_de_Usuario.md", "03-Histórias_de_Usuário.pdf", "Histórias de Usuário", "Histórias de Usuário"),
    ("fase-1", "04-Product_Backlog.md", "04-Product_Backlog.pdf", "Product Backlog", "Product Backlog"),
    ("fase-1", "05-Plano_de_Utilizacao_de_IA.md", "05-Plano_de_Utilização_de_IA.pdf", "Plano de Utilização de Inteligência Artificial", "Plano de Utilização de IA"),
    ("fase-2", "01-Documento_de_Arquitetura_de_Software.md", "01-Documento_de_Arquitetura_de_Software.pdf", "Documento de Arquitetura de Software", "Arquitetura de Software"),
    ("fase-2", "02-Diagramas_de_Modelagem.md", "02-Diagramas_de_Modelagem.pdf", "Diagramas de Modelagem", "Diagramas de Modelagem"),
    ("fase-2", "03-Modelo_de_Dados.md", "03-Modelo_de_Dados.pdf", "Modelo de Dados", "Modelo de Dados"),
    ("fase-2", "04-Prototipos_de_Interface.md", "04-Protótipos_de_Interface.pdf", "Protótipos de Interface", "Protótipos de Interface"),
    ("fase-2", "05-Estrutura_Tecnica_do_Projeto.md", "05-Estrutura_Técnica_do_Projeto.pdf", "Estrutura Técnica do Projeto", "Estrutura Técnica do Projeto"),
    ("fase-3", "Registro_de_Utilizacao_da_IA.md", "Registro_de_Utilização_da_IA.pdf", "Registro de Utilização da Inteligência Artificial", "Registro de Utilização da IA"),
    ("fase-4", "Manual_do_Usuario.md", "Manual_do_Usuário.pdf", "Manual do Usuário", "Manual do Usuário"),
    ("fase-4", "Relatorio_de_Utilizacao_de_IA.md", "Relatório_de_Utilização_de_IA.pdf", "Relatório de Utilização da Inteligência Artificial", "Relatório de Utilização de IA"),
]

MARK = re.compile(r"@@H(\d+)@@")


def browser() -> Path:
    for p in BROWSERS:
        if p.exists():
            return p
    sys.exit("Edge/Chrome não encontrado.")


def render_html(phase: str, src: Path, title: str, toc_pages: dict[int, int] | None) -> Path:
    md = src.read_text(encoding="utf-8")
    # <!-- include: caminho/relativo --> é substituído pelo conteúdo do arquivo
    md = re.sub(r"<!--\s*include:\s*(\S+)\s*-->",
                lambda m: (src.parent / m.group(1)).read_text(encoding="utf-8"), md)
    md = md.replace("{{REPO_URL}}", CONFIG["repositorio"]).replace("{{APP_URL}}", CONFIG["aplicacao"])
    team = "".join(f"<tr><td>{html.escape(r)}</td><td>{html.escape(n)}</td></tr>" for r, n in CONFIG["equipe"])
    subs = {
        "{{TITLE}}": html.escape(title),
        "{{PROJECT}}": html.escape(CONFIG["projeto"]),
        "{{PHASE_KICKER}}": html.escape(KICKERS[phase]),
        "{{PHASE}}": html.escape(PHASES[phase]),
        "{{INSTITUICAO}}": html.escape(CONFIG["instituicao"]),
        # campos opcionais: a linha some da capa se estiverem vazios em config.json
        "{{COURSE_LINE}}": (f'<div class="course">{html.escape(" · ".join(x for x in (CONFIG["curso"], CONFIG["disciplina"]) if x))}</div>'
                            if CONFIG["curso"] or CONFIG["disciplina"] else ""),
        "{{PROF_LINE}}": (f'<div class="prof">Professor(a): {html.escape(CONFIG["professor"])}</div>'
                          if CONFIG["professor"] else ""),
        "{{CIDADE}}": html.escape(CONFIG["cidade"]),
        "{{ANO}}": html.escape(CONFIG["ano"]),
        "{{TEAM_ROWS}}": team,
        "{{BASE}}": src.parent.resolve().as_uri() + "/",
        "{{TOC_PAGES}}": json.dumps({str(k): v for k, v in (toc_pages or {}).items()}),
        "{{MARKDOWN_JSON}}": json.dumps(md).replace("</", "<\\/"),
    }
    page = TEMPLATE
    for k, v in subs.items():
        page = page.replace(k, v)
    BUILD.mkdir(parents=True, exist_ok=True)
    out = BUILD / f"{phase}-{src.stem}.html"
    out.write_text(page, encoding="utf-8")
    return out


def print_pdf(html_file: Path, pdf: Path) -> None:
    # imprime num arquivo temporário e só substitui o PDF final se a impressão deu certo
    final, pdf = pdf, pdf.with_name(pdf.stem + ".novo.pdf")
    pdf.parent.mkdir(parents=True, exist_ok=True)
    pdf.unlink(missing_ok=True)
    cmd = [str(browser()), "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
           "--run-all-compositor-stages-before-draw", "--virtual-time-budget=25000",
           "--allow-file-access-from-files",
           # perfil próprio: se o Edge do usuário estiver aberto, o perfil padrão fica bloqueado e nada é impresso
           f"--user-data-dir={ROOT / 'build' / 'edge-profile'}",
           f"--print-to-pdf={pdf}", html_file.as_uri()]
    subprocess.run(cmd, check=True, capture_output=True, timeout=240)
    # o Edge pode devolver o controle antes de terminar de gravar (ex.: atualização pendente):
    # espera o arquivo aparecer e o tamanho estabilizar
    ultimo, prazo = -1, time.time() + 120
    while time.time() < prazo:
        tam = pdf.stat().st_size if pdf.exists() else -1
        if tam > 0 and tam == ultimo:
            break
        ultimo = tam
        time.sleep(1.5)
    if not pdf.exists():
        raise RuntimeError(f"PDF não gerado (feche o Edge se houver atualização pendente): {final}")
    pdf.replace(final)


def heading_pages(pdf: Path) -> dict[int, int]:
    """Página (1-based) em que cada título marcado @@Hn@@ aparece."""
    pages: dict[int, int] = {}
    with pymupdf.open(pdf) as doc:
        for i, page in enumerate(doc):
            for m in MARK.finditer(page.get_text()):
                pages.setdefault(int(m.group(1)), i + 1)
    return pages


def finish(pdf: Path, title: str, short: str, phase: str) -> int:
    """Numeração de páginas, marcadores e metadados."""
    tmp = pdf.with_suffix(".tmp.pdf")
    with pymupdf.open(pdf) as doc:
        toc = []
        for i, page in enumerate(doc):
            text = page.get_text("dict")
            # marcadores (bookmarks) a partir dos títulos
            for block in text["blocks"]:
                for line in block.get("lines", []):
                    spans = line["spans"]
                    joined = "".join(s["text"] for s in spans)
                    m = MARK.search(joined)
                    if m:
                        label = MARK.sub("", joined).strip()
                        # título pode quebrar linha: pega o resto do bloco
                        rest = " ".join("".join(s["text"] for s in l["spans"]) for l in block["lines"])
                        label = MARK.sub("", rest).strip() or label
                        size = max((s["size"] for s in spans if not MARK.search(s["text"])), default=12)
                        level = 1 if label.isupper() or size > 12.2 else 2
                        toc.append([level, label, i + 1])
            if i == 0:
                continue  # capa não é numerada
            w = page.rect.width
            # cabeçalho: título curto à esquerda, número da página à direita (ABNT: 2 cm da borda)
            y = 2.0 / 2.54 * 72
            page.insert_text((3.0 / 2.54 * 72, y), f"SVAD · {short}", fontsize=8, fontname="helv", color=(0.45, 0.49, 0.55))
            num = str(i + 1)
            tw = pymupdf.get_text_length(num, fontname="helv", fontsize=10)
            page.insert_text((w - 2.0 / 2.54 * 72 - tw, y), num, fontsize=10, fontname="helv", color=(0.11, 0.14, 0.17))
            page.draw_line((3.0 / 2.54 * 72, y + 5), (w - 2.0 / 2.54 * 72, y + 5), color=(0.81, 0.84, 0.87), width=0.5)
        # nível 2 não pode vir antes de um nível 1
        fixed, seen1 = [], False
        for lvl, label, pg in toc:
            if lvl == 1:
                seen1 = True
            fixed.append([lvl if seen1 else 1, label, pg])
        if fixed:
            doc.set_toc(fixed)
        doc.set_metadata({
            "title": f"{title} — SVAD",
            "author": ", ".join(n for n, _ in CONFIG["equipe"]),
            "subject": f"{KICKERS[phase]} — {PHASES[phase]}",
            "keywords": "SVAD; alocação docente; engenharia de software",
            "creator": "docs em Markdown + Mermaid (tools/build_pdfs.py)",
        })
        doc.save(tmp, garbage=3, deflate=True)
        n = doc.page_count
    tmp.replace(pdf)
    return n


def build(phase: str, src_name: str, pdf_name: str, title: str, short: str) -> None:
    src = FONTES.get(src_name, ROOT / "docs" / phase) / src_name
    if not src.exists():
        print(f"[pulado] {src.relative_to(ROOT)} não existe")
        return
    pdf = ROOT / "entregas" / phase / pdf_name
    # 1ª passada: descobre as páginas dos títulos
    print_pdf(render_html(phase, src, title, None), pdf)
    pages = heading_pages(pdf)
    # 2ª passada: sumário com páginas
    print_pdf(render_html(phase, src, title, pages), pdf)
    if heading_pages(pdf) != pages:
        print(f"[aviso] paginação mudou na 2ª passada: {pdf_name}")
    with pymupdf.open(pdf) as d:
        has_error = any("Syntax error" in p.get_text() for p in d)
    if has_error:
        print(f"[ERRO] diagrama Mermaid com erro de sintaxe em {pdf_name}")
    n = finish(pdf, title, short, phase)
    print(f"[ok] {pdf.relative_to(ROOT)}  ({n} págs., {pdf.stat().st_size // 1024} KB)")
    for copia in COPIAS.get(pdf_name, []):
        copia.write_bytes(pdf.read_bytes())
        print(f"[ok] cópia em {copia.relative_to(ROOT)}")


def build_slides() -> None:
    """Slides da apresentação final (HTML 1280x720, um slide por página)."""
    src = ROOT / "docs" / "fase-4" / "apresentacao" / "index.html"
    pdf = ROOT / "entregas" / "fase-4" / "Apresentação_Final.pdf"
    print_pdf_url(src.as_uri(), pdf)
    with pymupdf.open(pdf) as d:
        print(f"[ok] {pdf.relative_to(ROOT)}  ({d.page_count} slides)")


def print_pdf_url(url: str, pdf: Path) -> None:
    final, tmp = pdf, pdf.with_name(pdf.stem + ".novo.pdf")
    tmp.parent.mkdir(parents=True, exist_ok=True)
    tmp.unlink(missing_ok=True)
    subprocess.run([str(browser()), "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                    "--run-all-compositor-stages-before-draw", "--virtual-time-budget=15000",
                    f"--user-data-dir={ROOT / 'build' / 'edge-profile'}", f"--print-to-pdf={tmp}", url],
                   check=True, capture_output=True, timeout=240)
    for _ in range(80):
        if tmp.exists() and tmp.stat().st_size > 0:
            break
        time.sleep(1.5)
    tmp.replace(final)


def main() -> None:
    only = sys.argv[1] if len(sys.argv) > 1 else None
    for phase, src_name, pdf_name, title, short in DOCS:
        if only and only not in (phase, src_name):
            continue
        build(phase, src_name, pdf_name, title, short)
    if only in (None, "fase-4", "apresentacao"):
        build_slides()


if __name__ == "__main__":
    main()
