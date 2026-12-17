import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "dataart-feedback-board";
const CATEGORIES = ["UI", "Performance", "Feature Request", "Bug"];

const starterFeedback = [
  {
    id: "starter-1",
    category: "Feature Request",
    text: "It would be great to save a report view and share it with my team.",
    votes: 18,
    createdAt: "2026-12-15T10:20:00.000Z",
  },
  {
    id: "starter-2",
    category: "UI",
    text: "A compact view would make it easier to scan a long list of results.",
    votes: 12,
    createdAt: "2026-12-14T08:45:00.000Z",
  },
  {
    id: "starter-3",
    category: "Performance",
    text: "The dashboard takes a little while to load when I have several projects open.",
    votes: 9,
    createdAt: "2026-12-12T14:15:00.000Z",
  },
];

function readFeedback() {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return starterFeedback;

  try {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) return parsed;
  } catch (error) {
    console.error("Could not read saved feedback.", error);
  }

  return starterFeedback;
}

function wordsIn(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 2),
  );
}

function findSimilarFeedback(text, feedback) {
  const submittedWords = wordsIn(text);
  if (submittedWords.size < 3) return null;

  return feedback
    .map((item) => {
      const existingWords = wordsIn(item.text);
      const overlap = [...submittedWords].filter((word) => existingWords.has(word));
      const score = overlap.length / Math.min(submittedWords.size, existingWords.size);
      return { item, score };
    })
    .filter((match) => match.score >= 0.55)
    .sort((a, b) => b.score - a.score)[0]?.item ?? null;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
    new Date(value),
  );
}

