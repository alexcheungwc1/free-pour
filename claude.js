// Talks to Claude straight from the phone with your own API key. The key stays in this browser,
// is never put in a backup, and is sent only to api.anthropic.com.
const KEY = 'freepour-key', MODEL = 'claude-opus-5-6';
export const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setKey = k => { try { k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY); return true; } catch { return false; } };

const say = (status, msg = '') => status === 401 ? 'Claude did not accept that API key. Check it in Settings.' : /credit balance/i.test(msg) ? 'Your Claude API account is out of credit. Add some in the Claude Console.' : status === 403 ? 'That API key is not allowed to do this.' : status === 413 ? 'Those photos are too large. Try fewer.' : status === 429 ? 'Claude is getting too many requests. Wait a minute and try again.' : status >= 500 ? 'Claude is busy right now. Try again shortly.' : `Claude could not do that${msg ? `: ${msg}` : '.'}`;
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });

const post = (body, signal) => fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-api-key': getKey(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify(body) });
const offline = e => { if (e.name === 'AbortError') throw e; throw new Error('Could not reach Claude. Check your connection.'); };

// Lets Claude search the web first. Resolves to its answer and the addresses its searches returned.
// The reply is streamed, because a search can outlast a phone's patience with a silent connection.
export async function search({ prompt, signal }) {
  const messages = [{ role: 'user', content: prompt }], urls = new Set(); let text = '';
  for (let turn = 0; turn < 4; turn++) {
    let r; try { r = await post({ model: MODEL, max_tokens: 16000, stream: true, messages, output_config: { effort: 'low' }, tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 4, allowed_callers: ['direct'] }] }, signal); } catch (e) { offline(e); }
    if (!r.ok) { let d; try { d = await r.json(); } catch { /* no details */ } throw new Error(say(r.status, d?.error?.message)); }
    const { content, stop } = await readStream(r.body, signal);
    for (const b of content) { if (b.type === 'web_search_tool_result') { text = ''; if (Array.isArray(b.content)) for (const x of b.content) urls.add(x.url); } else if (b.type === 'text') text += b.text; }
    if (stop === 'pause_turn') { messages.push({ role: 'assistant', content }); continue; }
    if (stop === 'refusal') throw new Error('Claude declined to answer that.');
    if (stop !== 'end_turn' || !text) break;
    return { text, urls };
  }
  throw new Error('Claude did not finish that answer. Try again.');
}
// Rebuilds the reply's blocks from the stream, exactly, since a paused reply has to be sent back.
export async function readStream(body, signal) {
  const rd = body.getReader(), dec = new TextDecoder(), content = [], json = {}; let buf = '', stop = '';
  const on = e => {
    if (e.type === 'error') throw new Error(say(e.error?.type === 'overloaded_error' ? 529 : 0, e.error?.message));
    if (e.type === 'content_block_start') content[e.index] = { ...e.content_block };
    if (e.type === 'message_delta') stop = e.delta.stop_reason || stop;
    if (e.type === 'content_block_stop' && json[e.index]) content[e.index].input = JSON.parse(json[e.index]);
    if (e.type !== 'content_block_delta') return;
    const b = content[e.index], d = e.delta;
    if (d.type === 'text_delta') b.text += d.text; else if (d.type === 'input_json_delta') json[e.index] = (json[e.index] || '') + d.partial_json; else if (d.type === 'citations_delta') b.citations = [...b.citations || [], d.citation]; else if (d.type === 'thinking_delta') b.thinking += d.thinking; else if (d.type === 'signature_delta') b.signature = d.signature;
  };
  for (;;) {
    let c; try { c = await rd.read(); } catch (e) { signal?.throwIfAborted(); offline(e); }
    buf += dec.decode(c.value || new Uint8Array(), { stream: !c.done });
    const lines = buf.split('\n'); buf = lines.pop();
    for (const l of lines) if (l.startsWith('data:')) on(JSON.parse(l.slice(5)));
    if (c.done) return { content, stop };
  }
}

// messages: [{ role, content }]. Photos go with the last one. With a schema, the reply is JSON.
export async function ask({ system, messages, photos = [], schema, signal }) {
  const list = messages.map(m => ({ role: m.role, content: m.content }));
  if (photos.length) { const last = list.at(-1); last.content = [...await Promise.all(photos.map(async p => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await b64(p) } }))), { type: 'text', text: last.content }]; }
  const body = { model: MODEL, max_tokens: 16000, system, messages: list, output_config: { effort: schema ? 'low' : 'medium', ...schema && { format: { type: 'json_schema', schema } } } };
  let r, d;
  try { r = await post(body, signal); } catch (e) { offline(e); }
  try { d = await r.json(); } catch { d = null; }
  if (!r.ok || !d) throw new Error(say(r.status, d?.error?.message));
  const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  if (d.stop_reason === 'refusal') throw new Error('Claude declined to answer that.');
  if (d.stop_reason === 'schema_enforcement_failed' || d.stop_reason === 'max_tokens' && schema || !text) throw new Error('Claude did not finish that answer. Try again.');
  return text;
}
