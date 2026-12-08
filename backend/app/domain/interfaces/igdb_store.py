from abc import ABC, abstractmethod
from typing import Any


class IgdbUnavailableError(Exception):
    """O IGDB (ou o login da Twitch) não respondeu: rede, tempo esgotado, limite de
    consultas ou resposta inválida."""


class AbstractIgdbStore(ABC):
    @abstractmethod
    async def search(
        self, text: str, limit: int, *, detailed: bool = False
    ) -> list[dict[str, Any]]:
        """Jogos completos (sem DLC, pacote, mod...) cujo nome bate com o texto.
        detailed=True traz os mesmos campos de get_game (para scripts em lote)."""

    @abstractmethod
    async def get_game(self, igdb_id: int) -> dict[str, Any] | None:
        """Jogo com gêneros, empresas, capa, fotos e ids externos, ou None se não existe."""

    @abstractmethod
    async def get_game_by_slug(self, slug: str) -> dict[str, Any] | None:
        """O mesmo que get_game, pelo nome do link (igdb.com/games/<slug>)."""
