"""Vídeo curto → WebP animado, para foto e fundo do perfil.

O "GIF" que o WhatsApp e o teclado do Google salvam é um MP4. O servidor converte com o
ffmpeg que vem no pacote imageio-ffmpeg (sem instalar nada no sistema do Render) e o resto
do app continua lidando só com imagem.
"""

import asyncio
import logging
import subprocess
import tempfile
from pathlib import Path
from typing import Literal

import imageio_ffmpeg

from app.infrastructure.exceptions import BadRequestError

logger = logging.getLogger(__name__)

# Corta em poucos segundos e reduz o tamanho: foto pequena, fundo maior
MAX_SECONDS = 6
FPS = 12
WIDTH: dict[Literal["avatars", "banners"], int] = {"avatars": 320, "banners": 720}
QUALITY = 60
TIMEOUT_SECONDS = 60

_WEBM = b"\x1a\x45\xdf\xa3"


def is_video(data: bytes) -> bool:
    """MP4/MOV (caixa "ftyp" no byte 4) ou WebM, pelos primeiros bytes."""
    return data[4:8] == b"ftyp" or data.startswith(_WEBM)


def _convert(data: bytes, width: int) -> bytes:
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / "in"
        target = Path(folder) / "out.webp"
        source.write_bytes(data)
        command = [
            imageio_ffmpeg.get_ffmpeg_exe(),
            "-v", "error", "-y",
            "-i", str(source),
            "-t", str(MAX_SECONDS),
            "-an",
            "-vf", f"fps={FPS},scale='min({width},iw)':-2:flags=lanczos",
            "-c:v", "libwebp_anim", "-quality", str(QUALITY), "-loop", "0",
            str(target),
        ]  # fmt: skip
        try:
            subprocess.run(command, check=True, capture_output=True, timeout=TIMEOUT_SECONDS)
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as exc:
            stderr = getattr(exc, "stderr", b"") or b""
            logger.warning("Video conversion failed: %s", stderr[-300:])
            raise BadRequestError("Could not read this video. Try another file.") from exc
        if not target.is_file() or target.stat().st_size == 0:
            raise BadRequestError("Could not read this video. Try another file.")
        return target.read_bytes()


async def video_to_animated_webp(data: bytes, kind: Literal["avatars", "banners"]) -> bytes:
    """Converte fora do loop de eventos (o ffmpeg leva alguns segundos)."""
    return await asyncio.to_thread(_convert, data, WIDTH[kind])
