const fs = require('fs/promises');
const path = require('path');

/**
 * Atomically writes data to a file by writing to a temp file in the same
 * directory and renaming it into place. A crash or concurrent write can never
 * leave a half-written or stale-tailed file, since rename is atomic on the
 * same filesystem and truncation is implicit.
 * @param {string} filePath - Destination path
 * @param {string} data - File contents
 * @param {object} [options] - Passed through to fs.writeFile for the temp file (e.g. { mode })
 */
async function writeFileAtomic(filePath, data, options = {}) {
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  await fs.writeFile(tmpPath, data, options);
  try {
    await fs.rename(tmpPath, filePath);
  } catch (err) {
    await fs.unlink(tmpPath).catch(() => {});
    throw err;
  }
}

/**
 * Reads and parses a JSON file, tolerating both a missing file and a corrupt
 * one. Missing returns the fallback silently. Corrupt (unparseable) content is
 * moved aside to `<file>.corrupt` so it isn't lost, then the fallback is
 * returned so a single bad file can't wedge the app.
 * @param {string} filePath - Path to the JSON file
 * @param {*} fallback - Value returned when the file is missing or corrupt
 * @returns {Promise<*>} Parsed contents, or the fallback
 */
async function readJsonSafe(filePath, fallback) {
  let data;
  try {
    data = await fs.readFile(filePath, 'utf-8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      return fallback;
    }
    throw err;
  }

  try {
    return JSON.parse(data);
  } catch {
    await fs.rename(filePath, `${filePath}.corrupt`).catch(() => {});
    return fallback;
  }
}

module.exports = { writeFileAtomic, readJsonSafe };
