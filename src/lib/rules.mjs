export function canPublish(post) {
  return post.status === 'publishing' && post.approved_at != null &&
    post.approved_version === post.version && post.scheduled_at &&
    Date.parse(post.scheduled_at) <= Date.now() &&
    typeof post.content === 'string' && post.content.trim().length > 0 &&
    (post.type !== 'video' || /^urn:li:video:[a-zA-Z0-9_-]+$/.test(post.media_urn || ''));
}
export function localDate(iso,zone='Asia/Riyadh') {
  return new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));
}
export function validWhen(iso) { return typeof iso==='string' && Number.isFinite(Date.parse(iso)) && Date.parse(iso)>Date.now()+60000; }
