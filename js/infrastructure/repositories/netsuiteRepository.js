// Business NetSuite mapping: businesses/{bid}/config/netsuite
import { getDoc, setDoc } from '../firebase.js';
import { bizDoc } from './paths.js';
import { normalizeNsCfg } from '../../entities/netsuiteConfig.js';

export async function loadNsConfig(){ const s = await getDoc(bizDoc('config', 'netsuite')); return normalizeNsCfg(s.exists() ? s.data() : {}); }
export const saveNsConfig = cfg => setDoc(bizDoc('config', 'netsuite'), cfg);
