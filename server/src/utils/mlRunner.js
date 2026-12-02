'use strict';

/**
 * mlRunner.js
 * Calls the Python ML prediction script as a child process.
 *
 * The Python script loads the model, runs inference on the temp image file,
 * and prints a JSON result to stdout. Node reads that stdout and returns it.
 *
 * This keeps TensorFlow in Python (where the trained .keras model lives)
 * while Express handles the REST API, auth, and MongoDB persistence.
 */

const { spawn }  = require('child_process');
const path       = require('path');
const fs         = require('fs');

const PYTHON_SCRIPT = path.join(__dirname, '..', '..', 'ml', 'predict.py');

// Find the best available Python executable that has tensorflow installed
function getPythonExecutable() {
  if (process.platform !== 'win32') {
    return 'python3';
  }

  // Ordered list of candidates — first one that exists wins
  const candidates = [
    // Explicit override via env var (most reliable for all environments)
    process.env.PYTHON_PATH,
    // D drive ML venv (created by setup.ps1 on this machine)
    'D:\\medinsight_ml_venv\\Scripts\\python.exe',
    // Parent project venv
    path.join(__dirname, '..', '..', '..', '..', '.venv', 'Scripts', 'python.exe'),
    // Common Windows system Python installs
    'C:\\Program Files\\Python313\\python.exe',
    'C:\\Program Files\\Python311\\python.exe',
    'C:\\Program Files\\Python310\\python.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python313', 'python.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python311', 'python.exe'),
    // System python on PATH
    'python',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (candidate === 'python') return candidate; // last resort — always try
    if (fs.existsSync(candidate)) return candidate;
  }

  return 'python';
}

/**
 * Run ML inference on the given image file.
 *
 * @param {string} imagePath  Absolute path to the temp image file
 * @returns {Promise<Object>} Parsed JSON prediction result
 */
function runPrediction(imagePath) {
  return new Promise((resolve, reject) => {
    const hfRepo = process.env.HF_MODEL_REPO || '__stub__';
    const python = getPythonExecutable();

    const child = spawn(python, [PYTHON_SCRIPT, hfRepo, imagePath], {
      env: { ...process.env, TF_CPP_MIN_LOG_LEVEL: '3', PYTHONIOENCODING: 'utf-8' },
      timeout: 120000, // 2 min timeout for model load + inference
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

    child.on('close', (code) => {
      // Clean up temp file regardless of outcome
      try { fs.unlinkSync(imagePath); } catch (_) {}

      if (code !== 0) {
        const errMsg = stderr.trim() || `Python process exited with code ${code}`;
        return reject(new Error(errMsg));
      }

      try {
        const lastLine = stdout.trim().split('\n').pop(); // last line = JSON
        const result = JSON.parse(lastLine);
        if (result.error) return reject(new Error(result.error));
        resolve(result);
      } catch (e) {
        reject(new Error(`Failed to parse ML output: ${stdout.trim()}`));
      }
    });

    child.on('error', (err) => {
      reject(new Error(`Failed to spawn Python process: ${err.message}`));
    });
  });
}

module.exports = { runPrediction };
