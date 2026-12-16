## Group Members
---Group No. 6---
Farwah Tasleem (R013)
Khadija Imam (R022)
Aiman Arshad (R006)
Bismah Raees (R021)

# SafeShare v2.0

SafeShare is a local-first Chrome/Edge Manifest V3 browser extension developed for an Information Security semester project. It helps users detect and redact selected personally identifiable information (PII) before sharing text with AI chatbots. It is user-invoked, not an automatic website interceptor.

## Features
- Paste text or import TXT/DOCX documents.
- Detect person names, email addresses, phone numbers, payment card numbers and Pakistani CNIC-format identifiers.
- Combine regular expressions and a supervised BIO-tagged person-name classifier (scikit-learn SGDClassifier).
- Preview and copy protected text with consistent placeholders within a scan.
- Local JavaScript inference without a cloud API or Python server during scanning.
- Local aggregate scan/detection counters; no intended persistent storage of original input.

## Dataset
Source: https://huggingface.co/datasets/ai4privacy/pii-masking-openpii-1m
The project uses synthetic annotated data: 50,000 English OpenPII records and 5,000 Pakistani synthetic records.

| Partition | English | Pakistani | Total |
|---|---:|---:|---:|
| Training | 40000 | 3600 | 43600 |
| Validation | 5000 | 450 | 5450 |
| Test | 5000 | 450 | 5450 |
| Separate CNIC benchmark | 0 | 500 | 500 |

The English dataset includes additional labels that are not supported by the current extension. The Pakistani data is template-generated and does not represent a real-world population.

## Installation
1. Extract the project and open the folder containing manifest.json.
2. Open chrome://extensions/ (or edge://extensions/).
3. Enable Developer mode and choose Load unpacked.
4. Select the project folder. Use Reload after changes.
5. Open SafeShare, enter fictional sample text, click Scan & protect, review and copy the result.

The trained ner_model.js must be present for learned name recognition. No Python installation is needed for browser inference.

## Development and reproduction
Use Windows PowerShell from the project root. Python and Node.js are required for training/evaluation.

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install datasets pandas numpy scipy scikit-learn huggingface_hub
```

Only if the datasets are missing:
```powershell
python scripts/prepare_openpii_subset.py --train 40000 --validation 10000
python scripts/prepare_safeshare_data.py
```

Audit and training (do not overwrite an existing trained model unless intentionally retraining):
```powershell
python scripts/audit_annotations.py
python scripts/train_browser_ner.py --epochs 1 --smoke
python scripts/train_browser_ner.py --epochs 3
```

Training uses 43,600 records per epoch, three passes, and exports learned weights to ner_model.js. spaCy is optional and is not the model trainer. The smoke test writes ner_model_smoke.js.

```powershell
node tests/detector.test.js
node tests/cnic_benchmark.js
node scripts/evaluate_v2.js datasets/prepared/english_validation.jsonl
node scripts/evaluate_v2.js datasets/prepared/pakistan_validation.jsonl
```

Final evaluation (only after freezing the detector):
```powershell
node scripts/evaluate_v2.js datasets/prepared/english_test.jsonl --baseline
node scripts/evaluate_v2.js datasets/prepared/english_test.jsonl
node scripts/evaluate_v2.js datasets/prepared/pakistan_test.jsonl --baseline
node scripts/evaluate_v2.js datasets/prepared/pakistan_test.jsonl
```

Baseline evaluation requires results/detector_v1_baseline.js. Use Tee-Object to save terminal output in results/.


## Download Project Files

The complete project dataset and supporting files are available here:

[Download Project Files from Google Drive](https://drive.google.com/file/d/1tbfgg9T79A7ih41jO68VMbMQBb26zZS5/view?usp=sharing)

## Reported final results
The following results are from the developer's supplied terminal logs for v2.0; they have not been independently reproduced in this README preparation. Evaluation uses strict entity-level span matching.

| English test (5000 records) | Baseline F1 | v2 F1 | v2 precision | v2 recall |
|---|---:|---:|---:|---:|
| Email | 96.3% | 96.3% | 96.1% | 96.4% |
| Phone | 0% | 75.0% | 90.6% | 64.1% |
| Card | 14.6% | 22.2% | 89.8% | 12.7% |
| Person | 7.4% | 79.6% | 75.9% | 83.7% |

English CNIC: no annotated positive targets, 63 false positives. Pakistani test (450 records): email, phone and CNIC F1 100%; person F1 85.2%. Card has no annotated positive targets in the Pakistani test; performance is not established. The separate 500-record CNIC benchmark achieved 250 TP, 250 TN, 0 FP, 0 FN.

## Privacy and limitations
The supplied browser screenshots show no recorded popup network requests during the displayed scan and local storage containing aggregate counters only. These are limited observations, not a comprehensive security audit. Verify offline operation, document imports, clearing, consistent placeholders, script handling and clipboard output. Complete manual annotation review in results/annotation_audit.csv.

Credit card recall is weak (973 of 1,114 annotated card entities missed under exact-span evaluation); international CNIC false positives remain. A checksum is not a guarantee of card validity, and CNIC pattern recognition does not verify NADRA issuance. The system can miss sensitive information or mask ordinary text. Always review the protected output; do not upload original sensitive files directly to a chatbot. Further tuning requires a fresh held-out test set. The prototype is not a production security guarantee.

## Key files
- manifest.json, popup.html, popup.js, style.css: extension interface
- detector.js: rules, overlap resolution and redaction
- ner.js, ner_model.js: local name inference and trained weights
- docx.js: document extraction
- scripts/: data preparation, annotation audit, training and evaluation
- datasets/: raw and prepared synthetic records
- results/: evaluation logs and audit files
- tests/: automated checks

Exclude .venv and unnecessary backups from submission. Retain the trained model, source code, reproducibility scripts and evaluation evidence.
