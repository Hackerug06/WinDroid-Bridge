import React, { useMemo, useState } from 'react';
import { ArrowLeft, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useOS } from '../../../context/OSContext';

const COLOR_MAP: Record<string, string> = {
  amber: 'border-amber-500/30 bg-amber-500/10',
  emerald: 'border-emerald-500/30 bg-emerald-500/10',
  sky: 'border-sky-500/30 bg-sky-500/10',
  slate: 'border-slate-500/25 bg-slate-500/10',
};

export const NotesApp: React.FC = () => {
  const { notes, addNote, updateNote, deleteNote, subsystem } = useOS();
  const dark = subsystem.androidDarkMode;

  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftColor, setDraftColor] = useState('amber');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [notes, query]);

  const openEditor = (noteId: string | null) => {
    if (noteId) {
      const target = notes.find((n) => n.id === noteId);
      if (!target) return;
      setEditingId(target.id);
      setDraftTitle(target.title);
      setDraftBody(target.body);
      setDraftColor(target.color);
    } else {
      setEditingId('new');
      setDraftTitle('');
      setDraftBody('');
      setDraftColor('amber');
    }
  };

  const saveAndBack = () => {
    if (draftTitle.trim() || draftBody.trim()) {
      if (editingId === 'new') {
        addNote({
          title: draftTitle.trim() || 'Untitled note',
          body: draftBody.trim(),
          color: draftColor,
        });
      } else if (editingId) {
        updateNote(editingId, {
          title: draftTitle.trim() || 'Untitled note',
          body: draftBody.trim(),
          color: draftColor,
        });
      }
    }
    setEditingId(null);
  };

  if (editingId) {
    return (
      <div
        className={`flex h-full flex-col ${
          dark ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-3 py-2.5">
          <button
            type="button"
            onClick={saveAndBack}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Save & Back</span>
          </button>
          <div className="flex items-center gap-1.5">
            {(['amber', 'emerald', 'sky', 'slate'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setDraftColor(c)}
                className={`h-5 w-5 rounded-full border ${
                  draftColor === c ? 'ring-2 ring-offset-1 ring-slate-400 dark:ring-offset-slate-950' : ''
                } ${
                  c === 'amber'
                    ? 'bg-amber-400 border-amber-500'
                    : c === 'emerald'
                      ? 'bg-emerald-400 border-emerald-500'
                      : c === 'sky'
                        ? 'bg-sky-400 border-sky-500'
                        : 'bg-slate-400 border-slate-500'
                }`}
              />
            ))}
          </div>
        </div>
        <div className="flex flex-1 flex-col p-4 gap-3">
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="Title"
            className="bg-transparent text-lg font-semibold focus:outline-none"
          />
          <textarea
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            placeholder="Write a note…"
            className="os-scroll flex-1 resize-none bg-transparent text-sm leading-relaxed focus:outline-none"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full flex-col ${
        dark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <div className="p-3">
        <div
          className={`flex items-center gap-2 rounded-full px-3.5 py-2 border ${
            dark
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes"
            className="w-full bg-transparent text-xs focus:outline-none"
          />
        </div>
      </div>

      <div className="os-scroll flex-1 overflow-y-auto px-3 pb-20 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-400">
            No notes yet. Tap + to create one.
          </div>
        ) : (
          filtered.map((note) => (
            <div
              key={note.id}
              onClick={() => openEditor(note.id)}
              className={`cursor-pointer rounded-xl border p-3.5 transition-colors hover:opacity-90 ${
                COLOR_MAP[note.color] ?? COLOR_MAP.slate
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold">{note.title}</h3>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateNote(note.id, { pinned: !note.pinned });
                    }}
                    title="Pin note"
                    className={`rounded p-1 ${
                      note.pinned ? 'text-amber-500' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNote(note.id);
                    }}
                    title="Delete note"
                    className="rounded p-1 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed opacity-85 line-clamp-3">
                {note.body}
              </p>
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        onClick={() => openEditor(null)}
        aria-label="New note"
        className="absolute bottom-4 right-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-slate-950 shadow-lg hover:bg-amber-400 transition-transform active:scale-95"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
};
