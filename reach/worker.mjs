// No session, IP address, URL or browser identifiers in storage. Read via authenticated D1 only.
const headers = {'Access-Control-Allow-Origin': 'https://powvy.org', 'Cache-Control': 'no-store'};
const reply = status => new Response(null, {status, headers});
const save = `INSERT INTO milestones(day, source, project, action, per_link, per_source, overall)
  VALUES (date('now','+4 hours'), ?, ?, ?, 1, ?, ?)
  ON CONFLICT(day, source, project, action) DO UPDATE SET
    per_link=per_link+1, per_source=per_source+excluded.per_source, overall=overall+excluded.overall`;

export default {
  async fetch(request, env) {
    const h = request.headers;
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/v1') return reply(404);
    if (h.get('Origin') !== headers['Access-Control-Allow-Origin'] || h.get('DNT') === '1' ||
        h.get('Sec-GPC') === '1' || request.cf?.botManagement?.verifiedBot ||
        /bot\b|crawler|spider|preview|unfurl|facebookexternalhit|slack-imgproxy/i.test(h.get('User-Agent') || '')) return reply(403);
    const size = Number(h.get('Content-Length'));
    if (!size || size > 90 || !h.get('Content-Type')?.startsWith('text/plain')) return reply(400);
    const body = await request.text();
    const match = /^(github|linkedin|x|check) (dryrun|badminton) (view|active|answer|open) (00|10|11)$/.exec(body);
    if (!match || (match[2] !== 'dryrun' && match[3] === 'answer')) return reply(400);
    const [, source, project, action, first] = match;
    await env.DB.prepare(save).bind(source, project, action, Number(first[0]), Number(first[1])).run();
    return reply(204);
  }
};
