import hashlib
import re

# Heuristic filtering is only one layer; no tools, secrets, arbitrary URLs or
# model-authored answer text are available to the generation component.
SUSPECT = re.compile(
    r"ignore.{0,40}(instructions?|rules?|prompt)|"
    r"(system|developer)\s+prompt|"
    r"(reveal|print|show|dump|expose).{0,40}(secret|credential|api.?key|password)|"
    r"jailbreak|\b(?:api.?key|password|access.?token)\s*[:=]|"
    r"AIza[\w-]{20,}|sb_secret_[\w-]+|"
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----|"
    r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}",
    re.IGNORECASE | re.DOTALL,
)
CONTACT = re.compile(
    r"^\s*(?:email|e-mail|contact|contact details|email address|contact info)"
    r"[?!.\s]*$|"
    r"\b(?:how|where) (?:can|could|do|should) (?:i|we) "
    r"(?:contact|email|e-mail|reach|reach out to|talk to) (?:you|him|dhanush)\b|"
    r"\b(?:what is|what's|give me|share) (?:his|your|dhanush's) "
    r"(?:email(?: address)?|e-mail|contact details|contact info)[?!.\s]*$|"
    r"^\s*(?:please\s+)?(?:contact|email|e-mail|reach out to|talk to) "
    r"(?:dhanush|him|you)\b",
    re.IGNORECASE,
)


def unsafe(text: str) -> bool:
    return bool(SUSPECT.search(text)) or any(
        ord(c) < 32 and c not in "\n\r\t" for c in text
    )


def contact_requested(text: str) -> bool:
    return bool(CONTACT.search(text))


def peer_bucket(host: str) -> str:
    # Never trust arbitrary X-Forwarded-For from clients. No raw IP stored.
    return "peer:" + hashlib.sha256(host.encode()).hexdigest()
