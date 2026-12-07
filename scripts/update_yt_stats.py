#!/usr/bin/env python3
"""Met a jour assets/data/gyotre-stats.json depuis la chaine YouTube @gyotre."""

import json
import re
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

CHANNEL_HANDLE = "@gyotre"
CHANNEL_ID = "UC33TmmevhnoiMb5TJlRsEhg"
VIDEO_IDS = [
    "83SDJH6YDUc",
    "RjNJnow-_LI",
    "RJJCQX07f5A",
    "t3dsKrwE_CA",
    "ngJpPbov8MI",
    "Em7oW_WcU5o",
    "tPpK1vaK_Hc",
    "nZo6WI4-1Uc",
    "bw-nsP4124A",
    "d1OcQ0W4gNU",
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "Accept-Language": "fr-FR,fr;q=0.9",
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


def main() -> None:
    about_html = fetch_text(f"https://www.youtube.com/{CHANNEL_HANDLE}/about")
    subs_m = re.search(r'"subscriberCountText":"([^"]+)"', about_html)
    vids_m = re.search(r'"videoCountText":"([^"]+)"', about_html)
    views_m = re.search(r'"viewCountText":"([^"]+)"', about_html)

    subscribers = clean_num_str(subs_m.group(1)) if subs_m else "811"
    videos = clean_num_str(vids_m.group(1)) if vids_m else "166"
    views = clean_num_str(views_m.group(1)) if views_m else "247 229"

    video_stats = {}
    for vid in VIDEO_IDS:
        try:
            watch_html = fetch_text(f"https://www.youtube.com/watch?v={vid}")
            vc_m = re.search(r'"viewCount":"(\d+)"', watch_html)
            if vc_m:
                count = int(vc_m.group(1))
                video_stats[vid] = {
                    "views": count,
                    "label": format_compact_views(count),
                }
        except Exception as exc:
            print(f"Warning: impossible de recuperer {vid}: {exc}")

    payload = {
        "channelId": CHANNEL_ID,
        "handle": CHANNEL_HANDLE,
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "subscribers": subscribers,
        "videos": videos,
        "views": views,
        "videoViews": video_stats,
    }

    out_path = Path("assets/data/gyotre-stats.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("Mis a jour:", out_path, payload["subscribers"], payload["videos"], payload["views"])


if __name__ == "__main__":
    main()
