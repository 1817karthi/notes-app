import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "notes-app-data-v1";
const VIEWS = {
  ACTIVE: "active",
  ARCHIVED: "archived",
  TRASH: "trash",
};

const emptyForm = {
  title: "",
  description: "",
  tags: "",
};

function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseTags(value) {
  return value
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean)
    .filter((tag, index, arr) => arr.indexOf(tag) === index);
}

function formatDate(isoDate) {
  return new Date(isoDate).toLocaleString();
}

function App() {
  const [notes, setNotes] = useState(loadNotes);
  const [view, setView] = useState(VIEWS.ACTIVE);
  const [form, setForm] = useState(emptyForm);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTag, setSelectedTag] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [expandedNote, setExpandedNote] = useState(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  }, [notes]);

  const availableTags = useMemo(() => {
    const tags = new Set();
    notes.forEach((note) => {
      note.tags.forEach((tag) => tags.add(tag));
    });
    return [...tags].sort();
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const visible = notes.filter((note) => {
      if (view === VIEWS.ACTIVE) return !note.archived && !note.trashed;
      if (view === VIEWS.ARCHIVED) return note.archived && !note.trashed;
      return note.trashed;
    });

    return visible
      .filter((note) => {
        if (!term) return true;
        return (
          note.title.toLowerCase().includes(term) ||
          note.description.toLowerCase().includes(term)
        );
      })
      .filter((note) => {
        if (selectedTag === "all") return true;
        return note.tags.includes(selectedTag);
      })
      .sort((a, b) => {
        if (!a.trashed && !b.trashed && a.pinned !== b.pinned) {
          return a.pinned ? -1 : 1;
        }
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });
  }, [notes, view, searchTerm, selectedTag]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const submitNote = (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim()) return;

    const tags = parseTags(form.tags);
    const now = new Date().toISOString();

    if (editingId) {
      setNotes((current) =>
        current.map((note) =>
          note.id === editingId
            ? {
                ...note,
                title: form.title.trim(),
                description: form.description.trim(),
                tags,
                updatedAt: now,
              }
            : note
        )
      );
      resetForm();
      return;
    }

    const newNote = {
      id: crypto.randomUUID(),
      title: form.title.trim(),
      description: form.description.trim(),
      tags,
      pinned: false,
      archived: false,
      trashed: false,
      createdAt: now,
      updatedAt: now,
    };

    setNotes((current) => [newNote, ...current]);
    resetForm();
  };

  const startEditing = (note) => {
    setEditingId(note.id);
    setForm({
      title: note.title,
      description: note.description,
      tags: note.tags.join(", "),
    });
  };

  const updateNote = (id, updates) => {
    setNotes((current) =>
      current.map((note) =>
        note.id === id ? { ...note, ...updates, updatedAt: new Date().toISOString() } : note
      )
    );
  };

  const moveToTrash = (id) => {
    updateNote(id, { trashed: true, archived: false, pinned: false });
  };

  const restoreFromTrash = (id) => {
    updateNote(id, { trashed: false, archived: false });
  };

  const deleteForever = (id) => {
    setNotes((current) => current.filter((note) => note.id !== id));
    setExpandedNote((current) => (current?.id === id ? null : current));
  };

  return (
    <main className="min-h-screen bg-slate-100">
      <div className="mx-auto max-w-7xl p-4 md:p-8">
        <header className="mb-6 rounded-xl bg-white p-5 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Notes App</h1>
          <p className="mt-2 text-sm text-slate-600">
            Create, search, tag, pin, archive, and recover your notes with local persistence.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <section className="rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">
              {editingId ? "Edit note" : "Create a note"}
            </h2>
            <form onSubmit={submitNote} className="space-y-3">
              <input
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Title"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                required
              />
              <textarea
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Description"
                rows={5}
                className="w-full resize-none rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                required
              />
              <input
                value={form.tags}
                onChange={(e) => setForm((prev) => ({ ...prev, tags: e.target.value }))}
                placeholder="Tags (comma separated)"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  {editingId ? "Update note" : "Add note"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="space-y-4">
            <div className="rounded-xl bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-3 md:flex-row">
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by title or content..."
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
                <select
                  value={selectedTag}
                  onChange={(e) => setSelectedTag(e.target.value)}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  <option value="all">All tags</option>
                  {availableTags.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.values(VIEWS).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setView(tab)}
                    className={`rounded-full px-3 py-1 text-sm capitalize ${
                      view === tab
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {filteredNotes.length === 0 ? (
              <div className="rounded-xl bg-white p-8 text-center text-slate-500 shadow-sm">
                No notes found for this view.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredNotes.map((note) => (
                  <article key={note.id} className="rounded-xl bg-white p-4 shadow-sm">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold text-slate-900">{note.title}</h3>
                      {note.pinned && !note.trashed && (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-700">
                          Pinned
                        </span>
                      )}
                    </div>
                    <p className="max-h-24 overflow-hidden text-sm text-slate-600">
                      {note.description}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      Updated {formatDate(note.updatedAt)}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1">
                      {note.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        onClick={() => setExpandedNote(note)}
                        className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100"
                      >
                        View
                      </button>
                      {!note.trashed && (
                        <button
                          onClick={() => startEditing(note)}
                          className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100"
                        >
                          Edit
                        </button>
                      )}

                      {!note.trashed && !note.archived && (
                        <button
                          onClick={() => updateNote(note.id, { pinned: !note.pinned })}
                          className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100"
                        >
                          {note.pinned ? "Unpin" : "Pin"}
                        </button>
                      )}

                      {!note.trashed && (
                        <button
                          onClick={() => updateNote(note.id, { archived: !note.archived, pinned: false })}
                          className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100"
                        >
                          {note.archived ? "Unarchive" : "Archive"}
                        </button>
                      )}

                      {!note.trashed ? (
                        <button
                          onClick={() => moveToTrash(note.id)}
                          className="rounded-md bg-rose-50 px-2 py-1 text-xs text-rose-700 hover:bg-rose-100"
                        >
                          Trash
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => restoreFromTrash(note.id)}
                            className="rounded-md bg-emerald-50 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-100"
                          >
                            Restore
                          </button>
                          <button
                            onClick={() => deleteForever(note.id)}
                            className="rounded-md bg-rose-50 px-2 py-1 text-xs text-rose-700 hover:bg-rose-100"
                          >
                            Delete forever
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {expandedNote && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-xl bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-xl font-bold text-slate-900">{expandedNote.title}</h3>
              <button
                onClick={() => setExpandedNote(null)}
                className="rounded-md border border-slate-300 px-2 py-1 text-sm hover:bg-slate-100"
              >
                Close
              </button>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm text-slate-700">
              {expandedNote.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {expandedNote.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-blue-100 px-3 py-1 text-xs text-blue-700"
                >
                  #{tag}
                </span>
              ))}
            </div>
            <p className="mt-4 text-xs text-slate-400">Updated {formatDate(expandedNote.updatedAt)}</p>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
