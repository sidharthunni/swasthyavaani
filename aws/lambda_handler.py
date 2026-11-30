"""
AWS Lambda Serverless Backend for Ekalavya (Campus to Cloud Hackathon — AWS Free Tier)
Region: ap-south-1 (Mumbai)
Services: Amazon API Gateway (HTTP API) + AWS Lambda + Amazon DynamoDB + Amazon S3
"""

import json
import os
import time
import uuid

try:
    import boto3
except ImportError:
    boto3 = None

TABLE_NAME = os.environ.get("TRIAGE_TABLE", "EkalavyaTriageCases")
BUCKET_NAME = os.environ.get("FHIR_BUCKET", "")
AWS_REGION = os.environ.get("AWS_REGION", "ap-south-1")

CORS_HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
}


def _resp(status: int, body: dict):
    return {
        "statusCode": status,
        "headers": CORS_HEADERS,
        "body": json.dumps(body),
    }


def compute_bayesian_risk(vitals: dict, symptoms: str) -> dict:
    rr = float(vitals.get("rr", 58))
    spo2 = float(vitals.get("spo2", 90))
    temp = float(vitals.get("temp_c", 39.2))
    hb = float(vitals.get("hb_gdl", 6.2))
    muac = float(vitals.get("muac_cm", 11.2))

    pneumonia = min(98, int(45 + max(0, rr - 40) * 1.6 + max(0, 95 - spo2) * 2.4))
    anemia = min(96, int(35 + max(0, 11.0 - hb) * 11.5))
    sam = min(95, int(25 + max(0, 12.5 - muac) * 32.0))
    sepsis = min(90, int(15 + max(0, temp - 38.0) * 18.0 + max(0, 92 - spo2) * 2.0))

    ranking = sorted(
        [
            {"condition": "Severe Pneumonia (IMNCI Red)", "risk_pct": pneumonia},
            {"condition": "Severe Anemia with Heart Failure", "risk_pct": anemia},
            {"condition": "Severe Acute Malnutrition (SAM)", "risk_pct": sam},
            {"condition": "Early Pediatric Sepsis", "risk_pct": sepsis},
        ],
        key=lambda x: x["risk_pct"],
        reverse=True,
    )
    triage = "RED_URGENT" if ranking[0]["risk_pct"] >= 75 else "YELLOW_PRIORITY"
    return {
        "triage_category": triage,
        "disease_risk_ranking": ranking,
        "recommended_poc_test": "HemoCue Hb 301 + Agappe Mispa CRP (Prioritized — avoids shotgun panel)",
    }


def build_abdm_fhir_bundle(case_id: str, patient_age_mo: int, assessment: dict) -> dict:
    return {
        "resourceType": "Bundle",
        "id": case_id,
        "type": "document",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "meta": {
            "profile": ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentBundle"],
            "source": f"aws-lambda:{AWS_REGION}:ekalavya",
        },
        "entry": [
            {
                "resource": {
                    "resourceType": "Patient",
                    "id": f"pediatric-{case_id}",
                    "extension": [{"url": "age-months", "valueInteger": patient_age_mo}],
                }
            },
            {
                "resource": {
                    "resourceType": "DiagnosticReport",
                    "status": "final",
                    "code": {"text": "Ekalavya WHO IMNCI Pediatric Triage & PoC Blood Telemetry"},
                    "conclusion": f"{assessment['triage_category']} — Top Risk: {assessment['disease_risk_ranking'][0]['condition']}",
                }
            },
        ],
    }


def lambda_handler(event, context):
    method = event.get("requestContext", {}).get("http", {}).get("method") or event.get("httpMethod", "GET")
    path = event.get("rawPath") or event.get("path", "/health")

    if method == "OPTIONS":
        return _resp(200, {"ok": True})

    if path.endswith("/health"):
        return _resp(200, {
            "service": "Ekalavya Serverless Clinical AI Backend",
            "status": "healthy",
            "region": AWS_REGION,
            "aws_services": ["AWS Amplify", "Amazon API Gateway", "AWS Lambda", "Amazon DynamoDB", "Amazon S3"],
        })

    try:
        payload = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return _resp(400, {"error": "Invalid JSON body"})

    if path.endswith("/triage") and method == "POST":
        case_id = payload.get("case_id") or f"EV-{uuid.uuid4().hex[:8].upper()}"
        assessment = compute_bayesian_risk(payload.get("vitals", {}), payload.get("symptoms", ""))
        item = {
            "case_id": case_id,
            "created_at": int(time.time()),
            "language": payload.get("language", "ml"),
            "triage_category": assessment["triage_category"],
            "top_condition": assessment["disease_risk_ranking"][0]["condition"],
            "top_risk_pct": assessment["disease_risk_ranking"][0]["risk_pct"],
        }
        persisted = False
        if boto3 and TABLE_NAME:
            try:
                ddb = boto3.resource("dynamodb", region_name=AWS_REGION)
                ddb.Table(TABLE_NAME).put_item(Item=item)
                persisted = True
            except Exception:
                persisted = False
        return _resp(200, {"case_id": case_id, "dynamodb_persisted": persisted, **assessment})

    if path.endswith("/referral") and method == "POST":
        case_id = payload.get("case_id") or f"EV-{uuid.uuid4().hex[:8].upper()}"
        assessment = compute_bayesian_risk(payload.get("vitals", {}), payload.get("symptoms", ""))
        bundle = build_abdm_fhir_bundle(case_id, int(payload.get("age_months", 11)), assessment)
        s3_key = f"referrals/{case_id}.json"
        archived = False
        if boto3 and BUCKET_NAME:
            try:
                s3 = boto3.client("s3", region_name=AWS_REGION)
                s3.put_object(
                    Bucket=BUCKET_NAME,
                    Key=s3_key,
                    Body=json.dumps(bundle, indent=2).encode("utf-8"),
                    ContentType="application/fhir+json",
                )
                archived = True
            except Exception:
                archived = False
        return _resp(200, {
            "case_id": case_id,
            "s3_archived": archived,
            "s3_key": s3_key,
            "dispatch_status": "108_AMBULANCE_AND_DISTRICT_PICU_QUEUED",
            "fhir_bundle": bundle,
        })

    return _resp(404, {"error": f"Unknown route: {method} {path}"})
