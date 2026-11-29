#!/usr/bin/env python3
"""
Local UAT (User Acceptance Testing) View-Only Web Server for DIDI_Wedding.
Provides:
- High-performance Byte-Range video/audio streaming (HTTP 206) for MP4s and songs.
- Full interactive mock API for /api/config, /api/rsvp/request, /api/rsvp/lookup,
  /api/rsvp/{id}/decision, /api/guests, /api/wishes, /api/chat.
- Safe testing without modifying production Hostinger database or sending real emails.
"""

import os
import sys
import json
import re
import uuid
import shutil
import mimetypes
from datetime import datetime, timezone
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "src", "main", "resources", "static")

MOCK_CONFIG = {
    "BRIDE_NICKNAME": "Chandrika",
    "GROOM_NICKNAME": "Xudong",
    "BRIDE_FULLNAME": "Chandrika Rawat",
    "GROOM_FULLNAME": "Xudong",
    "BRIDE_PARENTS": "Beloved daughter of Mr. & Mrs. Sharma",
    "GROOM_PARENTS": "Beloved son of Mr. & Mrs. Wang",
    "BRIDE_IMAGE": "/couple/final1.jpg",
    "GROOM_IMAGE": "/couple/final2.jpg",
    "VENUE_NAME": "The Club International",
    "VENUE_ADDRESS": "The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)",
    "VENUE_LAT": "28.5134",
    "VENUE_LNG": "77.0275",
    "AKAD_TITLE": "Wedding Ceremony",
    "AKAD_DAY": "Monday",
    "AKAD_DATE": "15 February 2027",
    "AKAD_START": "15:00",
    "AKAD_END": "22:00",
    "AKAD_ISO_START": "2027-02-15T15:00:00+05:30",
    "AKAD_ISO_END": "2027-02-15T22:00:00+05:30",
    "TIME_MEHENDI": "4:00 PM onwards",
    "TIME_HALDI": "9:00 AM onwards",
    "TIME_BARAAT": "",
    "TIME_WEDDING": "3:00 PM – 10:00 PM",
    "MUSIC_URL": "https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3",
    "RSVP_MAX_GUESTS": "10",
    "BANK_ACCOUNTS": "[]",
    "LOVE_STORY": "[]",
    "GALLERY_IMAGES": "[]",
    "TEXT_SALAM_OPENING": "Together with our families, we cordially invite you",
    "TEXT_QUOTE_AR_RUM": "\"Two souls with but a single thought, two hearts that beat as one. In love, kindness, and devotion, we begin our new journey together.\"",
    "TEXT_QUOTE_SOURCE": "A Celebration of Love & Unity",
    "TEXT_INVITATION": "With immense joy and grateful hearts, we invite you to share in our happiness as we unite in marriage under the grand mandap.",
    "TEXT_CLOSING": "Your blessings, presence, and prayers mean everything to us as we begin this beautiful chapter of our lives.",
    "TEXT_SALAM_CLOSING": "With warm regards and heartfelt gratitude,",
    "TEXT_SIGNATURE": "With Love & Gratitude,",
    "TEXT_FAMILY": "",
    "CONTACT_EMAIL": "rsvp@chandrikawedsxudong.com",
    "ADMIN_NOTIFY_EMAIL": "adi2002rawat@gmail.com, rawatchandrika05@gmail.com"
}

