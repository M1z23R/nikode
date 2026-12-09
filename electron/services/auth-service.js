const fs = require('fs/promises');
const path = require('path');
const os = require('os');
const { writeFileAtomic, readJsonSafe } = require('../utils/atomic-json');

class AuthService {
  constructor() {
    this.configDir = path.join(os.homedir(), '.config', 'nikode');
  }

  async init() {
    await fs.mkdir(this.configDir, { recursive: true });
  }

  get authPath() {
    return path.join(this.configDir, 'auth.json');
  }

  async getTokens() {
    return readJsonSafe(this.authPath, null);
  }

  async saveTokens(tokens) {
    const data = JSON.stringify(tokens, null, 2);
    await writeFileAtomic(this.authPath, data, { mode: 0o600 });
  }

  async clearTokens() {
    try {
      await fs.unlink(this.authPath);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        throw err;
      }
    }
  }
}

module.exports = { AuthService };
