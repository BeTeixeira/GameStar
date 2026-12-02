"""Regras do perfil privado, usadas pelos services de usuário, comentários e feed.

Quem sempre vê tudo: o próprio dono, os amigos (amizade aceita) e admin/moderador.
Conta especialista é sempre pública (User.hides_profile_content).
"""

import uuid

from app.domain.interfaces.friendship_repository import AbstractFriendshipRepository
from app.domain.interfaces.review_repository import CommentAudience
from app.domain.models.friendship import FriendshipStatus
from app.domain.models.user import User
from app.services.game_friends_service import accepted_friends


async def _are_friends(
    friendships: AbstractFriendshipRepository, a: uuid.UUID, b: uuid.UUID
) -> bool:
    friendship = await friendships.get_between(a, b)
    return friendship is not None and friendship.status == FriendshipStatus.accepted


async def _sees_everything_of(
    friendships: AbstractFriendshipRepository, owner: User, viewer: User | None
) -> bool:
    if viewer is None:
        return False
    if viewer.id == owner.id or viewer.can_moderate:
        return True
    return await _are_friends(friendships, owner.id, viewer.id)


async def can_view_profile_content(
    friendships: AbstractFriendshipRepository, owner: User, viewer: User | None
) -> bool:
    """Bio e comentários do perfil de `owner` aparecem para `viewer`?"""
    if not owner.hides_profile_content:
        return True
    return await _sees_everything_of(friendships, owner, viewer)


async def can_view_game_comment(
    friendships: AbstractFriendshipRepository, author: User, viewer: User | None
) -> bool:
    """Um comentário de `author` numa página de jogo aparece para `viewer`?"""
    if not author.hides_game_comments:
        return True
    return await _sees_everything_of(friendships, author, viewer)


async def hidden_profile_ids(
    friendships: AbstractFriendshipRepository, owners: list[User], viewer: User
) -> set[uuid.UUID]:
    """Dos perfis de uma lista (ex.: seguidores), quais têm bio escondida para `viewer`."""
    private = [o for o in owners if o.hides_profile_content and o.id != viewer.id]
    if not private or viewer.can_moderate:
        return set()
    friend_ids = {f.id for f in await accepted_friends(friendships, viewer.id)}
    return {o.id for o in private if o.id not in friend_ids}


async def comment_audience(
    friendships: AbstractFriendshipRepository, viewer: User | None
) -> CommentAudience:
    """Para filtrar listas de comentários direto no banco (página do jogo e feed)."""
    if viewer is None:
        return CommentAudience()
    if viewer.can_moderate:
        return CommentAudience(sees_all=True)
    friends = await accepted_friends(friendships, viewer.id)
    return CommentAudience(allowed_authors=frozenset({viewer.id, *(f.id for f in friends)}))
