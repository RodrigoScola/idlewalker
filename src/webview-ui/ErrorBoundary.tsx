import React from 'react';

interface ErrorBoundaryState {
	error: Error | null;
}

export class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
	state: ErrorBoundaryState = { error: null };

	static getDerivedStateFromError(error: Error): ErrorBoundaryState {
		return { error };
	}

	componentDidCatch(error: Error, info: React.ErrorInfo): void {
		console.error('Idlewalker render error:', error, info.componentStack);
	}

	render(): React.ReactNode {
		if (this.state.error) {
			return (
				<pre style={{ color: '#f48771', whiteSpace: 'pre-wrap', padding: 8 }}>
					{this.state.error.stack ?? this.state.error.message}
				</pre>
			);
		}
		return this.props.children;
	}
}
