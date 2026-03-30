import * as vscode from 'vscode';

// ============================================================================
// SecretManager — Wrapper around VS Code SecretStorage for API keys
// ============================================================================

const KEY_PREFIX = 'agentCommandCenter.';

export class SecretManager {
  private _secrets: vscode.SecretStorage;

  constructor(secrets: vscode.SecretStorage) {
    this._secrets = secrets;
  }

  /** Store a secret (e.g., an API key) */
  public async storeKey(name: string, value: string): Promise<void> {
    await this._secrets.store(KEY_PREFIX + name, value);
    console.log(`[SecretManager] Stored key: ${name}`);
  }

  /** Retrieve a secret by name */
  public async getKey(name: string): Promise<string | undefined> {
    return this._secrets.get(KEY_PREFIX + name);
  }

  /** Delete a secret by name */
  public async deleteKey(name: string): Promise<void> {
    await this._secrets.delete(KEY_PREFIX + name);
    console.log(`[SecretManager] Deleted key: ${name}`);
  }

  /** Check if a secret exists */
  public async hasKey(name: string): Promise<boolean> {
    const value = await this._secrets.get(KEY_PREFIX + name);
    return value !== undefined;
  }
}
