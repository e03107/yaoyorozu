import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SessionProvider } from './context/SessionContext';
import TitleScreen from './screens/TitleScreen';
import GenerateScreen from './screens/GenerateScreen';
import SummonScreen from './screens/SummonScreen';
import CharacterScreen from './screens/CharacterScreen';
import RoundScreen from './screens/RoundScreen';
import ResultScreen from './screens/ResultScreen';
import './App.css';

export default function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<TitleScreen />} />
          <Route path="/generate" element={<GenerateScreen />} />
          <Route path="/summon" element={<SummonScreen />} />
          <Route path="/character" element={<CharacterScreen />} />
          <Route path="/round/1" element={<RoundScreen key="round1" roundNumber={1} />} />
          <Route path="/round/2" element={<RoundScreen key="round2" roundNumber={2} />} />
          <Route path="/round/3" element={<RoundScreen key="round3" roundNumber={3} />} />
          <Route path="/result" element={<ResultScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  );
}