function Icon({ name, size = 18 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (name === "spark") {
    return (
      <svg {...common}>
        <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
        <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
      </svg>
    );
  }
  if (name === "search") {
    return (
      <svg {...common}>
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 4 4" />
      </svg>
    );
  }
  if (name === "arrow") {
    return (
      <svg {...common}>
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
    );
  }
  if (name === "trash") {
    return (
      <svg {...common}>
        <path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" />
      </svg>
    );
  }
  if (name === "check") {
    return (
      <svg {...common}>
        <path d="m5 12 4 4L19 6" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M7 10v10M4 10h3l4-4v12l-4-4H4zM15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" />
    </svg>
  );
}

function FeedbackBoard() {
  const [feedback, setFeedback] = useState(readFeedback);
  const [text, setText] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [filter, setFilter] = useState("All feedback");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(feedback));
      setStorageError(false);
    } catch (error) {
      console.error("Could not save feedback in this browser.", error);
      setStorageError(true);
    }
  }, [feedback]);

  const similarFeedback = useMemo(
    () => findSimilarFeedback(text, feedback),
    [text, feedback],
  );

  const filteredFeedback = useMemo(() => {
    const search = query.trim().toLowerCase();
    return feedback
      .filter((item) => filter === "All feedback" || item.category === filter)
      .filter(
        (item) =>
          !search ||
          item.text.toLowerCase().includes(search) ||
          item.category.toLowerCase().includes(search),
      )
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [feedback, filter, query]);

  function submitFeedback(event) {
    event.preventDefault();
    const cleanedText = text.trim();
    if (cleanedText.length < 10) {
      setMessage("Add a little more detail — at least 10 characters.");
      return;
    }

    setFeedback((current) => [
      {
        id: crypto.randomUUID(),
        category,
        text: cleanedText,
        votes: 0,
        createdAt: new Date().toISOString(),
      },
      ...current,
    ]);
    setText("");
    setMessage("Thanks for helping us make the product better.");
  }

  function voteFor(id) {
    setFeedback((current) =>
      current.map((item) => (item.id === id ? { ...item, votes: item.votes + 1 } : item)),
    );
  }

  function removeFeedback(id) {
    const removed = feedback.find((item) => item.id === id);
    setFeedback((current) => current.filter((item) => item.id !== id));
    setMessage(removed ? "Feedback removed." : "");
  }

  function supportSimilarIdea() {
    voteFor(similarFeedback.id);
    setText("");
    setMessage("You added your support to a similar idea.");
  }

  const totalVotes = feedback.reduce((total, item) => total + item.votes, 0);

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="DataArt feedback home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span>DataArt</span>
        </a>
        <div className="topbar-note">
          <span className="status-dot" />
          Your voice shapes what we build
        </div>
      </header>

      <main>
        <section className="intro">
          <div className="eyebrow"><span /> PRODUCT FEEDBACK</div>
          <h1>Better products<br />start with <em>better feedback.</em></h1>
          <p>Tell us what’s working, what isn’t, or what you wish existed. We’re listening.</p>
        </section>

        <section className="board" aria-label="Product feedback board">
          <aside className="composer-panel">
            <div className="panel-heading">
              <span className="heading-icon"><Icon name="spark" /></span>
              <div>
                <h2>Share an idea</h2>
                <p>A small note can make a big difference.</p>
              </div>
            </div>

            <form onSubmit={submitFeedback}>
              <fieldset className="category-picker">
                <legend>What’s it about?</legend>
                <div className="category-options">
                  {CATEGORIES.map((item) => (
                    <button
                      className={`category-option${category === item ? " selected" : ""}`}
                      key={item}
                      type="button"
                      aria-pressed={category === item}
                      onClick={() => setCategory(item)}
                    >
                      <span className={`category-dot category-${item.toLowerCase().replace(" ", "-")}`} />
                      {item}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="field-label" htmlFor="feedback-text">Your feedback</label>
              <textarea
                id="feedback-text"
                value={text}
                onChange={(event) => {
                  setText(event.target.value.slice(0, 500));
                  setMessage("");
                }}
                placeholder="What would make your experience better?"
                maxLength={500}
                rows={5}
              />
              <div className="input-meta">
                <span>Be specific — it helps us understand.</span>
                <span className={text.length > 450 ? "count-near-limit" : ""}>{text.length}/500</span>
              </div>

              {similarFeedback && (
                <div className="similar-note">
                  <div className="similar-icon"><Icon name="spark" size={16} /></div>
                  <div className="similar-copy">
                    <strong>This sounds familiar</strong>
                    <p>Someone already shared a similar idea. Add your support to help it stand out.</p>
                    <button type="button" onClick={supportSimilarIdea}>+1 support this idea</button>
                  </div>
                </div>
              )}

              <button className="submit-button" type="submit">
                Post feedback <span><Icon name="arrow" size={17} /></span>
              </button>
              {message && <p className="form-message" role="status">{message}</p>}
              {storageError && <p className="form-message error" role="alert">Your browser couldn’t save changes locally.</p>}
            </form>

            <div className="privacy-note">
              <span className="privacy-mark"><Icon name="check" size={14} /></span>
              Feedback is saved on this device.
            </div>
          </aside>

          <section className="feedback-panel" aria-label="Community feedback">
            <div className="list-heading">
              <div>
                <div className="eyebrow list-eyebrow">THE COMMUNITY</div>
                <h2>Ideas in motion <span>{feedback.length}</span></h2>
              </div>
              <div className="impact-stat">
                <strong>{totalVotes}</strong>
                <span>community<br />supports</span>
              </div>
            </div>

            <div className="toolbar">
              <div className="filter-tabs" role="group" aria-label="Filter feedback by category">
                {["All feedback", ...CATEGORIES].map((item) => (
                  <button
                    className={filter === item ? "active" : ""}
                    key={item}
                    type="button"
                    aria-pressed={filter === item}
                    onClick={() => setFilter(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <label className="search-box">
                <Icon name="search" size={17} />
                <input
                  type="search"
                  placeholder="Search ideas"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search feedback"
                />
              </label>
            </div>

            <div className="feedback-list" aria-live="polite">
              {filteredFeedback.length > 0 ? (
                filteredFeedback.map((item) => (
                  <article className="feedback-card" key={item.id}>
                    <div className="card-topline">
                      <span className="category-label"><span className={`category-dot category-${item.category.toLowerCase().replace(" ", "-")}`} />{item.category}</span>
                      <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
                    </div>
                    <p className="feedback-text">{item.text}</p>
                    <div className="card-actions">
                      <button className="support-button" type="button" onClick={() => voteFor(item.id)} aria-label={`Support idea, currently ${item.votes} supports`}>
                        <Icon name="thumb" size={16} />
                        <span>{item.votes}</span>
                        <span className="support-label">Support</span>
                      </button>
                      <button className="delete-button" type="button" onClick={() => removeFeedback(item.id)} aria-label="Delete feedback">
                        <Icon name="trash" size={15} /> Delete
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <div className="empty-state">
                  <span className="empty-icon"><Icon name="search" size={21} /></span>
                  <h3>{feedback.length === 0 ? "A fresh page" : "No ideas found"}</h3>
                  <p>{feedback.length === 0 ? "Be the first to share what could be better." : "Try another search or category."}</p>
                  {(query || filter !== "All feedback") && (
                    <button type="button" onClick={() => { setQuery(""); setFilter("All feedback"); }}>Clear filters</button>
                  )}
                </div>
              )}
            </div>
            <footer className="list-footer">
              <span><Icon name="spark" size={15} /> Built better, together.</span>
              <span>{filteredFeedback.length} {filteredFeedback.length === 1 ? "idea" : "ideas"} shown</span>
            </footer>
          </section>
        </section>
      </main>
      <div className="page-footer">DataArt <span>·</span> Product feedback board</div>
    </div>
  );
}

export default FeedbackBoard;
