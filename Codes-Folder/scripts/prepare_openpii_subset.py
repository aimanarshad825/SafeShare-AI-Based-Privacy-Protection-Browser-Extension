"""Download only an English subset of Ai4Privacy OpenPII 1M, not the 4.61 GB corpus.
Install once: py -m pip install datasets
Run: py scripts/prepare_openpii_subset.py --train 10000 --validation 2000
Network required. Streaming reads remote records sequentially; it does not fetch the full corpus.
"""
import argparse
import json
from pathlib import Path
from datasets import load_dataset

def extract(split, wanted, out):
    count=0
    data=load_dataset("ai4privacy/pii-masking-openpii-1m",split=split,streaming=True)
    with out.open("w",encoding="utf-8") as f:
        for row in data:
            if str(row.get("language","")).lower() not in ("en","eng","english"):
                continue
            # Keep annotations as ground truth. Do not pretend that these are Pakistan CNICs.
            record={k:row.get(k) for k in ("uid","split","language","region","source_text","masked_text","privacy_mask")}
            f.write(json.dumps(record,ensure_ascii=False)+"\n")
            count+=1
            if count>=wanted:break
    print(f"{split}: saved {count} English records to {out}")
    if count<wanted: print(f"Warning: requested {wanted}, available stream returned {count}")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--train",type=int,default=10000)
    parser.add_argument("--validation",type=int,default=2000)
    args=parser.parse_args()
    if args.train<1 or args.validation<1:parser.error("Both sample sizes must be positive.")
    folder=Path(__file__).resolve().parent.parent/"datasets"
    folder.mkdir(exist_ok=True)
    extract("train",args.train,folder/"openpii_english_train.jsonl")
    extract("validation",args.validation,folder/"openpii_english_validation.jsonl")
