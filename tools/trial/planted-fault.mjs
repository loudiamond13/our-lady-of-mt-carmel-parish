// Trial only: a planted fault for CodeQL. Nothing imports or runs this file.
import https from 'https';

export function plantedFault() {
  return https.request({ host: '127.0.0.1', port: 1, rejectUnauthorized: false });
}
