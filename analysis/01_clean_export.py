import os
import re
import pandas as pd
import numpy as np

RAW_DIR = "data_raw"
CLEAN_DIR = "data_clean"
os.makedirs(CLEAN_DIR, exist_ok=True)

import re  # make sure this is already imported at the top


import re

def parse_percent(x):
    if pd.isna(x):
        return np.nan
    s = str(x).strip()
    if s == "" or s.lower() in ["nan", "none", "-", "—"]:
        return np.nan

    # extract first number anywhere in the string (handles "85.7%", "Score: 85.7 %", etc.)
    m = re.search(r"(\d+(\.\d+)?)", s.replace(",", ""))
    if not m:
        return np.nan

    v = float(m.group(1))
    # If it looks like a percent (85.7), convert to 0.857
    return v / 100.0 if v > 1 else v



# def parse_percent(x):
#     """
#     Extracts a percent-like number from messy strings.
#     Examples it handles:
#       '85.7%' -> 0.857
#       '85.7 %' -> 0.857
#       '—' or '-' or 'Not available' -> NaN
#       '85.7% (recommended)' -> 0.857
#     """
#     if pd.isna(x):
#         return np.nan

#     s = str(x).strip()
#     if s == "" or s.lower() in ["nan", "none", "—", "-", "na", "n/a", "not available"]:
#         return np.nan

    # Extract first number anywhere in the string
    m = re.search(r"(\d+(\.\d+)?)", s.replace(",", ""))
    if not m:
        return np.nan

    v = float(m.group(1))
    return v / 100.0 if v > 1 else v

def snake(s: str) -> str:
    s = s.strip().lower()
    s = re.sub(r"[^\w]+", "_", s)
    s = re.sub(r"_+", "_", s).strip("_")
    return s

def parse_currency(x):
    if pd.isna(x): return np.nan
    s = str(x).replace("₹", "").replace(",", "").strip()
    if s == "" or s.lower() in ["nan", "none"]: return np.nan
    try: return float(s)
    except: return np.nan

def parse_int(x):
    if pd.isna(x): return np.nan
    s = str(x).replace(",", "").strip()
    if s == "" or s.lower() in ["nan", "none"]: return np.nan
    try: return int(float(s))
    except: return np.nan

def parse_float(x):
    if pd.isna(x): return np.nan
    s = str(x).replace(",", "").strip()
    if s == "" or s.lower() in ["nan", "none"]: return np.nan
    try: return float(s)
    except: return np.nan

def load_clean_save(filename, cleaners, derived=None, validations=None):
    path = os.path.join(RAW_DIR, filename)
    df = pd.read_csv(path)

    # Standardize columns
    df.columns = [snake(c) for c in df.columns]
    df = df.applymap(lambda v: v.strip() if isinstance(v, str) else v)
    df["source_tab"] = filename.replace(".csv", "")

    # Apply cleaners per-column
    for col, fn in cleaners.items():
        if col in df.columns:
            df[col] = df[col].apply(fn)

    # Derived fields
    if derived:
        df = derived(df)

    # Validations
    if validations:
        validations(df, filename)

    out_path = os.path.join(CLEAN_DIR, filename.replace(".csv", "_clean.csv"))
    df.to_csv(out_path, index=False)
    print("Saved:", out_path, "shape:", df.shape)

def validate_non_negative(df, cols, filename):
    for c in cols:
        if c in df.columns:
            bad = df[df[c] < 0]
            if len(bad) > 0:
                raise ValueError(f"{filename}: negative values found in {c}")

def validate_ctr_range(df, filename):
    if "ctr" in df.columns:
        bad = df[(df["ctr"] < 0) | (df["ctr"] > 1)]
        if len(bad) > 0:
            raise ValueError(f"{filename}: CTR out of [0,1]")

# ---------- Specific tab cleaners ----------

