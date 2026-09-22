import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          padding: 'var(--space-6)',
          textAlign: 'center'
        }}>
          <AlertTriangle size={48} color="var(--apple-orange)" style={{ marginBottom: 'var(--space-4)' }} />
          <h2 style={{ color: 'var(--label-primary)', marginBottom: 'var(--space-2)' }}>Something went wrong.</h2>
          <p style={{ color: 'var(--label-secondary)', marginBottom: 'var(--space-4)' }}>
            The application encountered an unexpected error.
          </p>
          <button 
            className="btn-primary" 
            onClick={() => window.location.reload()}
          >
            Reload Application
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
