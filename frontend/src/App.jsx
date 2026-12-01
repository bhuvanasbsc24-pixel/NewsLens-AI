import { useState, useEffect } from "react";
import "./App.css";

const API = "https://newslens-ai-1-m9o9.onrender.com";
const CATEGORIES = ["BUSINESS", "POLITICS", "SPORTS", "TECH"];

const styles = {
  app: { minHeight: "100vh", display: "flex", background: "#0b1020", color: "#e5e7eb", fontFamily: "Inter,Arial,sans-serif" },
  sidebar: { width: "235px", minWidth: "235px", background: "#111827", borderRight: "1px solid #273244", padding: "25px 16px", boxSizing: "border-box" },
  logo: { fontSize: "24px", fontWeight: "800", color: "#60a5fa", marginBottom: "6px" },
  subtitle: { fontSize: "12px", color: "#9ca3af", marginBottom: "35px" },
  nav: { width: "100%", textAlign: "left", padding: "13px", marginBottom: "8px", borderRadius: "10px", border: "none", cursor: "pointer", fontSize: "14px" },
  main: { flex: 1, padding: "35px", minWidth: 0, overflow: "hidden" },
  card: { background: "#151e30", border: "1px solid #263449", borderRadius: "16px", padding: "24px", marginBottom: "20px", boxSizing: "border-box" },
  input: { width: "100%", padding: "13px", borderRadius: "10px", border: "1px solid #334155", background: "#0f172a", color: "#e5e7eb", boxSizing: "border-box", fontSize: "14px", marginTop: "8px" },
  button: { padding: "12px 18px", borderRadius: "10px", border: "none", background: "#3b82f6", color: "white", fontWeight: "600", cursor: "pointer", marginTop: "14px" },
  muted: { color: "#9ca3af", fontSize: "13px" },
};