def biggest_changes_derived(df):
    # expected cols: campaign_name, cost, cost_comparison, clicks, clicks_comparison, interactions, interactions_comparison
    if "cost" in df.columns and "cost_comparison" in df.columns:
        df["cost_change"] = df["cost"] - df["cost_comparison"]
        df["cost_change_pct"] = np.where(df["cost_comparison"] > 0,
                                         df["cost_change"] / df["cost_comparison"], np.nan)
    if "clicks" in df.columns and "clicks_comparison" in df.columns:
        df["clicks_change"] = df["clicks"] - df["clicks_comparison"]
        df["clicks_change_pct"] = np.where(df["clicks_comparison"] > 0,
                                           df["clicks_change"] / df["clicks_comparison"], np.nan)
    # CPC (proxy efficiency)
    if "cost" in df.columns and "clicks" in df.columns:
        df["cpc"] = np.where(df["clicks"] > 0, df["cost"] / df["clicks"], np.nan)
    if "cost_comparison" in df.columns and "clicks_comparison" in df.columns:
        df["cpc_comparison"] = np.where(df["clicks_comparison"] > 0,
                                        df["cost_comparison"] / df["clicks_comparison"], np.nan)
        df["cpc_change"] = df["cpc"] - df["cpc_comparison"]

    df["status_flag"] = np.select(
        [
            (df.get("cost_comparison", 0) == 0) & (df.get("cost", 0) > 0),
            (df.get("cost", 0) == 0) & (df.get("cost_comparison", 0) > 0),
        ],
        ["NEW_SPEND", "STOPPED"],
        default="ACTIVE_BOTH"
    )
    return df

# def time_series_derived(df):
#     # derive ctr/cpc if missing
#     if "clicks" in df.columns and "impressions" in df.columns and "ctr" not in df.columns:
#         df["ctr"] = np.where(df["impressions"] > 0, df["clicks"] / df["impressions"], np.nan)
#     if "cost" in df.columns and "clicks" in df.columns and "avg_cpc" not in df.columns:
#         df["avg_cpc"] = np.where(df["clicks"] > 0, df["cost"] / df["clicks"], np.nan)
#     return df


def time_series_derived(df):
    # Always compute CTR from clicks/impressions (more reliable than exported CTR)
    if "clicks" in df.columns and "impressions" in df.columns:
        df["ctr"] = np.where(df["impressions"] > 0, df["clicks"] / df["impressions"], np.nan)

    # Avg CPC already exists as avg_cpc; keep as is
    return df


def searches_derived(df):
    # derive ctr + cpc
    if "clicks" in df.columns and "impressions" in df.columns:
        df["ctr_calc"] = np.where(df["impressions"] > 0, df["clicks"] / df["impressions"], np.nan)
    if "cost" in df.columns and "clicks" in df.columns:
        df["cpc"] = np.where(df["clicks"] > 0, df["cost"] / df["clicks"], np.nan)

    # waste / opportunity flags (proxy, since conversions = 0)
    # thresholds are adjustable later; keep simple now
    df["flag_high_impr_low_ctr"] = np.where((df.get("impressions", 0) >= 200) & (df.get("ctr_calc", 0) <= 0.01), 1, 0)
    df["flag_high_cost_low_clicks"] = np.where((df.get("cost", 0) >= 500) & (df.get("clicks", 0) <= 2), 1, 0)
    return df

def devices_derived(df):
    if "clicks" in df.columns and "impressions" in df.columns:
        df["ctr"] = np.where(df["impressions"] > 0, df["clicks"] / df["impressions"], np.nan)
    if "cost" in df.columns and "clicks" in df.columns:
        df["cpc"] = np.where(df["clicks"] > 0, df["cost"] / df["clicks"], np.nan)
    return df

def networks_derived(df):
    # avg_cpc may already exist
    if "avg_cpc" not in df.columns and "cost" in df.columns and "clicks" in df.columns:
        df["avg_cpc"] = np.where(df["clicks"] > 0, df["cost"] / df["clicks"], np.nan)
    return df

