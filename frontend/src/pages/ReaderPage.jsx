import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Printer,
  Download,
  Save,
  Library,
  Home,
  Loader2,
} from "lucide-react";
import { saveStory } from "@/lib/api";
import { exportStoryAsPdf } from "@/lib/exportPdf";

export default function ReaderPage({ story, savedId, onSaved }) {
  const [page, setPage] = useState(0); // 0 = cover, 1..N = chapters
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!story) navigate("/");
  }, [story, navigate]);

  const totalPages = (story?.chapters?.length || 0) + 1;

  const next = useCallback(() => {
    setPage((p) => Math.min(totalPages - 1, p + 1));
  }, [totalPages]);
  const prev = useCallback(() => {
    setPage((p) => Math.max(0, p - 1));
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  const handleSave = async () => {
    if (!story || savedId) return;
    setSaving(true);
    try {
      const saved = await saveStory({
        title: story.title,
        topic: story.topic,
        genre: story.genre,
        size: story.size,
        dice: story.dice,
        chapters: story.chapters,
        word_count: story.word_count || 0,
      });
      onSaved?.(saved.id);
      toast.success("ARCHIVED", { description: saved.title });
    } catch (e) {
      toast.error("SAVE FAILED", {
        description: e?.response?.data?.detail || e.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportPdf = () => {
    try {
      exportStoryAsPdf(story);
      toast.success("PDF EXPORTED");
    } catch (e) {
      toast.error("EXPORT FAILED", { description: e.message });
    }
  };

  if (!story) return null;

  const isCover = page === 0;
  const chapter = isCover ? null : story.chapters[page - 1];

  return (
    <div className="min-h-screen relative flex flex-col" data-testid="reader-page">
      <div className="noise-overlay no-print" />

      {/* Top action bar */}
      <header className="no-print relative z-10 border-b-2 border-[#374151] px-4 md:px-8 py-3 flex items-center justify-between gap-3 flex-wrap bg-[#050505]">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            data-testid="reader-home-btn"
            className="font-chivo font-bold text-xs tracking-[0.2em] uppercase flex items-center gap-2 px-3 py-2 border-2 border-[#374151] hover:border-[#eab308] hover:text-[#eab308] transition-colors"
          >
            <Home className="w-4 h-4" /> HOME
          </Link>
          <Link
            to="/library"
            data-testid="reader-library-btn"
            className="font-chivo font-bold text-xs tracking-[0.2em] uppercase flex items-center gap-2 px-3 py-2 border-2 border-[#374151] hover:border-[#eab308] hover:text-[#eab308] transition-colors"
          >
            <Library className="w-4 h-4" /> ARCHIVE
          </Link>
          <div className="font-mono text-[10px] tracking-[0.3em] text-[#4b5563] hidden md:block truncate max-w-[260px]">
            // {story.title?.toUpperCase()}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !!savedId}
            data-testid="story-save-btn"
            className="brutal-btn font-chivo font-bold text-xs tracking-[0.2em] uppercase flex items-center gap-2 px-3 py-2 border-2 border-[#374151] hover:border-[#eab308] hover:text-[#eab308] transition-colors disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {savedId ? "ARCHIVED" : "SAVE"}
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            data-testid="story-export-pdf-btn"
            className="brutal-btn font-chivo font-bold text-xs tracking-[0.2em] uppercase flex items-center gap-2 px-3 py-2 border-2 border-[#374151] hover:border-[#eab308] hover:text-[#eab308] transition-colors"
          >
            <Download className="w-4 h-4" /> PDF
          </button>
          <button
            type="button"
            onClick={handlePrint}
            data-testid="story-print-btn"
            className="brutal-btn font-chivo font-bold text-xs tracking-[0.2em] uppercase flex items-center gap-2 px-3 py-2 border-2 border-[#374151] hover:border-[#eab308] hover:text-[#eab308] transition-colors"
          >
            <Printer className="w-4 h-4" /> PRINT
          </button>
        </div>
      </header>

      {/* Reader main */}
      <main className="no-print relative z-10 flex-1 px-4 md:px-8 py-6 md:py-10 max-w-5xl w-full mx-auto">
        {/* Meta bar */}
        <div className="flex items-center justify-between flex-wrap gap-2 font-mono text-[10px] tracking-[0.3em] text-[#4b5563] mb-4">
          <div>
            DOSSIER#{(story.id || "X").slice(0, 8).toUpperCase()} //{" "}
            GENRE: <span className="text-[#e53935]">{story.genre}</span>
          </div>
          <div data-testid="reader-page-indicator">
            [PAGE {String(page + 1).padStart(2, "0")} //{" "}
            {String(totalPages).padStart(2, "0")}]
          </div>
        </div>

        {/* Page */}
        <div
          key={page}
          className="page-in scanlines relative bg-[#0d0d0d] border-2 border-[#374151] p-6 md:p-12 min-h-[60vh]"
          data-testid="reader-page-content"
        >
          {isCover ? (
            <div className="flex flex-col items-start gap-6">
              <div className="font-mono text-[10px] tracking-[0.3em] text-[#e53935]">
                ::: STORY ARTIFACT :::
              </div>
              <h1
                className="font-display text-5xl md:text-7xl uppercase leading-[0.9] text-[#f3f4f6]"
                data-testid="story-title"
              >
                {story.title}
              </h1>
              <div className="w-24 h-[3px] bg-[#e53935]" />
              <div className="font-mono text-sm text-[#9ca3af] space-y-1">
                <div>
                  TOPIC SEED &nbsp; :: <span className="text-[#f3f4f6]">{story.topic}</span>
                </div>
                <div>
                  GENRE &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; :: <span className="text-[#f3f4f6]">{story.genre}</span>
                </div>
                <div>
                  SIZE &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; :: <span className="text-[#f3f4f6]">{(story.size || "").toUpperCase()}</span>
                </div>
                <div>
                  DICE ROLL &nbsp; :: <span className="text-[#eab308]">{story.dice}</span>
                </div>
                <div>
                  CHAPTERS &nbsp;&nbsp; :: <span className="text-[#f3f4f6]">{story.chapters?.length}</span>
                </div>
                <div>
                  WORDS &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; :: <span className="text-[#f3f4f6]">{story.word_count}</span>
                </div>
              </div>
              <div className="font-mono text-xs text-[#4b5563] mt-4">
                &gt; PRESS NEXT OR &nbsp;<kbd className="border border-[#374151] px-1">→</kbd>&nbsp; TO BEGIN_
              </div>
            </div>
          ) : (
            <div>
              <div className="font-mono text-[10px] tracking-[0.3em] text-[#eab308] mb-3">
                CHAPTER {String(page).padStart(2, "0")} //{" "}
                {String(story.chapters.length).padStart(2, "0")}
              </div>
              <h2
                className="font-display text-3xl md:text-5xl uppercase leading-[0.95] text-[#f3f4f6] mb-8"
                data-testid="chapter-title"
              >
                {chapter.title}
              </h2>
              <div
                className="font-mono text-[15px] md:text-base leading-[1.85] text-[#e5e7eb] whitespace-pre-wrap"
                data-testid="chapter-content"
              >
                {chapter.content}
              </div>
            </div>
          )}
        </div>

        {/* Pager controls */}
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={prev}
            disabled={page === 0}
            data-testid="reader-prev-btn"
            className="brutal-btn flex items-center gap-2 font-chivo font-black uppercase tracking-[0.2em] text-sm px-5 py-3 bg-[#0d0d0d] text-[#f3f4f6] border-2 border-[#374151] hover:border-white disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" /> PREV
          </button>

          <div className="flex-1 h-1 bg-[#1a1a1a] relative mx-2">
            <div
              className="absolute top-0 left-0 h-full bg-[#e53935] transition-all"
              style={{ width: `${((page + 1) / totalPages) * 100}%` }}
            />
          </div>

          <button
            type="button"
            onClick={next}
            disabled={page >= totalPages - 1}
            data-testid="reader-next-btn"
            className="brutal-btn flex items-center gap-2 font-chivo font-black uppercase tracking-[0.2em] text-sm px-5 py-3 bg-[#e53935] text-white border-2 border-[#e53935] hover:border-white disabled:opacity-30 disabled:cursor-not-allowed"
          >
            NEXT <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </main>

      {/* Print-only layout */}
      <div className="print-only">
        <div className="print-page">
          <div style={{ fontFamily: "monospace", fontSize: 10, letterSpacing: 2 }}>
            // UNDERGROUND STORY ARCHIVE
          </div>
          <h1 style={{ fontSize: 36, margin: "16px 0", textTransform: "uppercase" }}>
            {story.title}
          </h1>
          <div style={{ fontFamily: "monospace", fontSize: 12, color: "#333" }}>
            <div>GENRE: {story.genre}</div>
            <div>SIZE: {(story.size || "").toUpperCase()}</div>
            <div>DICE: {story.dice}</div>
            <div>TOPIC: {story.topic}</div>
            <div>WORDS: {story.word_count}</div>
          </div>
        </div>
        {story.chapters?.map((c, i) => (
          <div className="print-page" key={i}>
            <div style={{ fontFamily: "monospace", fontSize: 10, letterSpacing: 2, color: "#777" }}>
              [CHAPTER {String(i + 1).padStart(2, "0")} //{" "}
              {String(story.chapters.length).padStart(2, "0")}]
            </div>
            <h2 style={{ fontSize: 24, margin: "10px 0", textTransform: "uppercase" }}>
              {c.title}
            </h2>
            <p
              style={{
                fontFamily: "monospace",
                fontSize: 12,
                lineHeight: 1.7,
                whiteSpace: "pre-wrap",
              }}
            >
              {c.content}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
