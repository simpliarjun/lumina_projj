import csv
import io
import json
import math
from datetime import datetime
from typing import Any

import numpy as np

from ..ai.dp_rag import embedder
from ..db import get_db_context

QUADRANT_EVERGREEN = "Evergreen Anchors"
QUADRANT_VIRAL = "Viral Velocity Hits"
QUADRANT_COMMUNITY = "Community Niche Builders"
QUADRANT_DRAG = "Underperforming Drags"

class YouTubeEngine:
    """
    Air-gapped, local-first analytics engine for YouTube Studio telemetry,
    performance clustering, and retention curve modeling.
    """

    def __init__(self):
        self.k = 4

    def parse_csv_or_json(self, raw_content: str, is_json: bool = False) -> list[dict[str, Any]]:
        """
        Parses raw text (JSON string or CSV string) into normalized YouTube video dictionaries.
        """
        records: list[dict[str, Any]] = []
        if is_json:
            try:
                data = json.loads(raw_content)
                if isinstance(data, dict):
                    data = data.get("videos") or data.get("items") or [data]
                if isinstance(data, list):
                    for item in data:
                        records.append(self._normalize_record(item))
            except Exception as exc:
                raise ValueError(f"Failed to parse YouTube JSON payload: {exc}")
        else:
            try:
                reader = csv.DictReader(io.StringIO(raw_content))
                for row in reader:
                    records.append(self._normalize_record(row))
            except Exception as exc:
                raise ValueError(f"Failed to parse YouTube CSV payload: {exc}")
        return records

    def _normalize_record(self, raw: dict[str, Any]) -> dict[str, Any]:
        """
        Normalizes various YouTube Studio export field naming conventions.
        """
        vid = str(raw.get("video_id") or raw.get("Content") or raw.get("Video") or f"yt_{datetime.now().timestamp():.0f}")
        title = str(raw.get("title") or raw.get("Video title") or raw.get("Name") or "Untitled Video")
        pub_at = str(raw.get("published_at") or raw.get("Video publish time") or datetime.now().isoformat())

        views = int(float(raw.get("views") or raw.get("Views") or 0))
        watch_time = float(raw.get("watch_time_hours") or raw.get("Watch time (hours)") or 0.0)
        dur_sec = float(raw.get("average_view_duration_seconds") or raw.get("Average view duration (seconds)") or 0.0)
        apv = float(raw.get("average_percentage_viewed") or raw.get("Average percentage viewed (%)") or 0.0)
        ctr = float(raw.get("ctr") or raw.get("Impressions click-through rate (%)") or 0.0)
        likes = int(float(raw.get("likes") or raw.get("Likes") or 0))
        comments = int(float(raw.get("comments") or raw.get("Comments") or 0))

        tags = raw.get("tags")
        if isinstance(tags, str):
            try:
                tags_list = json.loads(tags)
            except Exception:
                tags_list = [t.strip() for t in tags.split(",") if t.strip()]
        elif isinstance(tags, list):
            tags_list = tags
        else:
            tags_list = []

        return {
            "video_id": vid,
            "title": title,
            "published_at": pub_at,
            "views": views,
            "watch_time_hours": watch_time,
            "average_view_duration_seconds": dur_sec,
            "average_percentage_viewed": apv,
            "ctr": ctr,
            "likes": likes,
            "comments": comments,
            "tags": json.dumps(tags_list),
            "created_at": datetime.now().isoformat()
        }

    def ingest_videos(self, videos: list[dict[str, Any]]) -> dict[str, Any]:
        """
        Idempotently inserts or updates videos in creator_videos SQLite table.
        """
        inserted = 0
        updated = 0
        with get_db_context() as conn:
            cursor = conn.cursor()
            for v in videos:
                cursor.execute("SELECT id FROM creator_videos WHERE video_id = ?", (v["video_id"],))
                row = cursor.fetchone()
                if row:
                    cursor.execute("""
                        UPDATE creator_videos SET
                            title = ?, views = ?, watch_time_hours = ?,
                            average_view_duration_seconds = ?, average_percentage_viewed = ?,
                            ctr = ?, likes = ?, comments = ?, tags = ?
                        WHERE video_id = ?
                    """, (
                        v["title"], v["views"], v["watch_time_hours"],
                        v["average_view_duration_seconds"], v["average_percentage_viewed"],
                        v["ctr"], v["likes"], v["comments"], v["tags"], v["video_id"]
                    ))
                    updated += 1
                else:
                    cursor.execute("""
                        INSERT INTO creator_videos (
                            video_id, title, published_at, views, watch_time_hours,
                            average_view_duration_seconds, average_percentage_viewed,
                            ctr, likes, comments, cluster_category, tags, created_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, (
                        v["video_id"], v["title"], v["published_at"], v["views"],
                        v["watch_time_hours"], v["average_view_duration_seconds"],
                        v["average_percentage_viewed"], v["ctr"], v["likes"], v["comments"],
                        self.classify_single_heuristic(v["ctr"], v["average_percentage_viewed"], v["views"], v["comments"]),
                        v["tags"], v["created_at"]
                    ))
                    inserted += 1

        # Run clustering after ingestion if sufficient data
        self.cluster_videos()
        return {"inserted": inserted, "updated": updated, "total_processed": len(videos)}

    def classify_single_heuristic(self, ctr: float, apv: float, views: int, comments: int) -> str:
        """
        Fast heuristic quadrant assignment for a single video.
        """
        comment_ratio = comments / max(views, 1)
        if apv >= 55.0 and ctr >= 5.0:
            return QUADRANT_EVERGREEN
        elif ctr >= 8.5 and views >= 20000:
            return QUADRANT_VIRAL
        elif comment_ratio >= 0.015 or (apv >= 50.0 and views < 30000):
            return QUADRANT_COMMUNITY
        elif ctr < 4.0 or apv < 35.0:
            return QUADRANT_DRAG
        else:
            return QUADRANT_EVERGREEN

    def cluster_videos(self) -> dict[str, Any]:
        """
        Executes k-means clustering across all ingested creator_videos based on:
        normalized [CTR, APV, Views (log-scaled), Engagement Ratio].
        Updates the cluster_category in the database and returns summary statistics.
        """
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT id, video_id, title, views, ctr, average_percentage_viewed, comments, likes FROM creator_videos")
            rows = [dict(r) for r in cursor.fetchall()]

        if not rows:
            return {"clusters": {}, "count": 0}

        if len(rows) < 4:
            # Not enough rows for 4-means; apply direct rule-based classification
            clusters = {QUADRANT_EVERGREEN: 0, QUADRANT_VIRAL: 0, QUADRANT_COMMUNITY: 0, QUADRANT_DRAG: 0}
            with get_db_context() as conn:
                cursor = conn.cursor()
                for r in rows:
                    cat = self.classify_single_heuristic(r["ctr"], r["average_percentage_viewed"], r["views"], r["comments"])
                    cursor.execute("UPDATE creator_videos SET cluster_category = ? WHERE id = ?", (cat, r["id"]))
                    clusters[cat] = clusters.get(cat, 0) + 1
            return {"clusters": clusters, "count": len(rows), "method": "heuristic"}

        # Extract features matrix: [CTR, APV, log(views), comment_ratio]
        X = []
        for r in rows:
            log_views = math.log(max(r["views"], 1))
            comm_ratio = (r["comments"] + r["likes"] * 0.1) / max(r["views"], 1) * 100
            X.append([r["ctr"], r["average_percentage_viewed"], log_views, comm_ratio])

        X_arr = np.array(X, dtype=np.float32)
        # Min-max normalization per column
        mins = X_arr.min(axis=0)
        maxs = X_arr.max(axis=0)
        ranges = np.where(maxs - mins > 1e-6, maxs - mins, 1.0)
        X_norm = (X_arr - mins) / ranges

        # Deterministic K-means (k=4)
        np.random.seed(42)
        centroids = X_norm[np.random.choice(len(X_norm), 4, replace=False)].copy()

        labels = np.zeros(len(X_norm), dtype=int)
        for _ in range(15):
            # Assign nearest centroid
            distances = np.linalg.norm(X_norm[:, np.newaxis] - centroids, axis=2)
            new_labels = np.argmin(distances, axis=1)
            if np.array_equal(labels, new_labels):
                break
            labels = new_labels
            # Update centroids
            for k_idx in range(4):
                members = X_norm[labels == k_idx]
                if len(members) > 0:
                    centroids[k_idx] = members.mean(axis=0)

        # Map cluster indices to the 4 business quadrants based on centroid profiles
        assigned_quadrants = self._map_centroids_to_quadrants(centroids)

        cluster_counts = {QUADRANT_EVERGREEN: 0, QUADRANT_VIRAL: 0, QUADRANT_COMMUNITY: 0, QUADRANT_DRAG: 0}
        with get_db_context() as conn:
            cursor = conn.cursor()
            for idx, r in enumerate(rows):
                cat = assigned_quadrants[labels[idx]]
                cursor.execute("UPDATE creator_videos SET cluster_category = ? WHERE id = ?", (cat, r["id"]))
                cluster_counts[cat] = cluster_counts.get(cat, 0) + 1

        return {
            "clusters": cluster_counts,
            "total_videos": len(rows),
            "method": "k_means_4d"
        }

    def _map_centroids_to_quadrants(self, centroids: np.ndarray) -> dict[int, str]:
        """
        Maps 4 cluster centroid indices to the 4 domain quadrants.
        Dimensions: [0: CTR, 1: APV, 2: log_views, 3: comm_ratio]
        """
        mapping: dict[int, str] = {}
        indices = list(range(4))

        # 1. Viral has highest (CTR + log_views)
        viral_score = [centroids[i][0] * 1.5 + centroids[i][2] for i in indices]
        viral_idx = indices[int(np.argmax(viral_score))]
        mapping[viral_idx] = QUADRANT_VIRAL
        indices.remove(viral_idx)

        # 2. Evergreen has highest APV among remainder
        evergreen_score = [centroids[i][1] for i in indices]
        evergreen_idx = indices[int(np.argmax(evergreen_score))]
        mapping[evergreen_idx] = QUADRANT_EVERGREEN
        indices.remove(evergreen_idx)

        # 3. Community has highest comm_ratio among remainder
        comm_score = [centroids[i][3] for i in indices]
        comm_idx = indices[int(np.argmax(comm_score))]
        mapping[comm_idx] = QUADRANT_COMMUNITY
        indices.remove(comm_idx)

        # 4. Last one is Underperforming Drag
        mapping[indices[0]] = QUADRANT_DRAG
        return mapping

    def get_channel_overview(self) -> dict[str, Any]:
        """
        Returns aggregated creator studio metrics, cluster breakdowns,
        watch time curves, and top semantic themes.
        """
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM creator_videos ORDER BY published_at DESC")
            videos = [dict(r) for r in cursor.fetchall()]

        if not videos:
            return {
                "total_videos": 0, "total_views": 0, "total_watch_time_hours": 0.0,
                "avg_apv": 0.0, "avg_ctr": 0.0, "est_revenue": 0.0,
                "cluster_breakdown": {}, "retention_curve": self.generate_synthetic_retention_curve(50.0),
                "semantic_themes": []
            }

        total_views = sum(v["views"] for v in videos)
        total_watch_time = sum(v["watch_time_hours"] for v in videos)
        avg_apv = round(float(np.mean([v["average_percentage_viewed"] for v in videos])), 1)
        avg_ctr = round(float(np.mean([v["ctr"] for v in videos])), 1)

        # Approximate YouTube RPM: ~$4.50 - $8.00 per 1,000 views in Tech/Business
        est_revenue = round((total_views / 1000.0) * 6.20, 2)

        # Cluster breakdown
        cluster_counts = {}
        for v in videos:
            cat = v["cluster_category"] or QUADRANT_EVERGREEN
            cluster_counts[cat] = cluster_counts.get(cat, 0) + 1

        # Retention curve for channel (0s to 180s)
        retention_curve = self.generate_synthetic_retention_curve(avg_apv)

        # Extract semantic themes via LocalEmbedder
        semantic_themes = self.extract_semantic_themes(videos)

        return {
            "total_videos": len(videos),
            "total_views": total_views,
            "total_watch_time_hours": round(total_watch_time, 1),
            "avg_apv": avg_apv,
            "avg_ctr": avg_ctr,
            "est_revenue": est_revenue,
            "cluster_breakdown": cluster_counts,
            "retention_curve": retention_curve,
            "semantic_themes": semantic_themes,
            "recent_videos": videos[:10]
        }

    def generate_synthetic_retention_curve(self, avg_apv: float) -> list[dict[str, Any]]:
        """
        Models typical second-by-second YouTube viewer retention curve:
        - 0s: 100%
        - 0s-30s: Initial hook drop (the 30-second cliff)
        - 30s-120s: Linear decay towards plateau
        - 120s-300s: Steady engagement baseline
        """
        curve = []
        cliff_30s = max(round(100.0 - (100.0 - avg_apv) * 0.85, 1), 35.0)
        plateau = max(round(avg_apv * 0.7, 1), 20.0)

        intervals = [0, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300]
        for sec in intervals:
            if sec == 0:
                val = 100.0
            elif sec <= 30:
                t = sec / 30.0
                val = 100.0 - (100.0 - cliff_30s) * math.sqrt(t)
            else:
                t = (sec - 30) / 270.0
                val = cliff_30s - (cliff_30s - plateau) * (1.0 - math.exp(-2.5 * t))
            curve.append({"second": sec, "timestamp": f"{sec//60}:{sec%60:02d}", "retention_pct": round(val, 1)})
        return curve

    def extract_semantic_themes(self, videos: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """
        Uses LocalEmbedder and tag frequency analysis to discover dominant content themes.
        """
        tag_counts: dict[str, int] = {}
        for v in videos:
            try:
                tags = json.loads(v.get("tags") or "[]")
                for t in tags:
                    tag_clean = str(t).lower().strip()
                    if len(tag_clean) > 2:
                        tag_counts[tag_clean] = tag_counts.get(tag_clean, 0) + 1
            except Exception:
                pass

        sorted_tags = sorted(tag_counts.items(), key=lambda x: x[1], reverse=True)[:8]

        themes = []
        for tag, count in sorted_tags:
            vec = embedder.encode(tag)
            themes.append({
                "theme": tag,
                "video_count": count,
                "embedding_norm": round(float(np.linalg.norm(vec)), 3)
            })
        return themes

youtube_engine = YouTubeEngine()
