#!/usr/bin/env python3
"""
Run Lighthouse accessibility tests against live URLs.
Tests 5 locales (fr, en, es, de, ar) on home page + mobile test.
Uses stdlib only as per project conventions.
"""

import json
import subprocess
import os
from datetime import datetime

# Configuration
BASE_URL = "https://www.abs-univ.com"
LOCALES = ["fr", "en", "es", "de", "ar"]
OUTPUT_DIR = "lighthouse-results"
LH_PATH = "/c/Users/tapha/AppData/Roaming/npm/lighthouse"

def run_lighthouse(url, output_path, is_mobile=False):
    """Run Lighthouse and return the JSON result."""
    cmd = [
        LH_PATH,
        url,
        "--output=json",
        f"--output-path={output_path}",
        "--chrome-flags=--headless --no-sandbox --disable-setuid-sandbox",
        "--quiet",
    ]
    if is_mobile:
        cmd.append("--emulated-form-factor=mobile")
    
    print(f"Running Lighthouse on {url}...")
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
        if result.returncode != 0:
            print(f"  Error: {result.stderr[:500]}")
            return None
        
        with open(output_path, 'r', encoding='utf-8', errors='replace') as f:
            return json.load(f)
    except subprocess.TimeoutExpired:
        print(f"  Timeout after 180s")
        return None
    except Exception as e:
        print(f"  Exception: {e}")
        return None

def extract_scores(lighthouse_json):
    """Extract accessibility score from Lighthouse result."""
    if not lighthouse_json:
        return None
    categories = lighthouse_json.get("categories", {})
    accessibility = categories.get("accessibility", {})
    score = accessibility.get("score")
    return round(score * 100) if score is not None else None

def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    
    results = {}
    
    # Test 5 locales on home page
    for locale in LOCALES:
        if locale == "fr":
            url = BASE_URL + "/"
        else:
            url = BASE_URL + f"/{locale}/"
        
        output_path = os.path.join(OUTPUT_DIR, f"lighthouse-{locale}-{timestamp}.json")
        lh_json = run_lighthouse(url, output_path)
        score = extract_scores(lh_json)
        results[f"home-{locale}"] = {"url": url, "score": score, "file": output_path}
        print(f"  {locale}: Accessibility score = {score}")
    
    # Mobile test on home page (French/default)
    mobile_url = BASE_URL + "/"
    mobile_output = os.path.join(OUTPUT_DIR, f"lighthouse-mobile-{timestamp}.json")
    lh_json = run_lighthouse(mobile_url, mobile_output, is_mobile=True)
    score = extract_scores(lh_json)
    results["mobile-home-fr"] = {"url": mobile_url, "score": score, "file": mobile_output}
    print(f"  mobile-fr: Accessibility score = {score}")
    
    # Summary
    print("\n" + "=" * 60)
    print("LIGHTHOUSE ACCESSIBILITY SCORES SUMMARY")
    print("=" * 60)
    print(f"{'Test':<20} {'Score':<8} {'URL'}")
    print("-" * 60)
    for key, val in results.items():
        score_str = str(val['score']) if val['score'] is not None else "FAILED"
        print(f"{key:<20} {score_str:<8} {val['url']}")
    
    # Save summary
    summary_path = os.path.join(OUTPUT_DIR, f"summary-{timestamp}.json")
    with open(summary_path, 'w') as f:
        json.dump({
            "timestamp": timestamp,
            "base_url": BASE_URL,
            "results": results
        }, f, indent=2)
    print(f"\nSummary saved to {summary_path}")

if __name__ == "__main__":
    main()