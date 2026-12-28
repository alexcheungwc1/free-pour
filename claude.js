// Talks to Claude straight from the phone with your own API key. The key stays in this browser,
// is never put in a backup, and is sent only to api.anthropic.com.
const KEY = 'freepour-key', MODEL = 'claude-opus-5-6';
export const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setKey = k => { try { k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY); return true; } catch { return false; } };

const say = (status, msg = '') => status === 401 ? 'Claude did not accept that API key. Check it in Settings.' : /credit balance/i.test(msg) ? 'Your Claude API account is out of credit. Add some in the Claude Console.' : status === 403 ? 'That API key is not allowed to do this.' : status === 413 ? 'Those photos are too large. Try fewer.' : status === 429 ? 'Claude is getting too many requests. Wait a minute and try again.' : status >= 500 ? 'Claude is busy right now. Try again shortly.' : `Claude could not do that${msg ? `: ${msg}` : '.'}`;
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });

// messages: [{ role, content }]. Photos go with the last one. With a schema, the reply is JSON.
export async function ask({ system, messages, photos = [], schema, signal }) {
  const list = messages.map(m => ({ role: m.role, content: m.content }));
  if (photos.length) { const last = list.at(-1); last.content = [...await Promise.all(photos.map(async p => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await b64(p) } }))), { type: 'text', text: last.content }]; }
  const body = { model: MODEL, max_tokens: 16000, system, messages: list, output_config: { effort: schema ? 'low' : 'medium', ...schema && { format: { type: 'json_schema', schema } } } };
  let r, d;
  try { r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-api-key': getKey(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify(body) }); }
  catch (e) { if (e.name === 'AbortError') throw e; throw new Error('Could not reach Claude. Check your connection.'); }
  try { d = await r.json(); } catch { d = null; }
  if (!r.ok || !d) throw new Error(say(r.status, d?.error?.message));
  const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  if (d.stop_reason === 'refusal') throw new Error('Claude declined to answer that.');
  if (d.stop_reason === 'schema_enforcement_failed' || d.stop_reason === 'max_tokens' && schema || !text) throw new Error('Claude did not finish that answer. Try again.');
  return text;
}
