# Five verified OpenPII 1M excerpts (not full rows)

Source: https://huggingface.co/datasets/ai4privacy/pii-masking-openpii-1m
Dataset Viewer train rows; the following are short **verbatim excerpts** of `source_text`,
not entire source records. Original records are synthetic and multilingual.
Open the dataset viewer or use scripts/prepare_openpii_subset.py to obtain full records.

| uid | Source-text excerpt | Annotation shown in source |
| --- | --- | --- |
| 20538913 | `проверка на 0HMT7PJ8R9` | `DRIVERLICENSENUM` |
| 20538914 | `6069207890142922` | `CREDITCARDNUMBER` |
| 20538915 | `различен 88 и Небинарно` | `AGE`, `GENDER` |
| 20538917 | `до Соколска 698` | `STREET`, `BUILDINGNUM` |
| 20538918 | `имейл на P@protonmail.com` | `EMAIL` |

These are Bulgarian-language rows and are **not Pakistani CNIC records**.
The dataset contains 1,428,143 records (not one billion). The 500-row CNIC
dataset in this project was generated independently and contains no extracted
Pakistan rows.
