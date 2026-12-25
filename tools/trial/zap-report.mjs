// Trial only: writes a made-up ZAP report with one alert. ZAP is not started.
// Name and path stand backwards, so a search finds them only where the scan shows a detail.
import { writeFileSync } from 'node:fs';

const turned = (text) => [...text].reverse().join('');
const site = 'https://127.0.0.1:7218';
const alert = {
  pluginid: '999999',
  name: turned('trela nretnal pu-edaM'),
  instances: [{ uri: `${site}${turned('nretnal-pu-edam/')}` }],
};

writeFileSync(process.argv[2], JSON.stringify({ site: [{ '@name': site, alerts: [alert] }] }));
