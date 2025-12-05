import { useEffect, useState } from 'react';
import Header from './components/Header';
import FailureList from './components/FailureList';
import Statistics from './components/Statistics';
import Leaderboard from './components/Leaderboard';
import Insights from './components/Insights';
import ActivityTimeline from './components/ActivityTimeline';
import type { FailureWithStatus, Statistics as StatsType, LeaderboardEntry, StatusUpdate } from './types';
import './App.css';

// Use relative URLs so Vite proxy handles them
const API_BASE = '/api';
const WS_URL = `ws://${window.location.host}/ws`;

function App() {
  const [failures, setFailures] = useState<FailureWithStatus[]>([]);
  const [statistics, setStatistics] = useState<StatsType | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [spookyMode, setSpookyMode] = useState(() => {
    // Load theme preference from localStorage
    const saved = localStorage.getItem('spookyMode');
    return saved !== null ? saved === 'true' : true; // Default to spooky mode
  });

  useEffect(() => {
    // Apply theme class to body
    document.body.className = spookyMode ? 'spooky-mode' : 'normal-mode';
    // Save preference
    localStorage.setItem('spookyMode', String(spookyMode));
  }, [spookyMode]);

  useEffect(() => {
    // Fetch initial data
    fetchFailures();
    fetchStatistics();
    fetchLeaderboard();

    // Connect to WebSocket for real-time updates
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      console.log('🎃 Connected to NecroPipeline');
    };

    ws.onmessage = (event) => {
      const update: StatusUpdate = JSON.parse(event.data);
      handleStatusUpdate(update);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    ws.onclose = () => {
      console.log('Disconnected from NecroPipeline');
    };

    return () => {
      ws.close();
    };
  }, []);

  const fetchFailures = async () => {
    try {
      console.log('🔍 Fetching failures from:', `${API_BASE}/failures?limit=50`);
      const response = await fetch(`${API_BASE}/failures?limit=50`);
      console.log('📡 Response status:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('✅ Received data:', data);
      console.log('📊 Failures count:', data.failures?.length);
      
      setFailures(data.failures || []);
      setLoading(false);
    } catch (error) {
      console.error('❌ Failed to fetch failures:', error);
      setFailures([]); // Set empty array to stop loading
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      console.log('📈 Fetching statistics...');
      const response = await fetch(`${API_BASE}/statistics`);
      const data = await response.json();
      console.log('✅ Statistics:', data);
      setStatistics(data);
    } catch (error) {
      console.error('❌ Failed to fetch statistics:', error);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      console.log('🏆 Fetching leaderboard...');
      const response = await fetch(`${API_BASE}/leaderboard`);
      const data = await response.json();
      console.log('✅ Leaderboard:', data);
      setLeaderboard(data);
    } catch (error) {
      console.error('❌ Failed to fetch leaderboard:', error);
    }
  };

  const handleStatusUpdate = (_update: StatusUpdate) => {
    // Refresh data on updates
    fetchFailures();
    fetchStatistics();
    fetchLeaderboard();
  };

  const toggleTheme = () => {
    setSpookyMode(!spookyMode);
  };

  return (
    <div className="app">
      <Header spookyMode={spookyMode} onToggleTheme={toggleTheme} />
      
      <main className="main-content">
        <div className="dashboard-grid">
          <section className="failures-section">
            <h2 className="section-title">
              {spookyMode ? (
                <>
                  <span className="skull-icon">💀</span>
                  Failed Pipelines
                  <span className="skull-icon">💀</span>
                </>
              ) : (
                <>
                  <span className="icon">⚠️</span>
                  Pipeline Failures
                  <span className="icon">⚠️</span>
                </>
              )}
            </h2>
            {loading ? (
              <div className="loading">
                <div className="spell-casting">
                  {spookyMode ? '🔮 Summoning the spirits...' : '⏳ Loading failures...'}
                </div>
              </div>
            ) : (
              <FailureList failures={failures} spookyMode={spookyMode} />
            )}
          </section>

          <aside className="sidebar">
            <Statistics statistics={statistics} spookyMode={spookyMode} />
            <Insights statistics={statistics} spookyMode={spookyMode} />
            <Leaderboard entries={leaderboard} spookyMode={spookyMode} />
          </aside>
        </div>

        {/* Full-width Activity Timeline */}
        <ActivityTimeline failures={failures} spookyMode={spookyMode} />
      </main>
    </div>
  );
}

export default App;
