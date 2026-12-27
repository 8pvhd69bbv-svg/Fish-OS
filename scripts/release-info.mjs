import {readFileSync} from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const version = read('index.html').match(/\bconst VER='(V\d+\.\d+)'/);
const cache = read('sw.js').match(/\bconst CACHE\s*=\s*'fishos-pwa-v(\d+)'/);
if (!version || !cache) throw new Error('Missing release number in index.html or cache generation in sw.js');

export const releaseVersion = version[1];
export const cacheGeneration = cache[1];
export const archiveName = `Fish_OS_${releaseVersion}.html`;