def optimisation_score_derived(df):
    # convert 0-1 to percentage
    if "optimisation_score" in df.columns:
        df["optimisation_score_pct"] = df["optimisation_score"] * 100
    return df

# ---------- Run all ----------

def main():
    # biggest_changes
    load_clean_save(
        "biggest_changes.csv",
        cleaners={
            "cost": parse_currency,
            "cost_comparison": parse_currency,
            "clicks": parse_int,
            "clicks_comparison": parse_int,
            "interactions": parse_int,
            "interactions_comparison": parse_int,
        },
        derived=biggest_changes_derived,
        validations=lambda df, fn: validate_non_negative(df, ["cost","clicks","impressions"], fn)
    )

    # time_series
    load_clean_save(
        "time_series.csv",
        cleaners={
            "clicks": parse_int,
            "impressions": parse_int,
            "ctr": parse_float,        # already 0-1
            "avg_cpc": parse_currency, # ₹
        },
        derived=time_series_derived,
        validations=lambda df, fn: (validate_non_negative(df, ["clicks","impressions"], fn), validate_ctr_range(df, fn))
    )

    # searches: search terms
    load_clean_save(
        "searches_search_terms.csv",
        cleaners={"cost": parse_currency, "clicks": parse_int, "impressions": parse_int, "conversions": parse_float},
        derived=searches_derived,
        validations=lambda df, fn: validate_non_negative(df, ["cost","clicks","impressions"], fn)
    )

    # searches: words
    load_clean_save(
        "searches_words.csv",
        cleaners={"cost": parse_currency, "clicks": parse_int, "impressions": parse_int, "conversions": parse_float},
        derived=searches_derived,
        validations=lambda df, fn: validate_non_negative(df, ["cost","clicks","impressions"], fn)
    )

    # devices
    load_clean_save(
        "devices.csv",
        cleaners={"cost": parse_currency, "clicks": parse_int, "impressions": parse_int},
        derived=devices_derived,
        validations=lambda df, fn: validate_non_negative(df, ["cost","clicks","impressions"], fn)
    )

    # networks
    load_clean_save(
        "networks.csv",
        cleaners={"cost": parse_currency, "clicks": parse_int, "avg_cpc": parse_currency},
        derived=networks_derived,
        validations=lambda df, fn: validate_non_negative(df, ["cost","clicks"], fn)
    )

    # optimisation score
    # load_clean_save(
    #     "optimisation_score.csv",
    #     cleaners={"optimisation_score": parse_float},
    #     derived=optimisation_score_derived
    # )


        # optimisation score
    load_clean_save(
        "optimisation_score.csv",
        cleaners={"optimisation_score": parse_percent},
        derived=optimisation_score_derived,
        validations=lambda df, fn: None
    )
    # quick sanity test (remove later)
# print("TEST parse_percent('78.10%') =", parse_percent("78.10%"))



    # day/hour tables (impressions only)
    load_clean_save(
        "day_hour_by_day.csv",
        cleaners={"impressions": parse_int},
        validations=lambda df, fn: validate_non_negative(df, ["impressions"], fn)
    )
    load_clean_save(
        "day_hour_by_hour.csv",
        cleaners={"impressions": parse_int},
        validations=lambda df, fn: validate_non_negative(df, ["impressions"], fn)
    )
    load_clean_save(
        "day_hour_by_each_hour.csv",
        cleaners={"impressions": parse_int},
        validations=lambda df, fn: validate_non_negative(df, ["impressions"], fn)
    )

    # campaigns (keep but we will likely exclude from insights)
    load_clean_save(
        "campaigns.csv",
        cleaners={"cost": parse_currency, "clicks": parse_int, "impressions": parse_int, "ctr": parse_float},
        derived=None
    )




if __name__ == "__main__":
    main()
