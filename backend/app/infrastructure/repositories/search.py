"""Busca por texto com LIKE: o que a pessoa digita é procurado ao pé da letra.

Sem escapar, "%" e "_" digitados viram curinga do LIKE ("o_1" acharia "oX1").
Use: coluna.ilike(contains_pattern(texto), escape=LIKE_ESCAPE)
"""

LIKE_ESCAPE = "\\"


def contains_pattern(text: str) -> str:
    escaped = (
        text.replace(LIKE_ESCAPE, LIKE_ESCAPE * 2)
        .replace("%", LIKE_ESCAPE + "%")
        .replace("_", LIKE_ESCAPE + "_")
    )
    return f"%{escaped}%"
