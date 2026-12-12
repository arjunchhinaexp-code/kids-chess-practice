import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PieceSprite } from './board/PieceSprite';
import { useActiveProfile, useSettings } from './data/store';
import { ProfilePicker } from './profiles/ProfilePicker';
import { Home } from './modes/Home/Home';
import { OpeningsList } from './modes/Openings/OpeningsList';
import { Explorer } from './modes/Openings/Explorer';
import { LineTrainer } from './modes/Openings/LineTrainer';
import { TreeMap } from './modes/Openings/TreeMap';
import { CheckPicker, PracticePicker } from './modes/Openings/PracticePicker';
import { LessonsList } from './modes/Lessons/LessonsList';
import { LessonPlayer } from './modes/Lessons/LessonPlayer';
import { PuzzlesPage } from './modes/Puzzles/PuzzlesPage';
import { SettingsPage } from './profiles/SettingsPage';
import { TodayPage } from './modes/Today/TodayPage';
import { MateLadder } from './modes/Puzzles/MateLadder';
import { ProgressIndex, ProgressPage } from './modes/Progress/ProgressPage';
import { setSpeechEnabled } from './ui/speak';
import { setSoundEnabled } from './ui/sound';
import type { ReactNode } from 'react';

function RequireProfile({ children }: { children: ReactNode }) {
  const p = useActiveProfile();
  return p ? <>{children}</> : <Navigate to="/" replace />;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function ThemeSync() {
  const p = useActiveProfile();
  const s = useSettings();
  useEffect(() => {
    document.documentElement.dataset.theme = p?.track ?? 'adult';
    setSpeechEnabled(s.speak);
    setSoundEnabled(s.sounds);
  }, [p?.track, s.speak, s.sounds]);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <PieceSprite />
      <ThemeSync />
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<ProfilePicker />} />
        <Route path="/home" element={<RequireProfile><Home /></RequireProfile>} />
        <Route path="/today" element={<RequireProfile><TodayPage /></RequireProfile>} />
        <Route path="/settings" element={<RequireProfile><SettingsPage /></RequireProfile>} />
        <Route path="/openings" element={<RequireProfile><OpeningsList /></RequireProfile>} />
        <Route path="/openings/:openingId" element={<RequireProfile><Explorer /></RequireProfile>} />
        <Route path="/openings/:openingId/map" element={<RequireProfile><TreeMap /></RequireProfile>} />
        <Route path="/openings/:openingId/check" element={<RequireProfile><CheckPicker /></RequireProfile>} />
        <Route path="/openings/:openingId/practice" element={<RequireProfile><PracticePicker /></RequireProfile>} />
        <Route path="/openings/:openingId/line/:lineId/:mode" element={<RequireProfile><LineTrainer /></RequireProfile>} />
        <Route path="/lessons" element={<RequireProfile><LessonsList /></RequireProfile>} />
        <Route path="/lessons/:lessonId" element={<RequireProfile><LessonPlayer /></RequireProfile>} />
        <Route path="/progress" element={<RequireProfile><ProgressIndex /></RequireProfile>} />
        <Route path="/progress/:profileId" element={<RequireProfile><ProgressPage /></RequireProfile>} />
        <Route path="/mate" element={<RequireProfile><MateLadder /></RequireProfile>} />
        <Route path="/puzzles" element={<RequireProfile><PuzzlesPage /></RequireProfile>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
