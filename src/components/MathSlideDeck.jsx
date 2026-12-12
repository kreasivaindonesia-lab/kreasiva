import { useEffect, useRef, useState } from 'react';
import { MATH_SD_EXAM_30 } from '../data/mathSdExam30Data';
import { MATH_SD_SESSIONS } from '../data/mathSdSlidesData';
import './MathSlideDeck.css';

export default function MathSlideDeck({ onClose }) {
  const [activeSessionIndex, setActiveSessionIndex] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showSolution, setShowSolution] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [navDirection, setNavDirection] = useState('next');
  const [examPhase, setExamPhase] = useState('grid');
  const [examSeconds, setExamSeconds] = useState(600);
  const [examRunning, setExamRunning] = useState(false);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [showReviewAns, setShowReviewAns] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const stageRef = useRef(null);

  const session = MATH_SD_SESSIONS[activeSessionIndex];
  const slide = session.slides[slideIndex];
  const totalSlides = session.slides.length;

  useEffect(() => {
    setSelectedOption(null);
    setShowSolution(false);
    if (slide.type === 'quiz') {
      setTimeLeft(slide.timeLimit || 15);
      setTimerRunning(true);
    } else {
      setTimeLeft(null);
      setTimerRunning(false);
    }
    if (slide.type === 'exam30') {
      setExamPhase('grid');
      setExamSeconds(600);
      setExamRunning(false);
      setReviewIdx(0);
      setShowReviewAns(false);
    }
  }, [activeSessionIndex, slideIndex, slide.type, slide.timeLimit]);

  useEffect(() => {
    if (!examRunning || examSeconds <= 0) {
      if (examRunning && examSeconds === 0) {
        setExamRunning(false);
        setExamPhase('swap');
      }
      return;
    }
    const t = window.setInterval(() => {
      setExamSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [examRunning, examSeconds]);

  useEffect(() => {
    if (!timerRunning || timeLeft === null || timeLeft <= 0) {
      if (timeLeft === 0) setTimerRunning(false);
      return;
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timerRunning, timeLeft]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        setNavDirection('next');
        setSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setNavDirection('prev');
        setSlideIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [totalSlides, onClose]);

  const handleSelectSession = (idx) => {
    setActiveSessionIndex(idx);
    setSlideIndex(0);
  };

  const handleAnswer = (optIdx) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    setTimerRunning(false);
    setShowSolution(true);
    if (optIdx === slide.correctIndex) {
      setScore((prev) => prev + 100 + (timeLeft || 0) * 5);
      setStreak((prev) => prev + 1);
    } else {
      setStreak(0);
    }
  };

  const lockLandscape = () => {
    try {
      if (screen.orientation?.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (_) {
      // Browser tidak mendukung orientasi — fallback CSS portrait akan tampil.
    }
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await stageRef.current?.requestFullscreen?.();
        if (window.matchMedia('(max-width: 900px)').matches) lockLandscape();
      } else {
        await document.exitFullscreen?.();
      }
    } catch (_) {
      // Beberapa browser memerlukan gesture/menolak API fullscreen.
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = document.fullscreenElement === stageRef.current;
      setIsFullscreen(active);
      if (!active && screen.orientation?.unlock) {
        screen.orientation.unlock();
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (isFullscreen) {
      const lockOrientation = async () => {
        try {
          await screen.orientation.lock('landscape');
        } catch (err) {
          console.warn('Failed to lock orientation:', err);
        }
      };
      lockOrientation();

      return () => {
        screen.orientation.unlock();
      };
    }
  }, [isFullscreen]);

  return (
    <section
      className="ppt-deck-shell"
      style={{ '--ppt-accent': session.accent, '--ppt-soft': session.softBg }}
    >
      <div className="ppt-topbar">
        <div className="ppt-brand">
          <i className="ri-slideshow-3-fill" />
          <div>
            <strong>PPT Interaktif Matematika SD (Negeri & Swasta)</strong>
            <span>Fokus Cara Cepat Berhitung • 4 Sesi × 12 Slide</span>
          </div>
        </div>
        <div className="ppt-topbar-actions">
          <span className="ppt-score-pill">
            <i className="ri-trophy-fill" /> Skor: {score} {streak > 1 ? `• 🔥 ${streak}x` : ''}
          </span>
          <button type="button" className="ppt-fullscreen-btn" onClick={handleToggleFullscreen}>
            <i className="ri-fullscreen-line" /> Layar Penuh
          </button>
          {onClose && (
            <button type="button" className="ppt-close-btn" onClick={onClose}>
              <i className="ri-arrow-left-line" /> Kembali ke Beranda
            </button>
          )}
        </div>
      </div>

      <div className="ppt-session-tabs" role="tablist" aria-label="Pilih Sesi PPT">
        {MATH_SD_SESSIONS.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={idx === activeSessionIndex}
            className={`ppt-session-tab ${idx === activeSessionIndex ? 'is-active' : ''}`}
            onClick={() => handleSelectSession(idx)}
          >
            <span className="ppt-tab-badge">{item.badge}</span>
            <strong>{item.title}</strong>
          </button>
        ))}
      </div>

      <div className={`ppt-fullscreen-wrap ${isFullscreen ? 'is-fullscreen' : ''}`} ref={stageRef}>
        <div className="ppt-rotate-notice" role="status">
          <i className="ri-smartphone-line" />
          <strong>Putar HP ke posisi landscape</strong>
          <span>Mode horizontal membuat PPT lebih besar dan mudah dibaca.</span>
          <button type="button" onClick={lockLandscape}>Putar Otomatis</button>
        </div>
        <div className="ppt-stage">
          <div className="ppt-doodles" aria-hidden="true">
            <span className="ppt-cloud ppt-cloud--1">☁️</span>
            <span className="ppt-cloud ppt-cloud--2">☁️</span>
            <span className="ppt-doodle ppt-doodle--1">★</span>
            <span className="ppt-doodle ppt-doodle--2">+</span>
            <span className="ppt-doodle ppt-doodle--3">×</span>
            <span className="ppt-doodle ppt-doodle--4">÷</span>
            <span className="ppt-doodle ppt-doodle--5">✦</span>
          </div>
          <div className="ppt-progress-bar">
            <div
              className="ppt-progress-fill"
              style={{ width: `${((slideIndex + 1) / totalSlides) * 100}%` }}
            />
          </div>
          <div
            key={`${session.id}-${slide.id}`}
            className={`ppt-slide ppt-slide--${slide.type} ppt-anim-${(activeSessionIndex + slideIndex) % 5} ${slide.tag?.includes('SELESAI') || slide.tag?.includes('GRADUATION') ? 'ppt-slide--celebrate' : ''
              }`}
          >
            {(slide.tag?.includes('SELESAI') || slide.tag?.includes('GRADUATION')) && (
              <div className="ppt-confetti" aria-hidden="true">
                {['🎉', '🎊', '⭐', '🏆', '✨', '🎈', '🎉', '🎊', '⭐', '✨', '🎈', '🏆'].map((emoji, i) => (
                  <span key={`${emoji}-${i}`} className={`ppt-confetti-piece ppt-confetti-${i % 6}`}>
                    {emoji}
                  </span>
                ))}
              </div>
            )}
            <div className="ppt-slide-header">
              <span className="ppt-tag">{slide.tag}</span>
              <span className="ppt-counter">
                Slide {slideIndex + 1} / {totalSlides}
              </span>
            </div>

            {slide.type === 'cover' && (
              <div className="ppt-cover-body">
                <h2>{slide.title}</h2>
                <p className="ppt-subtitle">{slide.subtitle}</p>
                <div className="ppt-highlights">
                  {slide.highlights.map((h) => (
                    <span key={h} className="ppt-pill">
                      <i className="ri-flashlight-fill" /> {h}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {slide.type === 'concept' && (
              <div className="ppt-content-body">
                <h2>{slide.title}</h2>
                <ul className="ppt-points">
                  {slide.points.map((pt) => (
                    <li key={pt}>
                      <i className="ri-checkbox-circle-fill" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                {slide.tip && (
                  <div className="ppt-tip-box">
                    <i className="ri-lightbulb-flash-fill" />
                    <span>{slide.tip}</span>
                  </div>
                )}
              </div>
            )}

            {slide.type === 'trick' && (
              <div className="ppt-content-body">
                <h2>{slide.title}</h2>
                <div className="ppt-formula-box">{slide.formula}</div>
                <div className="ppt-example-card">
                  <strong>{slide.exampleTitle}</strong>
                  <ol>
                    {slide.steps.map((st) => (
                      <li key={st}>{st}</li>
                    ))}
                  </ol>
                </div>
                {slide.tip && (
                  <div className="ppt-tip-box">
                    <i className="ri-lightbulb-flash-fill" />
                    <span>{slide.tip}</span>
                  </div>
                )}
              </div>
            )}

            {slide.type === 'quiz' && (
              <div className="ppt-quiz-body">
                <div className="ppt-quiz-meta">
                  <span className={`ppt-timer ${timeLeft !== null && timeLeft <= 5 ? 'is-urgent' : ''}`}>
                    <i className="ri-timer-flash-fill" />{' '}
                    {timeLeft > 0 ? `${timeLeft} detik` : 'Waktu Habis!'}
                  </span>
                  {selectedOption !== null && (
                    <span
                      className={`ppt-result-badge ${selectedOption === slide.correctIndex ? 'is-correct' : 'is-wrong'
                        }`}
                    >
                      {selectedOption === slide.correctIndex
                        ? 'Benar! Cepat & Tepat!'
                        : 'Kurang Tepat, Cek Cara Cepatnya!'}
                    </span>
                  )}
                </div>

                <h2 className="ppt-question">{slide.question}</h2>

                <div className="ppt-options-grid">
                  {slide.options.map((opt, idx) => {
                    const isSelected = selectedOption === idx;
                    const isCorrect = idx === slide.correctIndex;
                    let stateClass = '';
                    if (selectedOption !== null) {
                      if (isCorrect) stateClass = 'is-correct';
                      else if (isSelected) stateClass = 'is-wrong';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={`ppt-option-btn ${stateClass}`}
                        onClick={() => handleAnswer(idx)}
                        disabled={selectedOption !== null}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {!showSolution && (
                  <button
                    type="button"
                    className="ppt-reveal-btn"
                    onClick={() => {
                      setShowSolution(true);
                      setTimerRunning(false);
                    }}
                  >
                    <i className="ri-eye-line" /> Lihat Cara Cepat
                  </button>
                )}

                {showSolution && (
                  <div className="ppt-solution-box">
                    <strong>
                      <i className="ri-flashlight-fill" /> Cara Cepat Menyelesaikan:
                    </strong>
                    <ul>
                      {slide.fastSolution.map((sol) => (
                        <li key={sol}>{sol}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {slide.type === 'exam30' && (() => {
              const examList = MATH_SD_EXAM_30[session.id] || [];
              const mins = String(Math.floor(examSeconds / 60)).padStart(2, '0');
              const secs = String(examSeconds % 60).padStart(2, '0');
              const currentReview = examList[reviewIdx];

              if (examPhase === 'grid') {
                const currentExamQ = examList[reviewIdx];
                return (
                  <div className="ppt-exam-wrap">
                    <div className="ppt-exam-toolbar">
                      <div className="ppt-exam-timer">
                        <i className="ri-timer-line" /> {mins}:{secs}
                      </div>
                      <div className="ppt-exam-btns">
                        <button
                          type="button"
                          className="ppt-nav-btn ppt-nav-btn--primary"
                          onClick={() => setExamRunning((r) => !r)}
                        >
                          {examRunning ? 'Jeda 10 Menit' : 'Mulai 10 Menit'}
                        </button>
                        <button
                          type="button"
                          className="ppt-nav-btn"
                          onClick={() => {
                            setExamRunning(false);
                            setExamPhase('swap');
                          }}
                        >
                          Waktu Habis → Tukar Lembar
                        </button>
                      </div>
                    </div>

                    <div className="ppt-review-screen" key={`examq-${reviewIdx}`}>
                      <div className="ppt-review-top">
                        <span className="ppt-review-no">
                          SOAL {currentExamQ?.no} / {examList.length}
                        </span>
                      </div>
                      <h2 className="ppt-review-question">
                        {currentExamQ?.no}. {currentExamQ?.q}
                      </h2>
                      <div className="ppt-review-options">
                        {currentExamQ?.options.map((opt) => (
                          <div key={opt} className="ppt-review-opt">
                            {opt}
                          </div>
                        ))}
                      </div>
                      <div className="ppt-review-nav">
                        <button
                          type="button"
                          className="ppt-nav-btn"
                          disabled={reviewIdx === 0}
                          onClick={() => setReviewIdx((i) => Math.max(0, i - 1))}
                        >
                          ← Soal Sebelumnya
                        </button>
                        <button
                          type="button"
                          className="ppt-nav-btn ppt-nav-btn--primary"
                          disabled={reviewIdx === examList.length - 1}
                          onClick={() => setReviewIdx((i) => Math.min(examList.length - 1, i + 1))}
                        >
                          Soal Berikutnya (No. {reviewIdx + 2}) →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              if (examPhase === 'swap') {
                return (
                  <div className="ppt-swap-screen">
                    <div className="ppt-swap-icon">🔁</div>
                    <h2>WAKTU HABIS!</h2>
                    <p>
                      Ayo tukar lembar jawab &amp; coret-coretanmu ke <strong>teman sebelah</strong>{' '}
                      (geser ke samping)!
                    </p>
                    <button
                      type="button"
                      className="ppt-nav-btn ppt-nav-btn--primary ppt-swap-start-btn"
                      onClick={() => {
                        setExamPhase('review');
                        setReviewIdx(0);
                        setShowReviewAns(false);
                        setShowReviewAns(true);
                      }}
                    >
                      Mulai Koreksi Jawaban (No. 1 → 30) <i className="ri-arrow-right-line" />
                    </button>
                  </div>
                );
              }

              return (
                <div className="ppt-review-screen" key={`rev-${reviewIdx}`}>
                  <div className="ppt-review-top">
                    <span className="ppt-review-no">KOREKSI SOAL NOMOR {currentReview?.no}</span>
                    <button
                      type="button"
                      className="ppt-nav-btn"
                      onClick={() => setExamPhase('grid')}
                    >
                      Lihat Semua 30 Soal
                    </button>
                  </div>
                  <h2 className="ppt-review-question">
                    {currentReview?.no}. {currentReview?.q}
                  </h2>
                  <div className="ppt-review-options">
                    {currentReview?.options.map((opt) => {
                      const isAns = showReviewAns && opt === currentReview.ans;
                      return (
                        <div key={opt} className={`ppt-review-opt ${isAns ? 'is-ans' : ''}`}>
                          {opt}
                        </div>
                      );
                    })}
                  </div>
                  {!showReviewAns ? (
                    <button
                      type="button"
                      className="ppt-nav-btn ppt-nav-btn--primary ppt-reveal-big-btn"
                      onClick={() => setShowReviewAns(true)}
                    >
                      <i className="ri-eye-fill" /> Tampilkan Jawaban Benar!
                    </button>
                  ) : (
                    <div className="ppt-review-answer-box">
                      <div className="ppt-review-answer-big">
                        JAWABAN BENAR: {currentReview?.ans}
                      </div>
                      <div className="ppt-review-fast">
                        ⚡ Cara Cepat: {currentReview?.fast}
                      </div>
                    </div>
                  )}
                  <div className="ppt-review-nav">
                    <button
                      type="button"
                      className="ppt-nav-btn"
                      disabled={reviewIdx === 0}
                      onClick={() => {
                        setReviewIdx((i) => Math.max(0, i - 1));
                        setShowReviewAns(false);
                        setShowReviewAns(true);
                      }}
                    >
                      ← Soal Sebelumnya
                    </button>
                    <button
                      type="button"
                      className="ppt-nav-btn ppt-nav-btn--primary"
                      disabled={reviewIdx === examList.length - 1}
                      onClick={() => {
                        setReviewIdx((i) => Math.min(examList.length - 1, i + 1));
                        setShowReviewAns(false);
                        setShowReviewAns(true);
                      }}
                    >
                      Geser Soal Berikutnya (No. {reviewIdx + 2}) →
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        <div className="ppt-controls">
          <button
            type="button"
            className="ppt-nav-btn"
            onClick={() => setSlideIndex((prev) => Math.max(0, prev - 1))}
            disabled={slideIndex === 0}
          >
            <i className="ri-arrow-left-s-line" /> Sebelumnya
          </button>

          <div className="ppt-dots">
            {session.slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                className={`ppt-dot ${idx === slideIndex ? 'is-active' : ''}`}
                onClick={() => setSlideIndex(idx)}
              />
            ))}
          </div>

          <button
            type="button"
            className="ppt-nav-btn ppt-nav-btn--primary"
            onClick={() => setSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1))}
            disabled={slideIndex === totalSlides - 1}
          >
            Berikutnya <i className="ri-arrow-right-s-line" />
          </button>
        </div>
      </div>
    </section>
  );
}

