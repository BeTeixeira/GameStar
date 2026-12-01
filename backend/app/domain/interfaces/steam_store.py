from abc import ABC, abstractmethod
from typing import Any


class SteamUnavailableError(Exception):
    """A Steam não respondeu (rede, tempo esgotado ou resposta inválida)."""


class AbstractSteamStore(ABC):
    @abstractmethod
    async def get_item(self, app_id: int) -> dict[str, Any] | None:
        """Item de IStoreBrowseService/GetItems (nome, descrição, capa, data), em pt-BR."""

    @abstractmethod
    async def get_details(self, app_id: int) -> dict[str, Any] | None:
        """Campo "data" de appdetails (gêneros e fotos), ou None se a Steam não tiver."""
