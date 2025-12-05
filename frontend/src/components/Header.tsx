import './Header.css';

interface HeaderProps {
  spookyMode: boolean;
  onToggleTheme: () => void;
}

function Header({ spookyMode, onToggleTheme }: HeaderProps) {
  return (
    <header className="header">
      {spookyMode && (
        <div className="ai-badge">
          <span className="ai-icon">🤖</span>
          <span className="ai-text">AI-Powered</span>
        </div>
      )}
      <div className="header-content">
        <div className="header-icon">{spookyMode ? '⚰️' : '⚡'}</div>
        <h1 className="header-title">
          {spookyMode ? 'NecroPipeline' : 'PipelineGuard AI'}
        </h1>
        <div className="header-icon">{spookyMode ? '⚰️' : '⚡'}</div>
      </div>
      <p className="header-subtitle">
        {spookyMode 
          ? '🔮 AI-Powered Pipeline Resurrection from the Dead 🔮'
          : 'Autonomous AI that fixes your CI/CD pipelines instantly'
        }
      </p>
      <button 
        className="theme-toggle" 
        onClick={onToggleTheme}
        title={spookyMode ? 'Switch to Normal Mode' : 'Switch to Spooky Mode'}
      >
        {spookyMode ? '🌙 Normal Mode' : '🎃 Spooky Mode'}
      </button>
    </header>
  );
}

export default Header;
