"""
Build FAISS index from agricultural knowledge base.
Usage: python ml/rag/build_index.py
"""

import sys, json
import numpy as np
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import faiss
import yaml
from sentence_transformers import SentenceTransformer

with open(ROOT / "config.yaml") as f:
    CFG = yaml.safe_load(f)

KB_DIR   = ROOT / CFG["rag"]["knowledge_base_dir"]
IDX_PATH = ROOT / CFG["rag"]["faiss_index_path"]
IDX_PATH.parent.mkdir(parents=True, exist_ok=True)


def build_index():
    # Load all JSON knowledge files
    docs = []
    for kb_file in KB_DIR.glob("*.json"):
        with open(kb_file) as f:
            docs.extend(json.load(f))

    print(f"Loaded {len(docs)} knowledge documents")

    model = SentenceTransformer(CFG["rag"]["embedding_model"])
    texts = [f"{d['topic']} {d['crop']} {d['content']}" for d in docs]
    embeddings = model.encode(texts, show_progress_bar=True, normalize_embeddings=True)

    dim = embeddings.shape[1]
    index = faiss.IndexFlatIP(dim)  # inner product = cosine similarity (normalized)
    index.add(embeddings.astype(np.float32))

    faiss.write_index(index, str(IDX_PATH))

    # Save metadata
    meta_path = IDX_PATH.parent / "metadata.json"
    with open(meta_path, "w") as f:
        json.dump(docs, f, indent=2)

    print(f"FAISS index saved: {IDX_PATH}  ({index.ntotal} vectors, dim={dim})")


if __name__ == "__main__":
    build_index()
