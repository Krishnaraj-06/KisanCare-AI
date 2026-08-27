"""
RAG retriever: embed query → FAISS search → return top-k docs with metadata.
Used by the Flask backend at inference time.
"""

import json
import numpy as np
from pathlib import Path
from functools import lru_cache

import faiss
import yaml
from sentence_transformers import SentenceTransformer

ROOT = Path(__file__).resolve().parents[2]
with open(ROOT / "config.yaml") as f:
    CFG = yaml.safe_load(f)

IDX_PATH  = ROOT / CFG["rag"]["faiss_index_path"]
META_PATH = IDX_PATH.parent / "metadata.json"
TOP_K     = CFG["rag"]["top_k"]


@lru_cache(maxsize=1)
def _load_resources():
    model = SentenceTransformer(CFG["rag"]["embedding_model"])
    index = faiss.read_index(str(IDX_PATH))
    with open(META_PATH) as f:
        metadata = json.load(f)
    return model, index, metadata


def retrieve(query: str, top_k: int = TOP_K) -> list[dict]:
    """
    Returns list of top_k dicts with keys: id, source, topic, crop, content, score
    """
    if not IDX_PATH.exists():
        return []

    model, index, metadata = _load_resources()
    emb = model.encode([query], normalize_embeddings=True).astype(np.float32)
    scores, indices = index.search(emb, top_k)

    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx < 0:
            continue
        doc = dict(metadata[idx])
        doc["score"] = round(float(score), 4)
        results.append(doc)
    return results


def format_context(docs: list[dict]) -> str:
    """Format retrieved docs into a context string for the LLM."""
    parts = []
    for i, d in enumerate(docs, 1):
        parts.append(
            f"[{i}] Source: {d['source']} | Topic: {d['topic']} | Crop: {d['crop']}\n{d['content']}"
        )
    return "\n\n".join(parts)
