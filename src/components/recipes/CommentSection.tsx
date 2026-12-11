import { useState, type FormEvent } from 'react';
import { Pencil, ShieldAlert, Trash2 } from 'lucide-react';
import type { RecipeComment, User } from '../../types';
import { formatDateTimeUk, isStaff } from '../../utils/nutrition';

interface CommentSectionProps {
  comments: RecipeComment[];
  currentUser: User | null;
  onAddComment: (content: string) => Promise<void>;
  onUpdateComment: (
    commentId: number,
    updates: { content?: string; isModerated?: boolean; moderationNote?: string }
  ) => Promise<void>;
  onDeleteComment: (commentId: number) => Promise<void>;
  onRequireAuth: () => void;
}

export function CommentSection({
  comments,
  currentUser,
  onAddComment,
  onUpdateComment,
  onDeleteComment,
  onRequireAuth,
}: CommentSectionProps) {
  const [newContent, setNewContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const trimmed = newContent.trim();
    if (trimmed.length < 2) return;

    setError(null);
    setSubmitting(true);
    try {
      await onAddComment(trimmed);
      setNewContent('');
    } catch (err: any) {
      setError(err.message || 'Не вдалося додати коментар.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(commentId: number) {
    const trimmed = editDraft.trim();
    if (trimmed.length < 2) return;
    setError(null);
    try {
      await onUpdateComment(commentId, { content: trimmed });
      setEditingId(null);
      setEditDraft('');
    } catch (err: any) {
      setError(err.message || 'Не вдалося оновити коментар.');
    }
  }

  async function handleDelete(commentId: number) {
    setError(null);
    try {
      await onDeleteComment(commentId);
    } catch (err: any) {
      setError(err.message || 'Не вдалося видалити коментар.');
    }
  }

  async function handleToggleModeration(comment: RecipeComment) {
    setError(null);
    try {
      await onUpdateComment(comment.id, {
        isModerated: !comment.isModerated,
        moderationNote: !comment.isModerated ? 'Приховано модератором' : undefined,
      });
    } catch (err: any) {
      setError(err.message || 'Помилка модерації.');
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-paper p-6">
      <h2 className="font-editorial text-xl font-semibold text-zinc-900">
        Коментарі та відгуки ({comments.length})
      </h2>

      {/* Add Comment Form */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <textarea
          rows={3}
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          placeholder={
            currentUser
              ? 'Поділіться враженнями або порадами щодо приготування...'
              : 'Увійдіть в акаунт, щоб залишити коментар'
          }
          className="w-full rounded-xl border border-zinc-300 bg-paper px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-700 focus:outline-none"
        />

        {error && (
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || (Boolean(currentUser) && newContent.trim().length < 2)}
            className="whitespace-nowrap shrink-0 btn btn-primary"
          >
            {currentUser
              ? submitting
                ? 'Надсилання...'
                : 'Опублікувати коментар'
              : 'Увійти, щоб коментувати'}
          </button>
        </div>
      </form>

      {/* Comments List */}
      <div className="mt-6 divide-y divide-zinc-200">
        {comments.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500">
            Ще немає коментарів. Будьте першим, хто поділиться відгуком.
          </p>
        ) : (
          comments.map((comment) => {
            const isOwner = currentUser?.id === comment.userId;
            const isAdmin = isStaff(currentUser?.role);
            const isEditing = editingId === comment.id;

            return (
              <div key={comment.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold text-zinc-900">{comment.userName}</span>
                    <span className="text-zinc-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-zinc-500">
                      {formatDateTimeUk(comment.createdAt)}
                    </span>
                    {comment.isEdited && !comment.isModerated && (
                      <span className="text-xs text-zinc-400">(ред.)</span>
                    )}
                  </div>

                  {(isOwner || isAdmin) && (
                    <div className="flex items-center gap-2">
                      {isOwner && !comment.isModerated && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(comment.id);
                            setEditDraft(comment.content);
                          }}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Редагувати</span>
                        </button>
                      )}

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleToggleModeration(comment)}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{comment.isModerated ? 'Відновити' : 'Модерувати'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDelete(comment.id)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Видалити</span>
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={2}
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-emerald-700 focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(comment.id)}
                        className="btn btn-primary btn-sm"
                      >
                        Зберегти
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-xl border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        Скасувати
                      </button>
                    </div>
                  </div>
                ) : comment.isModerated ? (
                  <div className="mt-2">
                    <p className="text-sm italic text-zinc-500">
                      [Коментар приховано модератором
                      {comment.moderationNote ? `: ${comment.moderationNote}` : ''}]
                    </p>
                    {/* Адміністратор бачить текст прихованого коментаря (сервер надсилає його лише йому). */}
                    {isAdmin && comment.content && (
                      <p className="mt-1.5 whitespace-pre-wrap rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2 text-sm text-zinc-500">
                        {comment.content}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
                    {comment.content}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
