import type { Song } from "@/data/types";

/** Apple's public catalog search. No key needed; it allows about 20 requests a minute. */
const SEARCH_URL = "https://itunes.apple.com/search";
const RESULT_LIMIT = 25;

interface ItunesTrack {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackViewUrl?: string;
}

function toSong(track: ItunesTrack): Song | null {
  if (!track.trackId || !track.trackName || !track.artistName || !track.trackViewUrl) return null;
  return {
    id: String(track.trackId),
    title: track.trackName,
    artist: track.artistName,
    artworkUrl: track.artworkUrl100,
    previewUrl: track.previewUrl,
    storeUrl: track.trackViewUrl,
  };
}

export async function searchSongs(term: string, signal?: AbortSignal): Promise<Song[]> {
  const url = `${SEARCH_URL}?media=music&entity=song&limit=${RESULT_LIMIT}&term=${encodeURIComponent(term.trim())}`;
  const response = await fetch(url, { signal });
  // Apple answers 403 or 429 when there have been too many searches.
  if (response.status === 403 || response.status === 429) {
    throw new Error("Too many searches. Wait a minute and try again.");
  }
  if (!response.ok) throw new Error("Couldn't search for songs. Please try again.");
  const body = (await response.json()) as { results?: ItunesTrack[] };
  return (body.results ?? []).map(toSong).filter((song): song is Song => !!song);
}
