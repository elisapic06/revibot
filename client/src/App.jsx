import { NavLink, Route, Routes } from 'react-router-dom';
import ImportPage from './pages/ImportPage.jsx';
import FlashcardsPage from './pages/FlashcardsPage.jsx';
import QuizPage from './pages/QuizPage.jsx';
import RedactionPage from './pages/RedactionPage.jsx';
import ProgressionPage from './pages/ProgressionPage.jsx';

export default function App() {
  return (
    <div className="app">
      <header className="entete">
        <h1>RéviBot</h1>
        <nav>
          <NavLink to="/" end>Importer</NavLink>
          <NavLink to="/flashcards">Flashcards</NavLink>
          <NavLink to="/quiz">Quiz</NavLink>
          <NavLink to="/redaction">Rédaction IA</NavLink>
          <NavLink to="/progression">Progression</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<ImportPage />} />
          <Route path="/flashcards" element={<FlashcardsPage />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/redaction" element={<RedactionPage />} />
          <Route path="/progression" element={<ProgressionPage />} />
        </Routes>
      </main>
    </div>
  );
}
