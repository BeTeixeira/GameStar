// ============================================================
// RASCUNHOS DE COMENTÁRIO (por jogo)
// Se a pessoa fecha a janela de comentário com texto escrito, o texto fica guardado
// aqui e volta ao reabrir a janela do mesmo jogo. Vale enquanto o app estiver aberto.
// ============================================================

export type CommentDraft = { text: string; stars: number; spoiler: boolean };

const drafts = new Map<string, CommentDraft>();

export function loadCommentDraft(gameId: string): CommentDraft | undefined {
  return drafts.get(gameId);
}

export function saveCommentDraft(gameId: string, draft: CommentDraft): void {
  if (draft.text.trim()) drafts.set(gameId, draft);
  else drafts.delete(gameId);
}

export function clearCommentDraft(gameId: string): void {
  drafts.delete(gameId);
}
