import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ErrorBoundary } from './ErrorBoundary';

declare function acquireVsCodeApi(): { postMessage: (message: unknown) => void };

const vscode = (() => {
	try {
		return acquireVsCodeApi();
	} catch {
		return undefined;
	}
})();

function reportError(...args: unknown[]): void {
	console.error(...args);
	vscode?.postMessage({ type: 'error', args: args.map((a) => (a instanceof Error ? `${a.message}\n${a.stack}` : String(a))) });
}

function renderFatalError(message: string): void {
	const container = document.getElementById('root');
	if (container) {
		container.innerHTML = `<pre style="color:#f48771;white-space:pre-wrap;padding:8px;">${message.replace(/</g, '&lt;')}</pre>`;
	}
}

vscode?.postMessage({ type: 'log', args: ['webview script started'] });

window.addEventListener('error', (event) => {
	reportError('Uncaught error in webview:', event.error ?? event.message);
	renderFatalError(`Uncaught error: ${event.message}\n${event.error?.stack ?? ''}`);
});

window.addEventListener('unhandledrejection', (event) => {
	reportError('Unhandled promise rejection in webview:', event.reason);
	renderFatalError(`Unhandled rejection: ${String(event.reason)}`);
});

const container = document.getElementById('root');
if (container) {
	try {
		createRoot(container).render(
			<ErrorBoundary>
				<App />
			</ErrorBoundary>
		);
	} catch (err) {
		reportError('Failed to render App:', err);
		renderFatalError(`Failed to render App: ${err instanceof Error ? err.stack ?? err.message : String(err)}`);
	}
} else {
	reportError('Root container element not found');
}
