import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { Loader2, Library, ArrowRight } from "lucide-react";
import DiceFace from "@/components/DiceFace";
import { generateStory } from "@/lib/api";

const SIZES = [
  { id: "short", label: "SHORT", meta: "~2 CHAPTERS // 5 MIN" },
  { id: "medium", label: "MEDIUM", meta: "~4 CHAPTERS // 12 MIN" },
  { id: "long", label: "LONG", meta: "~6 CHAPTERS // 25 MIN" },
  { id: "epic", label: "EPIC", meta: "~10 CHAPTERS // 50 MIN" },
];

export default function HomePage({ setCurrentStory }) {
  const [size, setSize] = useState("medium");
  const [dice, setDice] = useState(3);
  const [rolling, setRolling] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [statusText, setStatusText] = useState("AWAITING ROLL");
  const navigate = useNavigate();

  const handleRoll = useCallback(async () => {
    if (rolling || generating) return;
    setRolling(true);
    setStatusText("ROLLING…");

    // visual roll animation
    let ticks = 0;
    const interval = setInterval(() => {
      setDice(Math.floor(Math.random() * 6) + 1);
      ticks += 1;
    }, 80);

    await new Promise((r) => setTimeout(r, 900));
    clearInterval(interval);
    const finalDice = Math.floor(Math.random() * 6) + 1;
    setDice(finalDice);
    setRolling(false);
    setStatusText(`DICE = ${finalDice} // SUMMONING STORY…`);
    setGenerating(true);

    try {
      const story = await generateStory(finalDice, size);
      setCurrentStory(story);
      toast.success("STORY MANIFESTED", { description: story.title });
      navigate("/read");
    } catch (e) {
      console.error(e);
      toast.error("GENERATION FAILED", {
        description: e?.response?.data?.detail || e.message || "Unknown error",
      });
      setStatusText("ERROR // TRY AGAIN");
    } finally {
      setGenerating(false);
    }
  }, [rolling, generating, size, navigate, setCurrentStory]);

  // Spacebar triggers roll
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Space" && !rolling && !generating) {
        e.preventDefault();
        handleRoll();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleRoll, rolling, generating]);

  const busy = rolling || generating;

  return (
    <div className="min-h-screen relative" data-testid="home-page">
      <div className="noise-overlay" />
      <div className="grid-bg absolute inset-0 opacity-60" />

      {/* Top bar */}
      <header className="relative z-10 border-b-2 border-[#374151] px-6 md:px-12 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 bg-[#e53935]" />
          <span className="font-mono text-xs tracking-[0.3em] text-[#9ca3af]">
            UNDERGROUND // STORY ENGINE v1.0
          </span>
        </div>
        <Link
          to="/library"
          data-testid="nav-library-btn"
          className="font-chivo font-bold text-xs tracking-[0.2em] uppercase flex items-center gap-2 px-4 py-2 border-2 border-[#374151] hover:border-[#eab308] hover:text-[#eab308] transition-colors"
        >
          <Library className="w-4 h-4" /> ARCHIVE
        </Link>
      </header>

      <main className="relative z-10 px-6 md:px-12 py-10 md:py-16 max-w-7xl mx-auto">
        {/* Hero / Title */}
        <div className="mb-12">
          <div className="font-mono text-xs tracking-[0.3em] text-[#e53935] mb-4">
            [SYS:: GENERATIVE FICTION TERMINAL]
          </div>
          <h1
            className="font-display text-6xl sm:text-7xl md:text-8xl text-[#f3f4f6] uppercase leading-[0.85]"
            data-testid="home-title"
          >
            ROLL THE DICE.<br />
            <span className="text-[#e53935]">SUMMON</span> A STORY.
          </h1>
          <p className="mt-6 max-w-2xl font-mono text-sm md:text-base text-[#9ca3af] leading-relaxed">
            &gt; Six faces. Infinite genres. Each roll fires a random topic + chaos
            level into an AI ghostwriter. The number doesn't pick the genre—it
            picks how hard the story bites.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-12 gap-4 md:gap-6">
          {/* Dice trigger */}
          <div className="col-span-12 lg:col-span-7 border-2 border-[#374151] bg-[#0d0d0d] p-8 md:p-12 flex flex-col items-center justify-center min-h-[440px] relative">
            <div className="absolute top-3 left-4 font-mono text-[10px] tracking-[0.3em] text-[#4b5563]">
              CHAMBER 01 // DICE
            </div>
            <div className="absolute top-3 right-4 font-mono text-[10px] tracking-[0.3em] text-[#4b5563]">
              {busy ? "BUSY" : "READY"}
            </div>

            <DiceFace value={dice} rolling={rolling} size={220} />

            <button
              type="button"
              onClick={handleRoll}
              disabled={busy}
              data-testid="dice-roll-btn"
              className="brutal-btn brutal-btn-red mt-10 font-chivo font-black uppercase tracking-[0.25em] text-base md:text-lg px-10 py-5 bg-[#e53935] text-white border-2 border-[#e53935] disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-3"
            >
              {generating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> GENERATING…
                </>
              ) : rolling ? (
                <>ROLLING…</>
              ) : (
                <>
                  ROLL DICE <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
            <div
              className="mt-5 font-mono text-xs tracking-[0.3em] text-[#9ca3af]"
              data-testid="dice-status"
            >
              <span className="text-[#eab308]">&gt;</span> {statusText}
              {busy && <span className="blink-caret">_</span>}
            </div>
            <div className="mt-2 font-mono text-[10px] tracking-[0.3em] text-[#4b5563]">
              PRESS [SPACE] TO ROLL
            </div>
          </div>

          {/* Size selector */}
          <div className="col-span-12 lg:col-span-5 grid grid-cols-2 gap-4 md:gap-6">
            <div className="col-span-2 border-2 border-[#374151] bg-[#0d0d0d] p-4">
              <div className="font-mono text-[10px] tracking-[0.3em] text-[#4b5563] mb-2">
                CHAMBER 02 // STORY SIZE
              </div>
              <div className="font-display text-2xl uppercase">
                LENGTH <span className="text-[#eab308]">/</span> INTENSITY
              </div>
            </div>
            {SIZES.map((s) => {
              const active = size === s.id;
              return (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setSize(s.id)}
                  data-testid={`size-${s.id}-btn`}
                  className={`brutal-btn text-left p-5 border-2 transition-colors ${
                    active
                      ? "bg-[#eab308] text-[#050505] border-[#eab308]"
                      : "bg-[#0d0d0d] text-[#f3f4f6] border-[#374151] hover:border-[#eab308]"
                  }`}
                >
                  <div className="font-display text-3xl uppercase leading-none">
                    {s.label}
                  </div>
                  <div
                    className={`mt-3 font-mono text-[10px] tracking-[0.25em] ${
                      active ? "text-[#050505]" : "text-[#9ca3af]"
                    }`}
                  >
                    {s.meta}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="col-span-12 md:col-span-6 border-2 border-[#374151] bg-[#0d0d0d] p-6">
            <div className="font-mono text-[10px] tracking-[0.3em] text-[#4b5563] mb-3">
              MANIFEST
            </div>
            <ul className="font-mono text-sm text-[#9ca3af] space-y-2">
              <li>
                <span className="text-[#e53935]">01</span> &nbsp; AI-WRITTEN
                CHAPTERS WITH GENERATED TITLES
              </li>
              <li>
                <span className="text-[#e53935]">02</span> &nbsp; TERMINAL PAGE
                FLIPPER FOR READING
              </li>
              <li>
                <span className="text-[#e53935]">03</span> &nbsp; EXPORT TO PDF
                / DIRECT PRINT
              </li>
              <li>
                <span className="text-[#e53935]">04</span> &nbsp; SAVE TO
                UNDERGROUND ARCHIVE
              </li>
            </ul>
          </div>

          <div className="col-span-12 md:col-span-6 border-2 border-[#e53935] bg-[#0d0d0d] p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 px-3 py-1 bg-[#e53935] font-mono text-[10px] tracking-[0.3em] text-white">
              HOT
            </div>
            <div className="font-mono text-[10px] tracking-[0.3em] text-[#4b5563] mb-3">
              DICE LAW
            </div>
            <p className="font-mono text-sm text-[#f3f4f6] leading-relaxed">
              &gt; The dice doesn't pick the plot — it picks the{" "}
              <span className="text-[#eab308]">chaos</span>. Roll a{" "}
              <span className="text-[#f3f4f6] font-bold">1</span> for a quiet
              hum. Roll a <span className="text-[#e53935] font-bold">6</span>{" "}
              and the ground splits open.
            </p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t-2 border-[#374151] px-6 md:px-12 py-4 mt-10 flex items-center justify-between font-mono text-[10px] tracking-[0.3em] text-[#4b5563]">
        <span>// AI ENGINE: GEMINI 3 FLASH</span>
        <span>© UNDERGROUND</span>
      </footer>
    </div>
  );
}
