/** Search engines and link previews would inflate the statistics. */
export function isRobot(request:Request){return /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|curl|wget|python|headlesschrome-lighthouse/i.test(request.headers.get('user-agent')??'')}
