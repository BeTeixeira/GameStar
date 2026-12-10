"""Foto e fundo a partir de vídeo curto (o "GIF" do WhatsApp e do teclado é um MP4):
o servidor converte em WebP animado, e o resto do app continua lidando só com imagem."""

import subprocess
from pathlib import Path

import imageio_ffmpeg
from httpx import AsyncClient

from tests.integration.helpers import API, register_and_login


def _make_mp4(path: Path, seconds: int) -> bytes:
    """Vídeo de teste gerado pelo próprio ffmpeg (sem rede, sem arquivo no repositório)."""
    subprocess.run(
        [
            imageio_ffmpeg.get_ffmpeg_exe(),
            "-v", "error", "-y",
            "-f", "lavfi", "-i", f"testsrc=size=640x480:rate=24:duration={seconds}",
            "-pix_fmt", "yuv420p", "-c:v", "libx264", str(path),
        ],
        check=True,
    )  # fmt: skip
    return path.read_bytes()


def _is_animated_webp(data: bytes) -> bool:
    return data[:4] == b"RIFF" and data[8:12] == b"WEBP" and b"ANIM" in data[:200]


async def test_mp4_avatar_becomes_animated_webp(
    client: AsyncClient, upload_dir: Path, tmp_path: Path
) -> None:
    _, headers = await register_and_login(client, "videofoto")
    video = _make_mp4(tmp_path / "gif.mp4", seconds=2)

    resp = await client.put(
        f"{API}/users/me/avatar",
        files={"file": ("gif.mp4", video, "video/mp4")},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    avatar = resp.json()["avatar_url"]
    assert avatar.startswith("/uploads/avatars/") and avatar.endswith(".webp")
    saved = (upload_dir / "avatars" / avatar.rsplit("/", 1)[1]).read_bytes()
    assert _is_animated_webp(saved)


async def test_mp4_banner_becomes_animated_webp(
    client: AsyncClient, upload_dir: Path, tmp_path: Path
) -> None:
    _, headers = await register_and_login(client, "videofundo")
    video = _make_mp4(tmp_path / "fundo.mp4", seconds=2)

    resp = await client.put(
        f"{API}/users/me/banner",
        files={"file": ("fundo.mp4", video, "video/mp4")},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["banner_url"].endswith(".webp")


async def test_broken_video_is_rejected(client: AsyncClient, upload_dir: Path) -> None:
    _, headers = await register_and_login(client, "videoruim")
    fake = b"\x00\x00\x00\x18ftypmp42" + b"\x00" * 200  # cabeçalho de MP4, conteúdo quebrado

    resp = await client.put(
        f"{API}/users/me/avatar",
        files={"file": ("ruim.mp4", fake, "video/mp4")},
        headers=headers,
    )
    assert resp.status_code == 400
    assert "video" in resp.json()["detail"].lower()
