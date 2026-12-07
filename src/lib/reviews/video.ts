export function reviewEmbed(value: string) {
  const url = URL.parse(value);
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const host = url.hostname;
  if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"].includes(host)) {
    const id = host === "youtu.be" ? url.pathname.slice(1) :
      url.pathname === "/watch" ? url.searchParams.get("v") :
      url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)\/?$/)?.[1];
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
    const match = url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-f0-9]+))?\/?$/);
    if (!match) return null;
    const hash = match[2] ?? url.searchParams.get("h");
    return `https://player.vimeo.com/video/${match[1]}?dnt=1${hash && /^[a-f0-9]+$/.test(hash) ? "&h=" + hash : ""}`;
  }
  return null;
}