MOCK_GUESTS = [
    {
        "id": 1,
        "name": "The Rawat Family",
        "email": "rawat.family@example.com",
        "type": "FAMILY",
        "token": "rawat-family",
        "rsvpLink": "http://localhost:3000/rsvp/rawat-family",
        "status": "ACTIVE",
        "rsvpStatus": "ATTENDING",
        "members": [
            {"id": 1, "name": "Sunita Rawat", "attending": True},
            {"id": 2, "name": "Virendra Rawat", "attending": True}
        ],
        "allowedEvents": ["MEHENDI", "HALDI", "WEDDING"],
        "message": "Looking forward to celebrating together!",
        "createdAt": "2026-11-15T10:00:00Z",
        "respondedAt": "2026-11-16T14:30:00Z"
    },
    {
        "id": 2,
        "name": "The Wang Family",
        "email": "wang.family@example.com",
        "type": "FAMILY",
        "token": "wang-family",
        "rsvpLink": "http://localhost:3000/rsvp/wang-family",
        "status": "ACTIVE",
        "rsvpStatus": "ATTENDING",
        "members": [
            {"id": 4, "name": "Mr. Wang", "attending": True},
            {"id": 5, "name": "Mrs. Wang", "attending": True}
        ],
        "allowedEvents": ["MEHENDI", "HALDI", "WEDDING"],
        "message": "Very excited for this royal union!",
        "createdAt": "2026-11-15T11:00:00Z",
        "respondedAt": "2026-11-16T15:00:00Z"
    },
    {
        "id": 3,
        "name": "Priya & Rohan Sharma",
        "email": "priya.rohan@example.com",
        "type": "FAMILY",
        "token": "priya-rohan",
        "rsvpLink": "http://localhost:3000/rsvp/priya-rohan",
        "status": "ACTIVE",
        "rsvpStatus": "PENDING",
        "members": [
            {"id": 6, "name": "Priya Sharma", "attending": False},
            {"id": 7, "name": "Rohan Sharma", "attending": False}
        ],
        "allowedEvents": ["HALDI", "WEDDING"],
        "createdAt": "2026-11-15T12:00:00Z"
    },
    {
        "id": 4,
        "name": "Dr. Amitabh Sen",
        "email": "amitabh.sen@example.com",
        "type": "INDIVIDUAL",
        "token": "amitabh-sen",
        "rsvpLink": "http://localhost:3000/rsvp/amitabh-sen",
        "status": "ACTIVE",
        "rsvpStatus": "NOT_ATTENDING",
        "members": [
            {"id": 8, "name": "Dr. Amitabh Sen", "attending": False}
        ],
        "allowedEvents": ["WEDDING"],
        "message": "Heartiest congratulations! Unfortunately traveling overseas.",
        "createdAt": "2026-11-15T12:30:00Z",
        "respondedAt": "2026-11-16T18:00:00Z"
    }
]

MOCK_RSVPS = [
    {
        "id": 1,
        "guest_name": "Karan & Meera Kapoor",
        "email": "karan.kapoor@example.com",
        "phone": "+91 98110 12345",
        "attendance": "hadir",
        "guest_count": 2,
        "token": "karan-kapoor1",
        "requested_events": ["MEHENDI", "HALDI", "WEDDING"],
        "approved_events": None,
        "approval_status": "PENDING_APPROVAL",
        "message": "Would love to attend all 3 wedding functions!",
        "created_at": "2026-11-26T10:15:00Z"
    },
    {
        "id": 2,
        "guest_name": "Li Wei & Family",
        "email": "li.wei@example.com",
        "phone": "+86 138 0013 8000",
        "attendance": "hadir",
        "guest_count": 3,
        "token": "li-wei-pass",
        "requested_events": ["WEDDING"],
        "approved_events": ["WEDDING"],
        "approval_status": "APPROVED",
        "message": "Double happiness and safe travels from Beijing!",
        "created_at": "2026-11-20T09:00:00Z",
        "reviewed_at": "2026-11-21T11:30:00Z"
    }
]

MOCK_WISHES = [
    {
        "id": 1,
        "name": "Pooja & Rohan",
        "relationship": "Friends",
        "message": "Wishing Chandrika & Xudong a lifetime of endless joy, laughter, and happiness together!",
        "created_at": "2026-11-01 14:20:00"
    },
    {
        "id": 2,
        "name": "Uncle David & Aunt Mei",
        "relationship": "Family",
        "message": "Heartiest congratulations! May your union be filled with double happiness and divine blessings.",
        "created_at": "2026-11-03 09:15:00"
    }
]


class UATRequestHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        sys.stderr.write(f"[UAT {self.address_string()}] {format % args}\n")

    def end_headers_with_cors(self, content_type="application/json"):
        self.send_header("Content-Type", content_type)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key")
        self.send_header("X-UAT-Environment", "View-Only-Local-Sandbox")
        self.end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers_with_cors()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path in ("/api/config", "/api/config/full"):
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps(MOCK_CONFIG).encode("utf-8"))
            return

        if path == "/api/guests":
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps(MOCK_GUESTS).encode("utf-8"))
            return

        if path == "/api/rsvp/lookup":
            qs = parse_qs(parsed.query)
            identifier = (qs.get("identifier", [""])[0] or "").strip().lower()
            found_req = None
            for r in reversed(MOCK_RSVPS):
                if r.get("email", "").lower() == identifier or r.get("token", "").lower() == identifier:
                    found_req = r
                    break
            if found_req:
                self.send_response(200)
                self.end_headers_with_cors("application/json; charset=utf-8")
                self.wfile.write(json.dumps({
                    "found": True,
                    "source": "request",
                    "id": found_req["id"],
                    "name": found_req["guest_name"],
                    "email": found_req.get("email"),
                    "phone": found_req.get("phone"),
                    "guest_count": found_req.get("guest_count", 1),
                    "approval_status": found_req.get("approval_status", "PENDING_APPROVAL"),
                    "requested_events": found_req.get("requested_events", ["MEHENDI", "HALDI", "WEDDING"]),
                    "approved_events": found_req.get("approved_events"),
                    "token": found_req.get("token"),
                    "message": found_req.get("message")
                }).encode("utf-8"))
                return

            for g in MOCK_GUESTS:
                if g.get("token", "").lower() == identifier or (g.get("email") or "").lower() == identifier:
                    self.send_response(200)
                    self.end_headers_with_cors("application/json; charset=utf-8")
                    self.wfile.write(json.dumps({
                        "found": True,
                        "source": "vip",
                        "name": g["name"],
                        "email": g.get("email"),
                        "approval_status": "APPROVED",
                        "approved_events": g.get("allowedEvents", ["MEHENDI", "HALDI", "WEDDING"]),
                        "token": g["token"]
                    }).encode("utf-8"))
                    return

            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({"found": False}).encode("utf-8"))
            return

        if path == "/api/rsvp":
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps(MOCK_RSVPS).encode("utf-8"))
            return

        if re.match(r"^/api/rsvp/\d+/quick-decide$", path):
            rid = int(path.split("/")[3])
            target = next((r for r in MOCK_RSVPS if r["id"] == rid), None)
            if not target:
                self.send_response(404)
                self.end_headers_with_cors("text/html; charset=utf-8")
                self.wfile.write(b"<h2>RSVP not found</h2>")
                return
            checks = "".join([
                f'<label style="display:block;margin:8px 0;"><input type="checkbox" name="events[]" value="{k}" checked> {lbl}</label>'
                for k, lbl in [("MEHENDI", "Mehendi (14 Feb 4:00 PM)"), ("HALDI", "Haldi (15 Feb 9:00 AM)"), ("WEDDING", "Wedding (15 Feb 3:00 PM - 10:00 PM)")]
            ])
            html = f'''<!DOCTYPE html><html><body style="font-family:Arial;background:#FAF5EB;padding:24px;">
            <div style="max-width:480px;margin:auto;background:#fff;border:2px solid #D4AF37;border-radius:16px;padding:22px;">
            <h2 style="color:#8C1D24;margin-top:0;">Quick Host Approval: {target["guest_name"]}</h2>
            <p>{target.get("email", "")} &bull; {target.get("guest_count", 1)} Guests</p>
            <form method="POST">{checks}
            <button type="submit" name="decision" value="APPROVED" style="padding:12px 18px;background:#059669;color:#fff;border:none;border-radius:10px;font-weight:bold;">Accept &amp; Email Guest</button>
            <button type="submit" name="decision" value="DECLINED" style="padding:12px 18px;background:#FFF1F2;color:#BE123C;border:1px solid #FECDD3;border-radius:10px;font-weight:bold;">Decline</button>
            </form></div></body></html>'''
            self.send_response(200)
            self.end_headers_with_cors("text/html; charset=utf-8")
            self.wfile.write(html.encode("utf-8"))
            return

        if path.startswith("/api/rsvp/"):
            token = path.split("/api/rsvp/")[1].strip()
            matched_guest = next((g for g in MOCK_GUESTS if g["token"].lower() == token.lower()), None)
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            if matched_guest:
                self.wfile.write(json.dumps({
                    "name": matched_guest["name"],
                    "type": matched_guest["type"],
                    "status": matched_guest["status"],
                    "rsvpStatus": matched_guest["rsvpStatus"],
                    "members": matched_guest["members"],
                    "allowedEvents": matched_guest["allowedEvents"],
                    "message": matched_guest.get("message")
                }).encode("utf-8"))
            else:
                self.wfile.write(json.dumps({
                    "name": f"Honored Guest ({token.capitalize()})",
                    "type": "FAMILY",
                    "status": "ACTIVE",
                    "rsvpStatus": "ATTENDING",
                    "members": [],
                    "allowedEvents": ["MEHENDI", "HALDI", "WEDDING"]
                }).encode("utf-8"))
            return

        if path == "/api/wishes":
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps(MOCK_WISHES).encode("utf-8"))
            return

        if path == "/api/auth/status":
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({"authenticated": True, "mode": "uat_view_only"}).encode("utf-8"))
            return

        self.serve_static_file(path)

    def do_POST(self):
        global MOCK_RSVPS, MOCK_WISHES
        parsed = urlparse(self.path)
        path = parsed.path

        content_length = int(self.headers.get("Content-Length", 0))
        body_bytes = self.rfile.read(content_length) if content_length > 0 else b"{}"
        try:
            body = json.loads(body_bytes.decode("utf-8"))
        except Exception:
            body = {}

        if path in ("/api/chat", "/api/ai/chat"):
            user_msg = body.get("message", "")
            low_msg = user_msg.lower()
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            if any(k in low_msg for k in ("dress", "attire", "wear", "kurta", "outfit", "clothes")):
                reply = (
                    "🌼 Dress Code:\n"
                    "• Haldi Ceremony: Yellow kurtas for men.\n"
                    "• Mehendi & Wedding: No dress code — wear whatever festive or comfortable attire you love!"
                )
            else:
                reply = (
                    f"[UAT AI Concierge] Hello! You asked: \"{user_msg}\". "
                    f"Chandrika & Xudong's wedding celebrations are on 14 & 15 February 2027 at The Club International, Gurugram. "
                    f"Mehendi is on Feb 14 at {MOCK_CONFIG['TIME_MEHENDI']}, Haldi on Feb 15 at {MOCK_CONFIG['TIME_HALDI']}, "
                    f"and Wedding Ceremony on Feb 15 from {MOCK_CONFIG['TIME_WEDDING']}!"
                )
            self.wfile.write(json.dumps({"success": True, "reply": reply}).encode("utf-8"))
            return

        if path == "/api/rsvp/request":
            guest_name = (body.get("guest_name") or "").strip()
            email = (body.get("email") or "").strip().lower()
            if not guest_name or not email:
                self.send_response(400)
                self.end_headers_with_cors("application/json; charset=utf-8")
                self.wfile.write(json.dumps({"success": False, "error": "Name and email are required"}).encode("utf-8"))
                return

            new_id = max([r["id"] for r in MOCK_RSVPS] or [0]) + 1
            token = uuid.uuid4().hex[:12]
            req_events = body.get("requested_events") or ["MEHENDI", "HALDI", "WEDDING"]
            now_iso = datetime.now(timezone.utc).isoformat()
            new_req = {
                "id": new_id,
                "guest_name": guest_name,
                "email": email,
                "phone": body.get("phone", ""),
                "attendance": "hadir",
                "guest_count": int(body.get("guest_count") or 1),
                "token": token,
                "requested_events": req_events,
                "approved_events": None,
                "approval_status": "PENDING_APPROVAL",
                "message": body.get("message", ""),
                "created_at": now_iso,
            }
            MOCK_RSVPS.insert(0, new_req)
            notify_str = MOCK_CONFIG.get("ADMIN_NOTIFY_EMAIL", "adi2002rawat@gmail.com, rawatchandrika05@gmail.com")
            print(f"[UAT EMAIL -> HOSTS {notify_str}] New RSVP request from {guest_name} ({email}) for {req_events} | Quick Approve: http://localhost:3000/api/rsvp/{new_id}/quick-decide", flush=True)
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({"success": True, "adminNotified": True, "adminNotifyRecipients": [e.strip() for e in notify_str.split(",") if e.strip()], **new_req}).encode("utf-8"))
            return

        if re.match(r"^/api/rsvp/\d+/quick-decide$", path):
            rid = int(path.split("/")[3])
            qs_form = parse_qs(body_bytes.decode("utf-8", errors="ignore"))
            decision = (qs_form.get("decision", ["APPROVED"])[0] or "APPROVED").upper()
            chosen = qs_form.get("events[]") or ["MEHENDI", "HALDI", "WEDDING"]
            target = next((r for r in MOCK_RSVPS if r["id"] == rid), None)
            if target:
                now_iso = datetime.now(timezone.utc).isoformat()
                target["approval_status"] = decision
                target["approved_events"] = chosen
                target["reviewed_at"] = now_iso
            self.send_response(200)
            self.end_headers_with_cors("text/html; charset=utf-8")
            msg = f"Invitation Accepted! Confirmation email sent to {target.get('email','')}" if target else "Updated!"
            self.wfile.write(f"<html><body style='font-family:Arial;padding:30px;text-align:center;'><h2>{msg}</h2></body></html>".encode("utf-8"))
            return

        if re.match(r"^/api/rsvp/\d+/decision$", path):
            rid = int(path.split("/")[3])
            decision = (body.get("decision") or "APPROVED").upper()
            approved_events = body.get("approvedEvents") or ["WEDDING"]
            target = next((r for r in MOCK_RSVPS if r["id"] == rid), None)
            if not target:
                self.send_response(404)
                self.end_headers_with_cors("application/json; charset=utf-8")
                self.wfile.write(json.dumps({"success": False, "error": "Not found"}).encode("utf-8"))
                return

            now_iso = datetime.now(timezone.utc).isoformat()
            target["approval_status"] = decision
            target["approved_events"] = approved_events
            target["reviewed_at"] = now_iso
            token = target.get("token") or uuid.uuid4().hex[:12]
            target["token"] = token

            # Upsert into MOCK_GUESTS
            existing_vip = next((g for g in MOCK_GUESTS if g["token"] == token), None)
            if not existing_vip:
                new_gid = max([g["id"] for g in MOCK_GUESTS] or [0]) + 1
                MOCK_GUESTS.insert(0, {
                    "id": new_gid,
                    "name": target["guest_name"],
                    "email": target.get("email"),
                    "type": "FAMILY",
                    "token": token,
                    "rsvpLink": f"http://localhost:3000/rsvp/{token}",
                    "status": "ACTIVE",
                    "rsvpStatus": "ATTENDING" if decision == "APPROVED" else "NOT_ATTENDING",
                    "members": [],
                    "allowedEvents": approved_events,
                    "message": target.get("message", ""),
                    "createdAt": now_iso,
                    "respondedAt": now_iso,
                })

            if decision == "APPROVED" and target.get("email"):
                print(
                    f"[UAT EMAIL -> GUEST {target['email']}] Invitation Accepted! Ceremonies: {approved_events} | Pass: http://localhost:3000/rsvp/{token}",
                    flush=True
                )

            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({
                "success": True,
                "id": rid,
                "approval_status": decision,
                "approved_events": approved_events,
                "token": token,
                "emailSent": decision == "APPROVED" and bool(target.get("email")),
                "emailMethod": "uat_mock",
                "emailError": "",
                "emailRecipient": target.get("email", "")
            }).encode("utf-8"))
            return

        if path == "/api/test-email":
            raw_to = (body.get("to") or "").strip()
            rcpts = [e.strip() for e in re.split(r"[\s,;]+", raw_to) if "@" in e]
            if not rcpts:
                self.send_response(400)
                self.end_headers_with_cors("application/json; charset=utf-8")
                self.wfile.write(json.dumps({"success": False, "error": "Invalid recipient email"}).encode("utf-8"))
                return
            joined = ", ".join(rcpts)
            print(f"[UAT TEST EMAIL -> {joined}] Simulated SMTP/HTML delivery OK", flush=True)
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({"success": True, "method": "uat_mock", "error": "", "to": joined}).encode("utf-8"))
            return

        if re.match(r"^/api/guests/\d+/send-email$", path) or path == "/api/guests/bulk-email":
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({"success": True, "sentCount": len([g for g in MOCK_GUESTS if g.get("email")]), "failedCount": 0, "error": ""}).encode("utf-8"))
            return

        if path == "/api/admin":
            action = body.get("action")
            ids = body.get("ids", [])
            if action == "delete_rsvp":
                MOCK_RSVPS = [r for r in MOCK_RSVPS if r["id"] not in ids]
            elif action == "delete_wish":
                MOCK_WISHES = [w for w in MOCK_WISHES if w["id"] not in ids]
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({"success": True}).encode("utf-8"))
            return

        if path == "/api/rsvp" or path.startswith("/api/rsvp/"):
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({
                "success": True,
                "message": "UAT Preview Mode: RSVP submitted.",
                "entry": body
            }).encode("utf-8"))
            return

        if path == "/api/wishes":
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            new_wish = {
                "id": len(MOCK_WISHES) + 1,
                "name": body.get("name", "UAT Guest"),
                "relationship": body.get("relationship", "Guest"),
                "message": body.get("message", "Best wishes!"),
                "created_at": "Just now"
            }
            MOCK_WISHES.insert(0, new_wish)
            self.wfile.write(json.dumps({"success": True, "wish": new_wish}).encode("utf-8"))
            return

        if path == "/api/config":
            MOCK_CONFIG.update(body)
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({"success": True}).encode("utf-8"))
            return

        if path == "/api/guests":
            new_id = max([g["id"] for g in MOCK_GUESTS] or [0]) + 1
            token = uuid.uuid4().hex[:10]
            new_guest = {
                "id": new_id,
                "name": body.get("name", "New Guest"),
                "email": body.get("email"),
                "type": body.get("type", "FAMILY"),
                "token": token,
                "rsvpLink": f"http://localhost:3000/rsvp/{token}",
                "status": "ACTIVE",
                "rsvpStatus": "PENDING",
                "members": [{"id": i + 1, "name": m, "attending": False} for i, m in enumerate(body.get("members", []))],
                "allowedEvents": body.get("allowedEvents", ["MEHENDI", "HALDI", "WEDDING"]),
                "createdAt": "2026-11-27T00:00:00Z"
            }
            MOCK_GUESTS.insert(0, new_guest)
            self.send_response(201)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps(new_guest).encode("utf-8"))
            return

        if path == "/api/guests/bulk":
            created = []
            for item in body:
                new_id = max([g["id"] for g in MOCK_GUESTS] or [0]) + 1
                token = uuid.uuid4().hex[:10]
                new_g = {
                    "id": new_id,
                    "name": item.get("name", "Guest"),
                    "email": item.get("email"),
                    "type": item.get("type", "FAMILY"),
                    "token": token,
                    "rsvpLink": f"http://localhost:3000/rsvp/{token}",
                    "status": "ACTIVE",
                    "rsvpStatus": "PENDING",
                    "members": [{"id": i + 1, "name": m, "attending": False} for i, m in enumerate(item.get("members", []))],
                    "allowedEvents": item.get("allowedEvents", ["MEHENDI", "HALDI", "WEDDING"]),
                    "createdAt": "2026-11-27T00:00:00Z"
                }
                MOCK_GUESTS.insert(0, new_g)
                created.append(new_g)
            self.send_response(201)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps(created).encode("utf-8"))
            return

        self.send_response(404)
        self.end_headers_with_cors("application/json")
        self.wfile.write(json.dumps({"error": "Endpoint not found in UAT mode"}).encode("utf-8"))

    def do_PATCH(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if path.startswith("/api/guests/") and path.endswith("/status"):
            try:
                gid = int(path.split("/")[3])
                for g in MOCK_GUESTS:
                    if g["id"] == gid:
                        g["status"] = "INACTIVE" if g.get("status") == "ACTIVE" else "ACTIVE"
                        break
            except Exception:
                pass
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({"success": True}).encode("utf-8"))
            return
        self.send_response(200)
        self.end_headers_with_cors("application/json; charset=utf-8")
        self.wfile.write(json.dumps({"success": True}).encode("utf-8"))

    def do_DELETE(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if path.startswith("/api/guests/"):
            try:
                gid = int(path.split("/")[3])
                global MOCK_GUESTS
                MOCK_GUESTS = [g for g in MOCK_GUESTS if g["id"] != gid]
            except Exception:
                pass
            self.send_response(200)
            self.end_headers_with_cors("application/json; charset=utf-8")
            self.wfile.write(json.dumps({"success": True}).encode("utf-8"))
            return
        self.send_response(200)
        self.end_headers_with_cors("application/json; charset=utf-8")
        self.wfile.write(json.dumps({"success": True}).encode("utf-8"))

    def serve_static_file(self, rel_path):
        rel_path = rel_path.lstrip("/")
        if not rel_path:
            rel_path = "index.html"

        file_path = os.path.normpath(os.path.join(STATIC_DIR, rel_path))
        if not file_path.startswith(STATIC_DIR) and not file_path.startswith(BASE_DIR):
            self.send_error(403, "Access Denied")
            return

        if not os.path.exists(file_path):
            alt_path = os.path.normpath(os.path.join(BASE_DIR, rel_path))
            if os.path.exists(alt_path) and os.path.isfile(alt_path):
                file_path = alt_path

        if not os.path.exists(file_path) or os.path.isdir(file_path):
            file_path = os.path.join(STATIC_DIR, "index.html")

        file_size = os.path.getsize(file_path)
        content_type, _ = mimetypes.guess_type(file_path)
        if not content_type:
            if file_path.endswith(".js"):
                content_type = "application/javascript"
            elif file_path.endswith(".css"):
                content_type = "text/css"
            elif file_path.endswith(".mp4"):
                content_type = "video/mp4"
            else:
                content_type = "application/octet-stream"

        range_header = self.headers.get("Range")
        if range_header and os.path.isfile(file_path):
            match = re.match(r"bytes=(\d+)-(\d*)", range_header)
            if match:
                start = int(match.group(1))
                end = int(match.group(2)) if match.group(2) else file_size - 1
                if start >= file_size:
                    self.send_error(416, "Requested Range Not Satisfiable")
                    return
                end = min(end, file_size - 1)
                chunk_length = end - start + 1

                self.send_response(206)
                self.send_header("Content-Type", content_type)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
                self.send_header("Content-Length", str(chunk_length))
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("X-UAT-Environment", "View-Only-Local-Sandbox")
                self.end_headers()

                with open(file_path, "rb") as f:
                    f.seek(start)
                    bytes_remaining = chunk_length
                    while bytes_remaining > 0:
                        chunk = f.read(min(bytes_remaining, 64 * 1024))
                        if not chunk:
                            break
                        try:
                            self.wfile.write(chunk)
                        except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
                            break
                        bytes_remaining -= len(chunk)
                return

        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(file_size))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("X-UAT-Environment", "View-Only-Local-Sandbox")
        self.end_headers()

        with open(file_path, "rb") as f:
            try:
                shutil.copyfileobj(f, self.wfile)
            except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
                pass


def run(port=3000):
    server = ThreadingHTTPServer(("0.0.0.0", port), UATRequestHandler)
    server.daemon_threads = True
    print("=" * 70)
    print(" [UAT] WEDDING WEBSITE LOCAL VIEW-ONLY ENVIRONMENT IS READY")
    print("=" * 70)
    print(f" Local URL (on this PC):   http://localhost:{port}")
    print(f" Admin Panel (UAT):        http://localhost:{port}/admin")
    print("=" * 70, flush=True)
    server.serve_forever()


if __name__ == "__main__":
    p = 3000
    if len(sys.argv) > 1:
        try:
            p = int(sys.argv[1])
        except ValueError:
            pass
    run(p)
