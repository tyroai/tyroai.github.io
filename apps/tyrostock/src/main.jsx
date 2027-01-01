import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/inter';
import './styles/tokens.css';
import './styles/shell.css';
import './styles/controls.css';
import './styles/screens.css';
import './styles/map.css';
import './styles/status.css';
import './styles/login.css';
import './styles/family.css';
import App from './App.jsx';
import { Copyright, Lockup } from './screens/Login';

class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="lg"><header className="lg-head"><Lockup /></header>
        <main className="lg-main"><div className="lg-card" role="alert"><h1>Ekran açılamadı</h1><p>Beklenmeyen bir hata oluştu. Sayfayı yenileyince düzelmezse aşağıdaki metni ekibimize iletin.</p><code>{this.state.error?.message || String(this.state.error)}</code><button type="button" className="tc-btn" data-variant="primary" onClick={() => window.location.reload()}>Sayfayı yenile</button></div></main>
        <Copyright /></div>
    );
  }
}
ReactDOM.createRoot(document.getElementById('root')).render(<ErrorBoundary><App /></ErrorBoundary>);
