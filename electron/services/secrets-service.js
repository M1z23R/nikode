const fs = require('fs/promises');
const path = require('path');
const os = require('os');
const { writeFileAtomic, readJsonSafe } = require('../utils/atomic-json');

class SecretsService {
  constructor() {
    this.configDir = path.join(os.homedir(), '.config', 'nikode');
  }

  async init() {
    await fs.mkdir(this.configDir, { recursive: true });
  }

  get secretsPath() {
    return path.join(this.configDir, 'secrets.json');
  }

  get recentPath() {
    return path.join(this.configDir, 'recent.json');
  }

  async readSecretsFile() {
    const secrets = await readJsonSafe(this.secretsPath, { collections: {} });
    if (!secrets.collections) {
      secrets.collections = {};
    }
    return secrets;
  }

  async writeSecretsFile(secrets) {
    const data = JSON.stringify(secrets, null, 2);
    await writeFileAtomic(this.secretsPath, data, { mode: 0o600 });
  }

  async getSecrets(collectionPath) {
    const secrets = await this.readSecretsFile();
    return secrets.collections[collectionPath] || {};
  }

  async saveSecrets(collectionPath, collectionSecrets) {
    const secrets = await this.readSecretsFile();
    secrets.collections[collectionPath] = collectionSecrets;
    await this.writeSecretsFile(secrets);
  }

  async getRecentPaths() {
    const recent = await readJsonSafe(this.recentPath, { paths: [] });
    return recent.paths || [];
  }

  async addRecentPath(pathToAdd) {
    let paths = await this.getRecentPaths();

    // Remove if already exists
    paths = paths.filter((p) => p !== pathToAdd);

    // Add to front
    paths.unshift(pathToAdd);

    // Keep only last 10
    paths = paths.slice(0, 10);

    const data = JSON.stringify({ paths }, null, 2);
    await writeFileAtomic(this.recentPath, data, 'utf-8');
  }

  async removeRecentPath(pathToRemove) {
    let paths = await this.getRecentPaths();
    paths = paths.filter((p) => p !== pathToRemove);
    const data = JSON.stringify({ paths }, null, 2);
    await writeFileAtomic(this.recentPath, data, 'utf-8');
  }
}

module.exports = { SecretsService };
