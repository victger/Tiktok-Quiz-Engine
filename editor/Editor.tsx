import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Player, PlayerRef } from "@remotion/player";
import { QuizVideo } from "../src/QuizVideo";
import { QuizData, QuizQuestion } from "../src/engine/schema";
import {
  FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  getQuestionGlobalStart,
  getTotalDurationFrames,
  setQuiz,
  setStaticFileList,
} from "../src/engine/timing";

const LETTERS = ["A", "B", "C", "D"];
const COLORS = ["#e8433a", "#1a6fd4", "#f0a500", "#2da84e"];

const emptyQuestion = (): QuizQuestion => ({
  question: "",
  category: "",
  questionImage: null,
  answers: ["", "", "", ""],
  correctIndex: 0,
  answerImages: [null, null, null, null],
  questionAudio: "",
  revealAudio: "",
  entertainment: "",
});

const mediaUrl = (p: string) => "/" + p.replace(/^\/?public\//, "");

function questionIssues(q: QuizQuestion): string[] {
  const issues: string[] = [];
  if (!q.question.trim()) issues.push("question vide");
  const empty = q.answers.filter((a) => !a.trim()).length;
  if (empty) issues.push(empty === 1 ? "1 réponse vide" : `${empty} réponses vides`);
  return issues;
}

// ── Sélecteur d'image : glisser-déposer ou clic ─────────────────────────────

const ImagePicker: React.FC<{
  value: string | null | undefined;
  files: string[];
  onChange: (path: string | null) => void;
  onUploaded: () => void;
  small?: boolean;
}> = ({ value, files, onChange, onUploaded, small }) => {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    const res = await fetch(`/api/upload?name=${encodeURIComponent(file.name)}`, { method: "POST", body: file });
    const data = await res.json();
    setBusy(false);
    if (data.path) {
      onChange(data.path);
      onUploaded();
    } else alert(data.error);
  };

  const exists = value ? files.includes(value.replace(/^\/?public\//, "")) : false;

  return (
    <div
      className={`picker ${small ? "picker-small" : ""} ${over ? "picker-over" : ""}`}
      onClick={() => !value && input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files[0];
        if (f) upload(f);
      }}
    >
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      {busy ? (
        <span className="picker-hint">Envoi…</span>
      ) : value && exists ? (
        <>
          <img src={mediaUrl(value)} alt="" />
          <button className="picker-remove" title="Retirer l'image" onClick={(e) => { e.stopPropagation(); onChange(null); }}>×</button>
        </>
      ) : value ? (
        <>
          <span className="picker-hint picker-missing">{small ? "Introuvable" : "Image introuvable"}</span>
          <button className="picker-remove" title="Retirer l'image" onClick={(e) => { e.stopPropagation(); onChange(null); }}>×</button>
        </>
      ) : (
        <span className="picker-hint">{small ? "+ Image" : "Glisse une image ici ou clique"}</span>
      )}
    </div>
  );
};

// ── Carte d'une question ────────────────────────────────────────────────────

const QuestionCard: React.FC<{
  q: QuizQuestion;
  index: number;
  count: number;
  active: boolean;
  files: string[];
  onChange: (q: QuizQuestion) => void;
  onFocus: () => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onUploaded: () => void;
}> = ({ q, index, count, active, files, onChange, onFocus, onMove, onDuplicate, onDelete, onUploaded }) => {
  const set = (patch: Partial<QuizQuestion>) => onChange({ ...q, ...patch });
  const issues = questionIssues(q);
  const answerImages = q.answerImages ?? [null, null, null, null];

  return (
    <section className={`card ${active ? "card-active" : ""}`} onFocusCapture={onFocus} onClick={onFocus}>
      <header className="card-head">
        <h2>Question {index + 1}</h2>
        {issues.length > 0 && <span className="badge-warn">À compléter : {issues.join(", ")}</span>}
        <div className="card-actions">
          <button className="icon" title="Monter" disabled={index === 0} onClick={() => onMove(-1)}>↑</button>
          <button className="icon" title="Descendre" disabled={index === count - 1} onClick={() => onMove(1)}>↓</button>
          <button className="icon" title="Dupliquer" onClick={onDuplicate}>⧉</button>
          <button className="icon danger" title="Supprimer" disabled={count === 1} onClick={onDelete}>🗑</button>
        </div>
      </header>

      <div className="row">
        <label className="field grow">
          <span>Question</span>
          <textarea rows={2} value={q.question} placeholder="Ex. : Quel club a gagné le plus de Ligues des Champions ?" onChange={(e) => set({ question: e.target.value })} />
        </label>
        <label className="field cat">
          <span>Catégorie</span>
          <input value={q.category ?? ""} placeholder="Ex. : Clubs" onChange={(e) => set({ category: e.target.value })} />
        </label>
      </div>

      <div className="field">
        <span>Image de la question <em>(optionnel)</em></span>
        <ImagePicker value={q.questionImage} files={files} onChange={(p) => set({ questionImage: p })} onUploaded={onUploaded} />
      </div>

      <div className="field">
        <span>Réponses — clique sur la lettre pour choisir la bonne</span>
        <div className="answers">
          {q.answers.map((a, i) => {
            const correct = q.correctIndex === i;
            return (
              <div key={i} className={`answer ${correct ? "answer-correct" : ""}`}>
                <button
                  className="letter"
                  style={{ background: correct ? "#16a34a" : COLORS[i] }}
                  title={correct ? "Bonne réponse" : "Marquer comme bonne réponse"}
                  onClick={() => set({ correctIndex: i })}
                >
                  {correct ? "✓" : LETTERS[i]}
                </button>
                <input
                  value={a}
                  placeholder={`Réponse ${LETTERS[i]}`}
                  onChange={(e) => {
                    const answers = [...q.answers];
                    answers[i] = e.target.value;
                    set({ answers });
                  }}
                />
                <ImagePicker
                  small
                  value={answerImages[i]}
                  files={files}
                  onUploaded={onUploaded}
                  onChange={(p) => {
                    const imgs = [...answerImages];
                    imgs[i] = p;
                    set({ answerImages: imgs });
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      <details className="advanced">
        <summary>Voix off (optionnel)</summary>
        <label className="field">
          <span>Pendant la question</span>
          <input value={q.questionAudio} onChange={(e) => set({ questionAudio: e.target.value })} />
        </label>
        <label className="field">
          <span>À la révélation</span>
          <input value={q.revealAudio} onChange={(e) => set({ revealAudio: e.target.value })} />
        </label>
        <label className="field">
          <span>Phrase d'animation</span>
          <input value={q.entertainment} onChange={(e) => set({ entertainment: e.target.value })} />
        </label>
      </details>
    </section>
  );
};

// ── Éditeur ─────────────────────────────────────────────────────────────────

export const Editor: React.FC = () => {
  const [quiz, setQuizState] = useState<QuizData | null>(null);
  const [saved, setSaved] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<string>("");
  const [rendering, setRendering] = useState(false);
  const player = useRef<PlayerRef>(null);

  const loadFiles = useCallback(async () => {
    const list: string[] = await (await fetch("/api/files")).json();
    setStaticFileList(list);
    setFiles(list);
  }, []);

  useEffect(() => {
    (async () => {
      await loadFiles();
      const q: QuizData = await (await fetch("/api/quiz")).json();
      setQuizState(q);
      setSaved(JSON.stringify(q));
    })();
  }, [loadFiles]);

  const dirty = quiz !== null && JSON.stringify(quiz) !== saved;

  const save = useCallback(async () => {
    if (!quiz) return;
    const res = await fetch("/api/quiz", { method: "POST", body: JSON.stringify(quiz) });
    if (res.ok) {
      setSaved(JSON.stringify(quiz));
      setStatus("Enregistré");
    } else setStatus("Erreur d'enregistrement");
  }, [quiz]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onLeave);
    };
  }, [save, dirty]);

  const duration = useMemo(() => {
    if (!quiz) return 1;
    setQuiz(quiz);
    return Math.max(1, getTotalDurationFrames());
  }, [quiz]);

  if (!quiz) return <div className="loading">Chargement…</div>;

  const update = (patch: Partial<QuizData>) => {
    setQuizState({ ...quiz, ...patch });
    setStatus("");
  };
  const setQuestions = (questions: QuizQuestion[]) => update({ questions });

  const focusQuestion = (i: number) => {
    if (i === active) return;
    setActive(i);
    setQuiz(quiz);
    player.current?.seekTo(getQuestionGlobalStart(i) + Math.round(FPS * 1.5));
  };

  const exportVideo = async () => {
    await save();
    setRendering(true);
    setStatus("Export en cours… (quelques minutes)");
    const res = await fetch("/api/render", { method: "POST" });
    const data = await res.json();
    setRendering(false);
    setStatus(data.path ? `Vidéo prête : ${data.path}` : data.error);
  };

  const issueCount = quiz.questions.filter((q) => questionIssues(q).length > 0).length;
  const seconds = Math.round(duration / FPS);

  return (
    <div className="app">
      <header className="topbar">
        <h1>Éditeur de quiz</h1>
        <span className="meta">
          {quiz.questions.length} questions · {seconds} s
          {issueCount > 0 && <span className="meta-warn"> · {issueCount} à compléter</span>}
        </span>
        <span className={`status ${dirty ? "status-dirty" : ""}`}>{dirty ? "Modifications non enregistrées" : status}</span>
        <button className="btn" onClick={save} disabled={!dirty}>Enregistrer <kbd>Ctrl+S</kbd></button>
        <button className="btn btn-primary" onClick={exportVideo} disabled={rendering}>
          {rendering ? "Export…" : "Exporter la vidéo"}
        </button>
      </header>

      <main className="layout">
        <div className="form">
          <section className="card settings">
            <h2>Réglages</h2>
            <label className="field inline">
              <span>Temps de réflexion par question</span>
              <input
                type="number"
                min={1}
                max={30}
                value={quiz.timing.displaySeconds}
                onChange={(e) => update({ timing: { ...quiz.timing, displaySeconds: Math.max(1, Number(e.target.value) || 1) } })}
              />
              <span>secondes</span>
            </label>
          </section>

          {quiz.questions.map((q, i) => (
            <QuestionCard
              key={i}
              q={q}
              index={i}
              count={quiz.questions.length}
              active={i === active}
              files={files}
              onUploaded={loadFiles}
              onFocus={() => focusQuestion(i)}
              onChange={(nq) => setQuestions(quiz.questions.map((x, j) => (j === i ? nq : x)))}
              onMove={(dir) => {
                const qs = [...quiz.questions];
                [qs[i], qs[i + dir]] = [qs[i + dir], qs[i]];
                setQuestions(qs);
                setActive(i + dir);
              }}
              onDuplicate={() => {
                const qs = [...quiz.questions];
                qs.splice(i + 1, 0, structuredClone(q));
                setQuestions(qs);
              }}
              onDelete={() => {
                if (!confirm(`Supprimer la question ${i + 1} ?`)) return;
                setQuestions(quiz.questions.filter((_, j) => j !== i));
                setActive(Math.max(0, Math.min(active, quiz.questions.length - 2)));
              }}
            />
          ))}

          <button
            className="add"
            onClick={() => {
              setQuestions([...quiz.questions, emptyQuestion()]);
              setActive(quiz.questions.length);
            }}
          >
            + Ajouter une question
          </button>
        </div>

        <aside className="preview">
          <div className="phone">
            <Player
              ref={player}
              component={QuizVideo}
              inputProps={quiz}
              durationInFrames={duration}
              fps={FPS}
              compositionWidth={VIDEO_WIDTH}
              compositionHeight={VIDEO_HEIGHT}
              style={{ width: "100%", aspectRatio: "9 / 16" }}
              controls
              loop
            />
          </div>
          <p className="preview-hint">Clique sur une question pour la voir dans l'aperçu.</p>
        </aside>
      </main>
    </div>
  );
};
