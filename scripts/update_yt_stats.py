#!/usr/bin/env python3
"""Met a jour assets/data/gyotre-stats.json depuis la chaine YouTube @gyotre."""

import html as html_lib
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

CHANNEL_HANDLE = "@gyotre"
CHANNEL_ID = "UCRhHua5JTh8fxKZVcCOoAgQ"
# Playlist YouTube officielle des videos longues (hors Shorts) : UC... -> UULF...
VIDEOS_PLAYLIST_ID = "UULFRhHua5JTh8fxKZVcCOoAgQ"
PINNED_VIDEO_ID = "83SDJH6YDUc"
PINNED_VIDEO_TITLE = "Comment PERSONA 3 a SAUVÉ Atlus"
EXCLUDED_VIDEO_IDS = {"pBdq9nxvLnY"}
LATEST_LIMIT = 9

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    "Accept-Language": "fr-FR,fr;q=0.9",
    "Cookie": "SOCS=CAESEwgDEgk0ODE3Nzk3MjQaAmZyIAEaBgiA_LyaBg",
}


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read().decode("utf-8", errors="replace")


def clean_num_str(raw: str) -> str:
    digits = re.sub(r"[^\d]", "", raw)
    if not digits:
        return raw.strip()
    return f"{int(digits):,}".replace(",", " ")


def format_compact_views(count: int) -> str:
    if count >= 1000:
        val = f"{count / 1000:.1f}".replace(".0", "").replace(".", ",")
        return f"{val} k vues"
    return f"{count} vues"


def format_duration(seconds: int) -> str:
    h, rem = divmod(seconds, 3600)
    m, s = divmod(rem, 60)
    if h > 0:
        return f"{h}:{m:02d}:{s:02d}"
    return f"{m}:{s:02d}"


def format_date_fr(iso_date: str) -> str:
    try:
        dt = datetime.fromisoformat(iso_date.replace("Z", "+00:00"))
        return dt.strftime("%d/%m/%Y")
    except Exception:
        return iso_date[:10]


def fetch_watch_details(video_id: str) -> dict:
    try:
        page = fetch_text(f"https://www.youtube.com/watch?v={video_id}")
        t_m = re.search(r'<meta name="title" content="([^"]+)"', page)
        vc_m = re.search(r'"viewCount":"(\d+)"', page)
        len_m = re.search(r'"lengthSeconds":"(\d+)"', page)
        pd_m = re.search(r'"publishDate":"([^"]+)"', page)

        title = html_lib.unescape(t_m.group(1)) if t_m else ""
        views = int(vc_m.group(1)) if vc_m else 0
        duration = format_duration(int(len_m.group(1))) if len_m else ""
        published = pd_m.group(1) if pd_m else ""
        return {
            "id": video_id,
            "title": title,
            "published": published,
            "dateLabel": format_date_fr(published) if published else "",
            "views": views,
            "viewsLabel": format_compact_views(views),
            "duration": duration,
        }
    except Exception as exc:
        print(f"Warning: impossible de recuperer {video_id}: {exc}")
        return {"id": video_id, "title": "", "published": "", "dateLabel": "", "views": 0, "viewsLabel": "", "duration": ""}


def fetch_all_long_videos() -> list[dict]:
    """Recupere toutes les videos longues de la chaine (hors Shorts) depuis UULF."""
    uulf_url = f"https://www.youtube.com/playlist?list={VIDEOS_PLAYLIST_ID}"
    page = fetch_text(uulf_url)
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", page)
    ordered_ids: list[str] = []
    seen: set[str] = set()
    if m:
        data = json.loads(m.group(1))

        def walk(obj):
            if isinstance(obj, dict):
                if "watchEndpoint" in obj and isinstance(obj["watchEndpoint"], dict):
                    vid = obj["watchEndpoint"].get("videoId")
                    if vid and vid not in seen:
                        seen.add(vid)
                        ordered_ids.append(vid)
                for val in obj.values():
                    walk(val)
            elif isinstance(obj, list):
                for item in obj:
                    walk(item)

        walk(data)

    # Fallback RSS si le parsing HTML ne renvoie rien
    if not ordered_ids:
        rss_url = f"https://www.youtube.com/feeds/videos.xml?playlist_id={VIDEOS_PLAYLIST_ID}"
        root = ET.fromstring(fetch_text(rss_url))
        ns = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
        for entry in root.findall("atom:entry", ns):
            vid = entry.find("yt:videoId", ns).text
            if vid and vid not in seen:
                seen.add(vid)
                ordered_ids.append(vid)

    videos = []
    for vid in ordered_ids:
        if vid in EXCLUDED_VIDEO_IDS:
            continue
        info = fetch_watch_details(vid)
        if info["title"]:
            videos.append(info)
    return videos