function App() {
  const [page, setPage] = useState("dashboard");
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [performanceData, setPerformanceData] = useState(null);
  const [performanceLoading, setPerformanceLoading] = useState(false);
  const [performanceError, setPerformanceError] = useState("");

  const [headline, setHeadline] = useState("");
  const [description, setDescription] = useState("");
  const [mode, setMode] = useState("headline");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [compareHeadline, setCompareHeadline] = useState("");
  const [compareDescription, setCompareDescription] = useState("");
  const [comparison, setComparison] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState("");

  const [historySearch, setHistorySearch] = useState("");
  const [historyCategory, setHistoryCategory] = useState("ALL");
  const [historyMode, setHistoryMode] = useState("ALL");

  const pageTitles = {
    dashboard: "Dashboard",
    classification: "News Classification",
    comparison: "Model Comparison Lab",
    history: "Classification History",
    analytics: "Analytics",
    performance: "Actual Model Performance",
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    if (page === "performance" && !performanceData && !performanceLoading) {
      fetchPerformance();
    }
  }, [page, performanceData, performanceLoading]);

  const toPercent = (value) => {
    const n = Number(value ?? 0);
    return Number.isFinite(n) ? n : 0;
  };

  async function fetchHistory() {
    setHistoryLoading(true);
    try {
      const response = await fetch(`${API}/history`);
      if (!response.ok) throw new Error("History fetch failed");
      const data = await response.json();
      setHistory(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function fetchPerformance() {
    setPerformanceLoading(true);
    setPerformanceError("");
    try {
      const response = await fetch(`${API}/model-performance`);
      if (!response.ok) throw new Error("Performance evaluation failed");
      const data = await response.json();
      setPerformanceData(data);
    } catch (e) {
      setPerformanceError(
        "Unable to load actual model performance. Check that the backend is running."
      );
    } finally {
      setPerformanceLoading(false);
    }
  }

  async function handleClassify() {
    if (!headline.trim()) {
      setError("Please enter a headline.");
      return;
    }

    if (mode === "combined" && !description.trim()) {
      setError("Please enter a description.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${API}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: headline.trim(),
          description: mode === "combined" ? description.trim() : "",
        }),
      });

      if (!response.ok) throw new Error("Prediction failed");

      const data = await response.json();
      setResult(data);
      await fetchHistory();
    } catch (e) {
      setError("Unable to connect to the backend.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCompare() {
    if (!compareHeadline.trim()) {
      setCompareError("Please enter a headline.");
      return;
    }

    setCompareLoading(true);
    setCompareError("");
    setComparison(null);

    try {
      const response = await fetch(`${API}/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: compareHeadline.trim(),
          description: compareDescription.trim(),
        }),
      });

      if (!response.ok) throw new Error("Comparison failed");
      const data = await response.json();
      setComparison(data);
    } catch (e) {
      setCompareError("Unable to compare models. Check the backend.");
    } finally {
      setCompareLoading(false);
    }
  }

  async function deleteHistoryItem(id) {
    if (!window.confirm("Delete this record?")) return;

    try {
      const response = await fetch(`${API}/history/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Delete failed");
      await fetchHistory();
    } catch (e) {
      alert("Unable to delete the record.");
    }
  }

  async function clearHistory() {
    if (!window.confirm("Delete ALL classification history?")) return;

    try {
      const response = await fetch(`${API}/history`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Clear failed");
      setHistory([]);
    } catch (e) {
      alert("Unable to clear history.");
    }
  }

  function exportCSV(records) {
    if (!records.length) {
      alert("No records to export.");
      return;
    }

    const headers = ["Headline", "Description", "Category", "Confidence", "Mode", "Date"];
    const rows = records.map((item) => [
      item.headline,
      item.description || "",
      item.category,
      item.confidence,
      item.mode,
      item.timestamp || "",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "NewsLens_History.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const filteredHistory = history.filter((item) => {
    const searchMatch = (item.headline || "")
      .toLowerCase()
      .includes(historySearch.toLowerCase());
    const categoryMatch =
      historyCategory === "ALL" || item.category === historyCategory;
    const modeMatch = historyMode === "ALL" || item.mode === historyMode;
    return searchMatch && categoryMatch && modeMatch;
  });

  const changePage = (newPage) => {
    setPage(newPage);
    setError("");
    setCompareError("");
  };

    function ProbabilityBars({ probabilities }) {
    if (!probabilities) return null;

    return (
      <div style={{ marginTop: "20px" }}>
        <h4>Category Probability Distribution</h4>
        {CATEGORIES.map((category) => {
          const value = toPercent(probabilities[category]);
          return (
            <div key={category} style={{ marginBottom: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                <span>{category}</span>
                <span>{value.toFixed(2)}%</span>
              </div>
              <div style={{ height: "8px", background: "#263449", borderRadius: "10px", overflow: "hidden" }}>
                <div style={{ width: `${Math.min(value, 100)}%`, height: "100%", background: "#60a5fa" }} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  function ResultCard({ data }) {
    if (!data) return null;

    const confidence = toPercent(data.confidence);
    const category = data.category || data.prediction || "Unknown";
    const level = confidence >= 80 ? "HIGH" : confidence >= 50 ? "MODERATE" : "LOW";
    const color = confidence >= 80 ? "#34d399" : confidence >= 50 ? "#fbbf24" : "#f87171";

    return (
      <div style={styles.card}>
        <h2 style={{ color: "#60a5fa" }}>{category}</h2>
        <p>Confidence: <strong>{confidence.toFixed(2)}%</strong></p>
        <span style={{ color, fontWeight: "700" }}>{level} CONFIDENCE</span>
        <div style={{ height: "10px", background: "#263449", borderRadius: "10px", overflow: "hidden", marginTop: "10px" }}>
          <div style={{ width: `${Math.min(confidence, 100)}%`, background: color, height: "100%" }} />
        </div>
        <ProbabilityBars probabilities={data.probabilities} />
      </div>
    );
  }

  function ModelCard({ title, data }) {
    if (!data) return null;
    return (
      <div style={styles.card}>
        <h3>{title}</h3>
        <h2 style={{ color: "#60a5fa" }}>{data.category || "Unknown"}</h2>
        <p>Confidence: {toPercent(data.confidence).toFixed(2)}%</p>
        <ProbabilityBars probabilities={data.probabilities} />
      </div>
    );
  }

  // DASHBOARD
  function Dashboard() {
    const total = history.length;
    const average = total
      ? history.reduce((sum, item) => sum + toPercent(item.confidence), 0) / total
      : 0;

    const counts = CATEGORIES.map((category) => ({
      category,
      count: history.filter((item) => item.category === category).length,
    }));

    const recent = [...history]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 5);

    const colors = {
      BUSINESS: "#60a5fa",
      POLITICS: "#f59e0b",
      SPORTS: "#34d399",
      TECH: "#a78bfa",
    };

    return (
      <>
        <div style={{
          ...styles.card,
          background: "linear-gradient(135deg,#172554,#151e30,#312e81)",
          padding: "35px",
        }}>
          <p style={{ color: "#93c5fd", fontSize: "13px" }}>INTELLIGENT NEWS ANALYSIS</p>
          <h1 style={{ fontSize: "32px" }}>Welcome to NewsLens AI 👋</h1>
          <p style={{ color: "#cbd5e1", lineHeight: "1.8", maxWidth: "700px" }}>
            Analyze news articles using Natural Language Processing.
            Classify news into Business, Politics, Sports or Technology
            using machine learning models.
          </p>
          <button style={styles.button} onClick={() => changePage("classification")}>
            🚀 Start Classification
          </button>
          <button style={{ ...styles.button, background: "#8b5cf6", marginLeft: "10px" }}
            onClick={() => changePage("comparison")}>
            ⚖ Compare Models
          </button>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
          gap: "18px",
        }}>
          <div style={styles.card}>
            <p style={styles.muted}>Total Classifications</p>
            <h1 style={{ color: "#60a5fa", fontSize: "32px" }}>{total}</h1>
            <p style={styles.muted}>Articles analyzed</p>
          </div>

          <div style={styles.card}>
            <p style={styles.muted}>Average Confidence</p>
            <h1 style={{ color: "#34d399", fontSize: "32px" }}>{average.toFixed(2)}%</h1>
            <p style={styles.muted}>Across saved predictions</p>
          </div>

          <div style={styles.card}>
            <p style={styles.muted}>Categories</p>
            <h1 style={{ color: "#a78bfa", fontSize: "32px" }}>4</h1>
            <p style={styles.muted}>Business · Politics · Sports · Tech</p>
          </div>

          <div style={styles.card}>
            <p style={styles.muted}>ML Models</p>
            <h1 style={{ color: "#fbbf24", fontSize: "32px" }}>2</h1>
            <p style={styles.muted}>Headline & Combined</p>
          </div>
        </div>

        <div style={styles.card}>
          <h2>Category Distribution</h2>
          <p style={styles.muted}>Distribution of classified articles.</p>

          {counts.map((item) => {
            const percentage = total ? (item.count / total) * 100 : 0;
            return (
              <div key={item.category} style={{ marginTop: "20px", marginBottom: "20px" }}>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "8px",
                }}>
                  <strong>{item.category}</strong>
                  <span style={styles.muted}>
                    {item.count} · {percentage.toFixed(1)}%
                  </span>
                </div>

                <div style={{ height: "10px", background: "#263449", borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{
                    width: `${percentage}%`,
                    height: "100%",
                    background: colors[item.category],
                  }} />
                </div>
              </div>
            );
          })}
        </div>

        <div style={styles.card}>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
          }}>
            <div>
              <h2>Recent Activity</h2>
              <p style={styles.muted}>Your latest classification results.</p>
            </div>
            <button style={{ ...styles.button, background: "#64748b", marginTop: 0 }}
              onClick={() => changePage("history")}>
              View History →
            </button>
          </div>

          {recent.length === 0 ? (
            <div style={{ textAlign: "center", padding: "30px" }}>
              <div style={{ fontSize: "40px" }}>📰</div>
              <h3>No activity yet</h3>
              <p style={styles.muted}>Classify an article to see activity here.</p>
            </div>
          ) : (
            recent.map((item, index) => (
              <div key={item.id ?? index} style={{
                padding: "16px",
                borderBottom: "1px solid #263449",
              }}>
                <strong>{item.headline}</strong>
                <p style={{ color: "#60a5fa" }}>{item.category}</p>
                <div style={styles.muted}>
                  Confidence: {toPercent(item.confidence).toFixed(2)}% ·{" "}
                  {item.mode === "combined" ? "Headline + Description" : "Headline Only"}
                </div>
                <p style={styles.muted}>{item.timestamp || ""}</p>
              </div>
            ))
          )}
        </div>

        <div style={styles.card}>
          <h2>About NewsLens AI</h2>
          <p style={{ color: "#9ca3af", lineHeight: "1.8" }}>
            NewsLens AI is an NLP-based news classification system that
            automatically categorizes news articles using text processing
            and machine learning.
          </p>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
            gap: "15px",
          }}>
            <div style={{ background: "#0f172a", padding: "18px", borderRadius: "12px" }}>
              <h3 style={{ color: "#60a5fa" }}>TF-IDF</h3>
              <p style={styles.muted}>Transforms text into numerical feature representations.</p>
            </div>
            <div style={{ background: "#0f172a", padding: "18px", borderRadius: "12px" }}>
              <h3 style={{ color: "#34d399" }}>Logistic Regression</h3>
              <p style={styles.muted}>Predicts article categories using extracted features.</p>
            </div>
            <div style={{ background: "#0f172a", padding: "18px", borderRadius: "12px" }}>
              <h3 style={{ color: "#a78bfa" }}>NLP Pipeline</h3>
              <p style={styles.muted}>Text preprocessing, feature extraction and classification.</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  // CLASSIFICATION
  function ClassificationPage() {
    return (
      <>
        <div style={styles.card}>
          <h2>News Article Classification</h2>
          <p style={styles.muted}>Enter an article to predict its category.</p>

          <label>Classification Mode</label>
          <select value={mode} onChange={(e) => {
            setMode(e.target.value);
            setResult(null);
            setError("");
          }} style={styles.input}>
            <option value="headline">Headline Only</option>
            <option value="combined">Headline + Description</option>
          </select>

          <label style={{ display: "block", marginTop: "20px" }}>Headline</label>
          <textarea rows={3} value={headline} onChange={(e) => setHeadline(e.target.value)}
            placeholder="Enter news headline..." style={styles.input} />

          {mode === "combined" && (
            <>
              <label style={{ display: "block", marginTop: "20px" }}>Description</label>
              <textarea rows={5} value={description} onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter article description..." style={styles.input} />
            </>
          )}

          {error && <p style={{ color: "#f87171" }}>{error}</p>}

          <button style={styles.button} onClick={handleClassify} disabled={loading}>
            {loading ? "Classifying..." : "Classify Article"}
          </button>
        </div>

        {result && <ResultCard data={result} />}
      </>
    );
  }

    // MODEL COMPARISON
  function ComparisonPage() {
    return (
      <>
        <div style={styles.card}>
          <h2>Model Comparison Lab</h2>
          <p style={styles.muted}>
            Compare the headline-only model and the combined model.
          </p>

          <label>Headline</label>
          <textarea rows={3} value={compareHeadline}
            onChange={(e) => setCompareHeadline(e.target.value)}
            placeholder="Enter headline..." style={styles.input} />

          <label style={{ display: "block", marginTop: "20px" }}>Description</label>
          <textarea rows={5} value={compareDescription}
            onChange={(e) => setCompareDescription(e.target.value)}
            placeholder="Enter article description..." style={styles.input} />

          {compareError && <p style={{ color: "#f87171" }}>{compareError}</p>}

          <button style={{ ...styles.button, background: "#8b5cf6" }}
            onClick={handleCompare} disabled={compareLoading}>
            {compareLoading ? "Comparing..." : "Compare Models"}
          </button>
        </div>

        {comparison && (
          <>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))",
              gap: "20px",
            }}>
              <ModelCard title="Headline-Only Model" data={comparison.headline_model} />
              <ModelCard title="Headline + Description Model" data={comparison.combined_model} />
            </div>

            <div style={styles.card}>
              <h2>Comparison Analysis</h2>
              {comparison.agreement ? (
                <p style={{ color: "#34d399" }}>✓ Both models agree on the category.</p>
              ) : (
                <p style={{ color: "#fbbf24" }}>⚠ Models predicted different categories.</p>
              )}
              <p style={styles.muted}>
                Model comparisons are not saved to classification history.
              </p>
            </div>
          </>
        )}
      </>
    );
  }

  // HISTORY
  function HistoryPage() {
    return (
      <>
        <div style={styles.card}>
          <h2>Classification History</h2>
          <p style={styles.muted}>Search and manage saved classifications.</p>

          <input value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            placeholder="🔍 Search by headline..."
            style={styles.input} />

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
            gap: "15px",
            marginTop: "18px",
          }}>
            <div>
              <label>Category</label>
              <select value={historyCategory}
                onChange={(e) => setHistoryCategory(e.target.value)}
                style={styles.input}>
                <option value="ALL">All Categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label>Classification Mode</label>
              <select value={historyMode}
                onChange={(e) => setHistoryMode(e.target.value)}
                style={styles.input}>
                <option value="ALL">All Modes</option>
                <option value="headline">Headline Only</option>
                <option value="combined">Headline + Description</option>
              </select>
            </div>
          </div>

          <button style={{ ...styles.button, background: "#64748b" }}
            onClick={() => {
              setHistorySearch("");
              setHistoryCategory("ALL");
              setHistoryMode("ALL");
            }}>
            Reset Filters
          </button>
        </div>

        <div style={styles.card}>
          <p style={styles.muted}>
            Showing {filteredHistory.length} of {history.length} records
          </p>

          {historyLoading ? (
            <p>Loading history...</p>
          ) : filteredHistory.length === 0 ? (
            <div style={{ textAlign: "center", padding: "35px" }}>
              <div style={{ fontSize: "40px" }}>📂</div>
              <h3>No records found</h3>
              <p style={styles.muted}>Try changing your filters.</p>
            </div>
          ) : (
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,340px),1fr))",
              gap: "18px",
            }}>
              {filteredHistory.map((item) => (
                <div key={item.id} style={{
                  background: "#0f172a",
                  border: "1px solid #334155",
                  borderRadius: "14px",
                  padding: "20px",
                  minWidth: 0,
                  boxSizing: "border-box",
                }}>
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "12px",
                  }}>
                    <span style={{
                      background: item.category === "SPORTS" ? "#064e3b" :
                        item.category === "BUSINESS" ? "#1e3a8a" :
                        item.category === "POLITICS" ? "#7c2d12" : "#581c87",
                      color: "#e5e7eb",
                      padding: "7px 11px",
                      borderRadius: "8px",
                      fontSize: "12px",
                      fontWeight: "700",
                    }}>
                      {item.category}
                    </span>

                    <button onClick={() => deleteHistoryItem(item.id)}
                      style={{
                        background: "#7f1d1d",
                        color: "#fecaca",
                        border: "none",
                        borderRadius: "8px",
                        padding: "8px 12px",
                        cursor: "pointer",
                        fontWeight: "700",
                      }}>
                      🗑 Delete
                    </button>
                  </div>

                  <h3 style={{ lineHeight: "1.6", marginTop: "18px", overflowWrap: "anywhere" }}>
                    {item.headline}
                  </h3>

                  {item.description && (
                    <p style={{ color: "#9ca3af", lineHeight: "1.7", overflowWrap: "anywhere" }}>
                      {item.description}
                    </p>
                  )}

                  <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit,minmax(110px,1fr))",
                    gap: "12px",
                    marginTop: "20px",
                  }}>
                    <div style={{ background: "#151e30", borderRadius: "10px", padding: "12px" }}>
                      <div style={styles.muted}>Confidence</div>
                      <strong>{toPercent(item.confidence).toFixed(2)}%</strong>
                    </div>

                    <div style={{ background: "#151e30", borderRadius: "10px", padding: "12px" }}>
                      <div style={styles.muted}>Mode</div>
                      <strong style={{ fontSize: "13px" }}>
                        {item.mode === "combined" ? "Headline + Description" : "Headline Only"}
                      </strong>
                    </div>
                  </div>

                  <div style={{ marginTop: "16px", fontSize: "12px", color: "#9ca3af" }}>
                    📅 {item.timestamp || ""}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
            justifyContent: "center",
            marginTop: "25px",
          }}>
            <button style={styles.button} onClick={fetchHistory}>
              🔄 Refresh History
            </button>

            <button style={{ ...styles.button, background: "#10b981" }}
              onClick={() => exportCSV(filteredHistory)}>
              📥 Export CSV
            </button>

            {history.length > 0 && (
              <button style={{ ...styles.button, background: "#dc2626" }}
                onClick={clearHistory}>
                🗑 Clear All History
              </button>
            )}
          </div>
        </div>
      </>
    );
  }

    // ANALYTICS
  function AnalyticsPage() {
    const total = history.length;
    const average = total
      ? history.reduce((sum, item) => sum + toPercent(item.confidence), 0) / total
      : 0;

    const counts = CATEGORIES.map((category) => ({
      category,
      count: history.filter((item) => item.category === category).length,
    }));

    return (
      <>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
          gap: "20px",
        }}>
          <div style={styles.card}>
            <p style={styles.muted}>Total Articles</p>
            <h1>{total}</h1>
          </div>

          <div style={styles.card}>
            <p style={styles.muted}>Average Confidence</p>
            <h1>{average.toFixed(2)}%</h1>
          </div>
        </div>

        <div style={styles.card}>
          <h2>Category Distribution</h2>

          {counts.map((item) => {
            const percentage = total ? (item.count / total) * 100 : 0;
            return (
              <div key={item.category} style={{ marginBottom: "20px" }}>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "8px",
                }}>
                  <span>{item.category}</span>
                  <span>{item.count} ({percentage.toFixed(1)}%)</span>
                </div>

                <div style={{ height: "10px", background: "#263449", borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{ width: `${percentage}%`, background: "#60a5fa", height: "100%" }} />
                </div>
              </div>
            );
          })}
        </div>

        <div style={styles.card}>
          <h2>Classification Insights</h2>
          <p style={{ color: "#9ca3af", lineHeight: "1.8" }}>
            Analytics are based on saved classification records.
            Model comparison experiments are excluded from these statistics.
          </p>
        </div>
      </>
    );
  }

  // ACTUAL MODEL PERFORMANCE
  function PerformancePage() {
    const modelA = performanceData?.headline_model;
    const modelB = performanceData?.combined_model;
    const categories = performanceData?.categories || CATEGORIES;

    const panel = {
      background: "#151e30",
      border: "1px solid #263449",
      borderRadius: "16px",
      padding: "24px",
      marginBottom: "20px",
      boxSizing: "border-box",
    };

    const MetricCard = ({ label, value, accent = "#60a5fa" }) => (
      <div style={{
        background: "#0f172a",
        border: "1px solid #263449",
        borderRadius: "14px",
        padding: "18px",
        minWidth: "150px",
        flex: "1",
        boxSizing: "border-box",
      }}>
        <p style={styles.muted}>{label}</p>
        <h2 style={{ color: accent, fontSize: "27px", margin: "10px 0 0" }}>
          {Number(value ?? 0).toFixed(2)}%
        </h2>
      </div>
    );

    const ComparisonChart = ({ title, metrics }) => (
      <div style={panel}>
        <h2 style={{ marginTop: 0 }}>{title}</h2>
        {metrics.map((metric) => (
          <div key={metric.label} style={{ marginBottom: "22px" }}>
            <strong style={{ display: "block", marginBottom: "10px" }}>{metric.label}</strong>
            {[
              { label: "Headline Only", value: metric.a, color: "#64748b" },
              { label: "Headline + Description", value: metric.b, color: "#14b8a6" },
            ].map((item) => (
              <div key={item.label} style={{ marginBottom: "9px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "5px" }}>
                  <span style={styles.muted}>{item.label}</span>
                  <strong>{Number(item.value ?? 0).toFixed(2)}%</strong>
                </div>
                <div style={{ height: "10px", background: "#263449", borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{
                    width: `${Math.max(0, Math.min(100, Number(item.value ?? 0)))}%`,
                    height: "100%", background: item.color, borderRadius: "10px",
                  }} />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    );

    const CategoryF1Chart = ({ a, b }) => (
      <div style={panel}>
        <h2 style={{ marginTop: 0 }}>Category-wise F1 Score Comparison</h2>
        {categories.map((category) => {
          const rowA = a?.per_category?.[category] || {};
          const rowB = b?.per_category?.[category] || {};
          const f1A = Number(rowA.f1_score ?? rowA.f1 ?? 0);
          const f1B = Number(rowB.f1_score ?? rowB.f1 ?? 0);
          return (
            <div key={category} style={{ marginBottom: "22px" }}>
              <strong style={{ display: "block", marginBottom: "10px" }}>{category}</strong>
              {[
                { label: "Headline Only", value: f1A, color: "#64748b" },
                { label: "Combined", value: f1B, color: "#14b8a6" },
              ].map((item) => (
                <div key={item.label} style={{ marginBottom: "9px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "5px" }}>
                    <span style={styles.muted}>{item.label}</span>
                    <strong>{item.value.toFixed(2)}%</strong>
                  </div>
                  <div style={{ height: "9px", background: "#263449", borderRadius: "10px", overflow: "hidden" }}>
                    <div style={{ width: `${Math.max(0, Math.min(100, item.value))}%`, height: "100%", background: item.color, borderRadius: "10px" }} />
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    );

    const ConfusionMatrix = ({ matrix, modelName }) => {
      if (!Array.isArray(matrix) || !matrix.length) return null;
      const maxValue = Math.max(...matrix.flat().map(Number), 1);
      return (
        <div style={{ marginTop: "25px" }}>
          <h3>{modelName} — Confusion Matrix</h3>
          <p style={styles.muted}>Rows = actual category · Columns = predicted category</p>
          <div style={{ overflowX: "auto" }}>
            <table style={{ borderCollapse: "separate", borderSpacing: "4px", minWidth: "440px", width: "100%", textAlign: "center" }}>
              <thead>
                <tr>
                  <th style={{ padding: "8px", fontSize: "11px" }}>Actual ↓ / Predicted →</th>
                  {categories.map((c) => <th key={c} style={{ padding: "8px", fontSize: "11px" }}>{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row, i) => (
                  <tr key={i}>
                    <th style={{ textAlign: "left", padding: "8px", fontSize: "11px" }}>{categories[i]}</th>
                    {row.map((value, j) => {
                      const intensity = Number(value) / maxValue;
                      const diagonal = i === j;
                      return (
                        <td key={j} title={`Actual: ${categories[i]} | Predicted: ${categories[j]} | Count: ${value}`} style={{
                          padding: "13px 8px",
                          borderRadius: "7px",
                          fontWeight: diagonal ? "800" : "500",
                          background: diagonal
                            ? `rgba(20,184,166,${0.22 + intensity * 0.65})`
                            : `rgba(148,163,184,${0.07 + intensity * 0.35})`,
                          border: diagonal ? "1px solid rgba(20,184,166,0.45)" : "1px solid #263449",
                        }}>{value}</td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "15px", marginTop: "10px", fontSize: "12px", color: "#9ca3af" }}>
            <span>🟩 Diagonal cells = correct predictions</span>
            <span>Other cells = misclassifications</span>
          </div>
        </div>
      );
    };

    const ModelMetrics = ({ title, model, accent }) => {
      if (!model) return null;
      return (
        <div style={panel}>
          <h2 style={{ marginTop: 0 }}>{title}</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "15px", marginBottom: "25px" }}>
            <MetricCard label="Accuracy" value={model.accuracy} accent={accent} />
            <MetricCard label="Macro Precision" value={model.precision_macro} accent={accent} />
            <MetricCard label="Macro Recall" value={model.recall_macro} accent={accent} />
            <MetricCard label="Macro F1 Score" value={model.f1_macro} accent={accent} />
          </div>

          <h3>Category-wise Metrics</h3>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "480px", textAlign: "left" }}>
              <thead>
                <tr>{["Category", "Precision", "Recall", "F1 Score", "Support"].map((h) => (
                  <th key={h} style={{ padding: "12px", borderBottom: "1px solid #334155" }}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {categories.map((category) => {
                  const row = model.per_category?.[category] || {};
                  const f1Value = row.f1_score ?? row.f1;
                  return (
                    <tr key={category}>
                      <td style={{ padding: "12px", borderBottom: "1px solid #263449" }}>{category}</td>
                      <td style={{ padding: "12px", borderBottom: "1px solid #263449" }}>{row.precision == null ? "—" : `${Number(row.precision).toFixed(2)}%`}</td>
                      <td style={{ padding: "12px", borderBottom: "1px solid #263449" }}>{row.recall == null ? "—" : `${Number(row.recall).toFixed(2)}%`}</td>
                      <td style={{ padding: "12px", borderBottom: "1px solid #263449" }}>{f1Value == null ? "—" : `${Number(f1Value).toFixed(2)}%`}</td>
                      <td style={{ padding: "12px", borderBottom: "1px solid #263449" }}>{row.support ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ConfusionMatrix matrix={model.confusion_matrix} modelName={title} />
        </div>
      );
    };

    if (performanceLoading && !performanceData) {
      return <div style={panel}><h2>Actual Test-Set Evaluation</h2><p>Loading evaluation results...</p></div>;
    }

    if (!performanceData || !modelA || !modelB) {
      return (
        <div style={panel}>
          <h2>Actual Test-Set Evaluation</h2>
          <p style={styles.muted}>{performanceError || "Performance results are not loaded yet."}</p>
          <button style={styles.button} onClick={fetchPerformance} disabled={performanceLoading}>
            {performanceLoading ? "Loading..." : "Load Evaluation"}
          </button>
        </div>
      );
    }

    const improvement = Number(modelB.accuracy) - Number(modelA.accuracy);
    const comparisonMetrics = [
      { label: "Accuracy", a: modelA.accuracy, b: modelB.accuracy },
      { label: "Macro Precision", a: modelA.precision_macro, b: modelB.precision_macro },
      { label: "Macro Recall", a: modelA.recall_macro, b: modelB.recall_macro },
      { label: "Macro F1 Score", a: modelA.f1_macro, b: modelB.f1_macro },
    ];

    return (
      <>
        <div style={panel}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "15px", flexWrap: "wrap" }}>
            <div>
              <h2 style={{ marginTop: 0 }}>Actual Test-Set Evaluation</h2>
              <p style={styles.muted}>Metrics calculated from the held-out test dataset, not prediction confidence or user history.</p>
            </div>
            <button style={styles.button} onClick={fetchPerformance} disabled={performanceLoading}>
              {performanceLoading ? "Evaluating..." : "↻ Refresh Evaluation"}
            </button>
          </div>
          <p style={styles.muted}>Dataset: {performanceData.dataset_size} records · Test set: {performanceData.test_size} records</p>
          {performanceError && <p style={{ color: "#f87171" }}>{performanceError}</p>}
        </div>

        <div style={{ ...panel, background: "linear-gradient(135deg,#172554,#151e30,#312e81)" }}>
          <h2>Model Improvement</h2>
          <p style={{ fontSize: "30px", color: improvement >= 0 ? "#34d399" : "#f87171", fontWeight: "800", margin: "10px 0" }}>
            {improvement >= 0 ? "+" : ""}{improvement.toFixed(2)} percentage points
          </p>
          <p style={styles.muted}>Accuracy change when article descriptions are included with headlines.</p>
        </div>

        <ComparisonChart title="Overall Metric Comparison" metrics={comparisonMetrics} />
        <CategoryF1Chart a={modelA} b={modelB} />
        <ModelMetrics title="Headline-Only Model" model={modelA} accent="#60a5fa" />
        <ModelMetrics title="Headline + Description Model" model={modelB} accent="#34d399" />
      </>
    );
  }

  // MAIN APPLICATION
  return (
    <div style={styles.app}>
      <aside style={styles.sidebar}>
        <div style={styles.logo}>NewsLens AI</div>
        <div style={styles.subtitle}>Intelligent News Classification</div>

        {[
          ["dashboard", "Dashboard"],
          ["classification", "Classification"],
          ["comparison", "Model Comparison"],
          ["history", "History"],
          ["analytics", "Analytics"],
          ["performance", "Model Performance"],
        ].map(([id, label]) => (
          <button key={id} onClick={() => changePage(id)}
            style={{
              ...styles.nav,
              background: page === id ? "#263449" : "transparent",
              color: page === id ? "#60a5fa" : "#d1d5db",
            }}>
            {label}
          </button>
        ))}
      </aside>

      <main style={styles.main}>
        <div style={{
          borderBottom: "1px solid #263449",
          paddingBottom: "20px",
          marginBottom: "30px",
        }}>
          <h1 style={{ margin: 0 }}>{pageTitles[page]}</h1>
        </div>

        {page === "dashboard" && <Dashboard />}
        {page === "classification" && <ClassificationPage />}
        {page === "comparison" && <ComparisonPage />}
        {page === "history" && <HistoryPage />}
        {page === "analytics" && <AnalyticsPage />}
        {page === "performance" && <PerformancePage />}
      </main>
    </div>
  );
}

export default App;