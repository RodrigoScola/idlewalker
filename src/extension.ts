import * as vscode from 'vscode';
import { GameViewProvider } from './gameViewProvider';

export function activate(context: vscode.ExtensionContext) {
	const provider = new GameViewProvider(context.extensionUri);
	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(GameViewProvider.viewType, provider)
	);
}

// This method is called when your extension is deactivated
export function deactivate() {}
