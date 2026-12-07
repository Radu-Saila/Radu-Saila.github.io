#!/usr/bin/env python3
"""Met a jour assets/data/gyotre-stats.json depuis la vraie chaine YouTube @gyotre."""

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


def fetch_watch_details(video_id: str) -> tuple[int | None, str]:
    try:
        html = fetch_text(f"https://www.youtube.com/watch?v={video_id}")
        vc_m = re.search(r'"viewCount":"(\d+)"', html)
        len_m = re.search(r'"lengthSeconds":"(\d+)"', html)
        views = int(vc_m.group(1)) if vc_m else None
        duration = format_duration(int(len_m.group(1))) if len_m else ""
        return views, duration
    except Exception as exc:
        print(f"Warning: impossible de recuperer {video_id}: {exc}")
        return None, ""


def fetch_latest_videos() -> list[dict]:
    rss_url = f"https://www.youtube.com/feeds/videos.xml?playlist_id={VIDEOS_PLAYLIST_ID}"
    xml_text = fetch_text(rss_url)
    root = ET.fromstring(xml_text)
    ns = {
        "atom": "http://www.w3.org/2005/Atom",
        "yt": "http://www.youtube.com/xml/schemas/2015",
        "media": "http://search.yahoo.com/mrss/",
    }

    videos = []
    for entry in root.findall("atom:entry", ns):
        vid = entry.find("yt:videoId", ns).text
        if not vid or vid in EXCLUDED_VIDEO_IDS:
            continue

        title = entry.find("atom:title", ns).text
        published = entry.find("atom:published", ns).text
        stats_el = entry.find(".//media:statistics", ns)
        rss_views = int(stats_el.attrib.get("views", "0")) if stats_el is not None else 0

        watch_views, duration = fetch_watch_details(vid)
        views = watch_views if watch_views is not None else rss_views

        videos.append(
            {
                "id": vid,
                "title": title,
                "published": published,
                "dateLabel": format_date_fr(published),
                "views": views,
                "viewsLabel": format_compact_views(views),
                "duration": duration,
            }
        )
        if len(videos) >= LATEST_LIMIT:
            break

    return videos


def main() -> None:
    about_html = fetch_text(f"https://www.youtube.com/{CHANNEL_HANDLE}/about")
    subs_m = re.search(r'"subscriberCountText":"([^"]+)"', about_html)
    vids_m = re.search(r'"videoCountText":"([^"]+)"', about_html)
    views_m = re.search(r'"viewCountText":"([^"]+)"', about_html)

    subscribers = clean_num_str(subs_m.group(1)) if subs_m else "811"
    videos_count = clean_num_str(vids_m.group(1)) if vids_m else "166"
    total_views = clean_num_str(views_m.group(1)) if views_m else "247 229"

    pinned_views, pinned_duration = fetch_watch_details(PINNED_VIDEO_ID)
    pinned = {
        "id": PINNED_VIDEO_ID,
        "title": PINNED_VIDEO_TITLE,
        "views": pinned_views or 5477,
        "viewsLabel": format_compact_views(pinned_views or 5477),
        "duration": pinned_duration or "25:15",
    }

    latest_videos = fetch_latest_videos()

    payload = {
        "channelId": CHANNEL_ID,
        "handle": CHANNEL_HANDLE,
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "subscribers": subscribers,
        "videos": videos_count,
        "views": total_views,
        "pinnedVideo": pinned,
        "latestVideos": latest_videos,
    }

    out_path = Path("assets/data/gyotre-stats.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Mis a jour: {out_path} ({subscribers} subs, {len(latest_videos)} dernieres videos)")


if __name__ == "__main__":
    main()