def fetch_playlists(long_videos_map: dict[str, dict]) -> list[dict]:
    """Recupere les playlists publiques de la chaine @gyotre/playlists."""
    pl_index_html = fetch_text(f"https://www.youtube.com/{CHANNEL_HANDLE}/playlists")
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", pl_index_html)
    discovered: list[tuple[str, str]] = []
    seen_pids: set[str] = set()

    if m:
        data = json.loads(m.group(1))

        def walk_pl(obj):
            if isinstance(obj, dict):
                if "lockupViewModel" in obj:
                    lm = obj["lockupViewModel"]
                    pid = lm.get("contentId", "")
                    if pid.startswith("PL") and pid not in seen_pids:
                        title = lm.get("metadata", {}).get("lockupMetadataViewModel", {}).get("title", {}).get("content", "")
                        if title:
                            seen_pids.add(pid)
                            discovered.append((pid, html_lib.unescape(title)))
                for val in obj.values():
                    walk_pl(val)
            elif isinstance(obj, list):
                for item in obj:
                    walk_pl(item)

        walk_pl(data)

    playlists = []
    for pid, pl_title in discovered:
        pl_html = fetch_text(f"https://www.youtube.com/playlist?list={pid}")
        pm = re.search(r"var ytInitialData = (\{.*?\});</script>", pl_html)
        items = []
        seen_vids: set[str] = set()

        if pm:
            pdata = json.loads(pm.group(1))

            def walk_items(obj):
                if isinstance(obj, dict):
                    if "shortsLockupViewModel" in obj:
                        sl = obj["shortsLockupViewModel"]
                        vid = sl.get("onTap", {}).get("innertubeCommand", {}).get("reelWatchEndpoint", {}).get("videoId")
                        if vid and vid not in seen_vids and vid not in EXCLUDED_VIDEO_IDS:
                            seen_vids.add(vid)
                            t = sl.get("overlayMetadata", {}).get("primaryText", {}).get("content", "")
                            v_txt = sl.get("overlayMetadata", {}).get("secondaryText", {}).get("content", "")
                            items.append({
                                "id": vid,
                                "title": html_lib.unescape(t),
                                "viewsLabel": v_txt.replace("\xa0", " "),
                                "duration": "Short",
                                "dateLabel": "",
                                "isShort": True,
                            })
                    elif "watchEndpoint" in obj and isinstance(obj["watchEndpoint"], dict):
                        vid = obj["watchEndpoint"].get("videoId")
                        if vid and vid not in seen_vids and vid not in EXCLUDED_VIDEO_IDS:
                            seen_vids.add(vid)
                            if vid in long_videos_map:
                                items.append(long_videos_map[vid])
                            else:
                                items.append(fetch_watch_details(vid))
                    for val in obj.values():
                        walk_items(val)
                elif isinstance(obj, list):
                    for it in obj:
                        walk_items(it)

            walk_items(pdata)

        if items:
            playlists.append({
                "id": pid,
                "title": pl_title,
                "url": f"https://www.youtube.com/playlist?list={pid}",
                "videos": items,
            })

    return playlists


def main() -> None:
    about_html = fetch_text(f"https://www.youtube.com/{CHANNEL_HANDLE}/about")
    subs_m = re.search(r'"subscriberCountText":"([^"]+)"', about_html)
    vids_m = re.search(r'"videoCountText":"([^"]+)"', about_html)
    views_m = re.search(r'"viewCountText":"([^"]+)"', about_html)

    subscribers = clean_num_str(subs_m.group(1)) if subs_m else "811"
    videos_count = clean_num_str(vids_m.group(1)) if vids_m else "166"
    total_views = clean_num_str(views_m.group(1)) if views_m else "247 229"

    all_long = fetch_all_long_videos()
    long_map = {v["id"]: v for v in all_long}

    pinned = long_map.get(PINNED_VIDEO_ID) or fetch_watch_details(PINNED_VIDEO_ID)
    pinned["title"] = PINNED_VIDEO_TITLE

    latest_videos = all_long[:LATEST_LIMIT]
    popular_videos = sorted(all_long, key=lambda v: v.get("views", 0), reverse=True)
    playlists = fetch_playlists(long_map)

    payload = {
        "channelId": CHANNEL_ID,
        "handle": CHANNEL_HANDLE,
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "subscribers": subscribers,
        "videos": videos_count,
        "views": total_views,
        "pinnedVideo": pinned,
        "latestVideos": latest_videos,
        "popularVideos": popular_videos,
        "playlists": playlists,
    }

    out_path = Path("assets/data/gyotre-stats.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(
        f"Mis a jour: {out_path} ({subscribers} subs, {len(latest_videos)} recentes, "
        f"{len(popular_videos)} plus vues, {len(playlists)} playlists)"
    )


if __name__ == "__main__":
    main()
