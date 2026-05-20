import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Home,
  Trash2,
  BookOpen,
  Loader2,
  RefreshCw,
  Inbox,
} from "lucide-react";
import { listStories, deleteStory } from "@/lib/api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

function formatDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function LibraryPage({ setCurrentStory, setSavedId }) {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const data = await listStories();
      setStories(data);
    } catch (e) {
      toast.error("LOAD FAILED", { description: e.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleOpen = (story) => {
    setCurrentStory(story);
    setSavedId?.(story.id);
    navigate("/read");
  };

  const handleDelete = async (id) => {
    try {
      await deleteStory(id);
      setStories((prev) => prev.filter((s) => s.id !== id));
      toast.success("STORY PURGED");
    } catch (e) {
      toast.error("DELETE FAILED", { description: e.message });
    }
  };

  return (
    <div className="min-h-screen relative" data-testid="library-page">
      <div className="noise-overlay" />
      <div className="grid-bg absolute inset-0 opacity-40" />

      <header className="relative z-10 border-b-2 border-[#374151] px-6 md:px-12 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 bg-[#eab308]" />
          <span className="font-mono text-xs tracking-[0.3em] text-[#9ca3af]">
            UNDERGROUND // ARCHIVE
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            data-testid="library-refresh-btn"
            className="brutal-btn font-chivo font-bold text-xs tracking-[0.2em] uppercase flex items-center gap-2 px-3 py-2 border-2 border-[#374151] hover:border-[#eab308] hover:text-[#eab308] transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> SYNC
          </button>
          <Link
            to="/"
            data-testid="library-home-btn"
            className="brutal-btn font-chivo font-bold text-xs tracking-[0.2em] uppercase flex items-center gap-2 px-3 py-2 bg-[#e53935] text-white border-2 border-[#e53935]"
          >
            <Home className="w-4 h-4" /> NEW STORY
          </Link>
        </div>
      </header>

      <main className="relative z-10 px-6 md:px-12 py-10 max-w-7xl mx-auto">
        <div className="mb-10">
          <div className="font-mono text-xs tracking-[0.3em] text-[#eab308] mb-3">
            [VAULT // SAVED ARTIFACTS]
          </div>
          <h1 className="font-display text-5xl sm:text-6xl uppercase leading-none">
            THE <span className="text-[#eab308]">ARCHIVE</span>
          </h1>
          <p className="mt-3 font-mono text-sm text-[#9ca3af]">
            &gt; {stories.length} stor{stories.length === 1 ? "y" : "ies"} stored in the underground vault.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24 text-[#9ca3af] font-mono text-sm">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> LOADING ARCHIVE…
          </div>
        ) : stories.length === 0 ? (
          <div
            className="border-2 border-dashed border-[#374151] bg-[#0d0d0d] p-12 text-center"
            data-testid="library-empty"
          >
            <Inbox className="w-10 h-10 mx-auto text-[#4b5563] mb-4" />
            <div className="font-display text-3xl uppercase text-[#f3f4f6]">
              VAULT EMPTY
            </div>
            <p className="mt-3 font-mono text-sm text-[#9ca3af]">
              No stories archived yet. Roll the dice to summon your first one.
            </p>
            <Link
              to="/"
              className="brutal-btn brutal-btn-red inline-flex items-center gap-2 mt-6 font-chivo font-black uppercase tracking-[0.2em] text-sm px-6 py-3 bg-[#e53935] text-white border-2 border-[#e53935]"
            >
              ROLL DICE
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {stories.map((s) => (
              <article
                key={s.id}
                data-testid={`story-card-${s.id}`}
                className="group relative border-2 border-[#374151] bg-[#0d0d0d] p-5 hover:border-[#e53935] transition-colors flex flex-col"
              >
                <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.3em] text-[#4b5563] mb-3">
                  <span>#{s.id.slice(0, 8).toUpperCase()}</span>
                  <span className="text-[#eab308]">{(s.size || "").toUpperCase()}</span>
                </div>
                <h3 className="font-display text-2xl uppercase leading-[0.95] text-[#f3f4f6] mb-3 line-clamp-3">
                  {s.title}
                </h3>
                <div className="font-mono text-xs text-[#9ca3af] mb-2">
                  <span className="text-[#e53935]">{s.genre}</span> // DICE {s.dice}
                </div>
                <p className="font-mono text-xs text-[#6b7280] line-clamp-2 mb-4">
                  {s.topic}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-[#374151]">
                  <div className="font-mono text-[10px] tracking-[0.2em] text-[#4b5563]">
                    {formatDate(s.created_at)}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpen(s)}
                      data-testid={`story-open-${s.id}`}
                      className="font-chivo font-bold text-[10px] tracking-[0.2em] uppercase flex items-center gap-1 px-2 py-1.5 border-2 border-[#374151] hover:border-[#eab308] hover:text-[#eab308]"
                    >
                      <BookOpen className="w-3 h-3" /> READ
                    </button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button
                          type="button"
                          data-testid={`story-delete-${s.id}`}
                          className="font-chivo font-bold text-[10px] tracking-[0.2em] uppercase flex items-center gap-1 px-2 py-1.5 border-2 border-[#374151] hover:border-[#e53935] hover:text-[#e53935]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="rounded-none border-2 border-[#e53935] bg-[#0d0d0d] text-[#f3f4f6]">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="font-display uppercase tracking-tight text-2xl">
                            Purge story?
                          </AlertDialogTitle>
                          <AlertDialogDescription className="font-mono text-xs text-[#9ca3af]">
                            "{s.title}" will be permanently deleted from the
                            archive. This can't be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel
                            data-testid={`story-delete-cancel-${s.id}`}
                            className="rounded-none font-chivo uppercase tracking-[0.2em] text-xs border-2 border-[#374151] bg-transparent text-[#f3f4f6] hover:bg-[#1a1a1a]"
                          >
                            CANCEL
                          </AlertDialogCancel>
                          <AlertDialogAction
                            data-testid={`story-delete-confirm-${s.id}`}
                            onClick={() => handleDelete(s.id)}
                            className="rounded-none font-chivo uppercase tracking-[0.2em] text-xs bg-[#e53935] text-white hover:bg-[#ef5350]"
                          >
                            PURGE
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
