import { handle } from '../server/http.js';
import { fromEnv } from '../server/store.js';
export default (req, res) => handle(req, res, fromEnv(process.env), process.env.COMMAS_WEBHOOK_SECRET);
